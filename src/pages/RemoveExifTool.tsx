import {
  AlertCircle,
  AlertTriangle,
  Archive,
  CheckCircle2,
  Download,
  Loader2,
  MapPin,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DropZone } from '../components/DropZone';
import { EditableImageEntry, ImagePreviewEditor } from '../components/ImagePreviewEditor';
import {
  AnimatedCheckmark,
  MagneticButton,
  ShimmerProgressBar,
} from '../components/MotionPrimitives';
import { ToolPageShell } from '../components/ToolPageShell';
import { TOOL_BY_ID } from '../data/tools';
import { createDefaultEditState } from '../lib/imageEditor';
import {
  ExifInspectionResult,
  downloadFilesAsZip,
  formatBytes,
  getSourceFormatLabel,
  inspectExifMetadata,
  replaceExtension,
  stripExifMetadata,
  triggerDownload,
} from '../lib/imageProcessor';
import { useRouter } from '../lib/router';
import { useEditableQueue } from '../lib/useEditableQueue';

interface ExifEntryItem extends EditableImageEntry {
  inspection?: ExifInspectionResult;
}

export function RemoveExifTool({
  isDark,
  onToggleTheme,
}: {
  isDark: boolean;
  onToggleTheme: () => void;
}) {
  const tool = TOOL_BY_ID['remove-exif'];
  const { consumePendingFiles } = useRouter();

  const {
    items,
    setItems,
    selectedId,
    setSelectedId,
    trackUrl,
    applyEditUpdate,
    undoEdit,
    redoEdit,
    resetAllEdits,
    duplicateItem,
    removeItem,
    clearAll,
  } = useEditableQueue<ExifEntryItem>();

  const [zipBusy, setZipBusy] = useState(false);
  const debounceRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    const timers = debounceRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const processSingle = useCallback(
    async (entry: ExifEntryItem, skipInspection = false) => {
      setItems((prev) =>
        prev.map((it) =>
          it.id === entry.id ? { ...it, status: 'processing', error: undefined } : it,
        ),
      );
      try {
        const [inspection, stripped] = await Promise.all([
          skipInspection && entry.inspection
            ? Promise.resolve(entry.inspection)
            : inspectExifMetadata(entry.file),
          stripExifMetadata(entry.file, {
            sourceCanvas: entry.sourceCanvas,
            originalPreviewUrl: entry.originalPreviewUrl,
            edits: entry.edits,
          }),
        ]);
        trackUrl(stripped.previewUrl);
        trackUrl(stripped.originalPreviewUrl);

        setItems((prev) =>
          prev.map((it) =>
            it.id === entry.id
              ? {
                  ...it,
                  status: 'done',
                  outputName: replaceExtension(it.file.name, stripped.outputExt),
                  targetFormat: `${stripped.outputExt.toUpperCase()} (No EXIF)`,
                  inspection,
                  resultBlob: stripped.blob,
                  resultPreviewUrl: stripped.previewUrl,
                  sourceCanvas: stripped.sourceCanvas,
                  originalPreviewUrl: stripped.originalPreviewUrl,
                  originalWidth: stripped.sourceCanvas.width,
                  originalHeight: stripped.sourceCanvas.height,
                  resultWidth: stripped.width,
                  resultHeight: stripped.height,
                }
              : it,
          ),
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to process EXIF metadata locally.';
        setItems((prev) =>
          prev.map((it) =>
            it.id === entry.id ? { ...it, status: 'error', error: message } : it,
          ),
        );
      }
    },
    [setItems, trackUrl],
  );

  const scheduleReprocess = useCallback(
    (updated: ExifEntryItem) => {
      const existing = debounceRef.current.get(updated.id);
      if (existing) window.clearTimeout(existing);
      const timer = window.setTimeout(() => {
        debounceRef.current.delete(updated.id);
        void processSingle(updated, true);
      }, 180);
      debounceRef.current.set(updated.id, timer);
    },
    [processSingle],
  );

  const enqueueFiles = useCallback(
    (files: File[]) => {
      if (files.length === 0) return;
      const newItems: ExifEntryItem[] = files.map((file) => ({
        id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
        file,
        outputName: file.name,
        sourceFormat: getSourceFormatLabel(file),
        status: 'pending',
        edits: createDefaultEditState(),
        historyPast: [],
        historyFuture: [],
      }));

      setItems((prev) => [...prev, ...newItems]);
      setSelectedId((prev) => prev ?? newItems[0].id);

      void (async () => {
        for (const item of newItems) {
          await processSingle(item, false);
        }
      })();
    },
    [processSingle, setItems, setSelectedId],
  );

  useEffect(() => {
    const initial = consumePendingFiles();
    if (initial.length > 0) {
      enqueueFiles(initial);
    }
  }, [consumePendingFiles, enqueueFiles]);

  const handleDownloadZip = async () => {
    const ready = items.filter((it) => it.status === 'done' && it.resultBlob);
    if (ready.length === 0) return;
    setZipBusy(true);
    try {
      await downloadFilesAsZip(
        ready.map((it) => ({ filename: it.outputName, blob: it.resultBlob! })),
        'exif-removed-photos.zip',
      );
    } finally {
      setZipBusy(false);
    }
  };

  const completedItems = items.filter((it) => it.status === 'done' && it.resultBlob);

  return (
    <ToolPageShell tool={tool} isDark={isDark} onToggleTheme={onToggleTheme}>
      <DropZone
        accept={tool.accept}
        onFilesSelected={enqueueFiles}
        compact={items.length > 0}
        headline="Drop photos to inspect & remove hidden EXIF metadata"
        subline="Finds GPS location, camera model, lens, and timestamps locally, plus built-in preview & editor"
        buttonLabel="Select Photos to Clean"
      />

      {/* Interactive Large Preview & Editor */}
      {items.length > 0 && (
        <ImagePreviewEditor
          items={items}
          selectedId={selectedId}
          onSelectId={setSelectedId}
          onUpdateEdits={(id, nextEdits, opts) =>
            applyEditUpdate(id, nextEdits, opts, scheduleReprocess)
          }
          onUndo={(id) => undoEdit(id, scheduleReprocess)}
          onRedo={(id) => redoEdit(id, scheduleReprocess)}
          onResetAll={(id) => resetAllEdits(id, scheduleReprocess)}
          onDuplicate={duplicateItem}
          onRemove={removeItem}
          supportsBeforeAfter={true}
        />
      )}

      {items.length > 0 && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 dark:border-zinc-800 dark:bg-zinc-900">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
                {completedItems.length} of {items.length} photos inspected & cleaned
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                All EXIF, GPS, IPTC, and XMP tags are removed in your browser before download.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear All</span>
              </button>
              {completedItems.length > 0 && (
                <MagneticButton
                  onClick={handleDownloadZip}
                  disabled={zipBusy}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {zipBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Archive className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    Download{' '}
                    {completedItems.length > 1
                      ? `All (${completedItems.length}) Clean ZIP`
                      : 'Clean ZIP'}
                  </span>
                </MagneticButton>
              )}
            </div>
          </div>

          <AnimatePresence initial={false}>
            {items.map((item) => {
              const isSelected = item.id === selectedId;
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 26 }}
                  onClick={() => setSelectedId(item.id)}
                  className={`cursor-pointer rounded-2xl border p-5 transition-colors ${
                    isSelected
                      ? 'border-indigo-300 bg-indigo-50/30 dark:border-indigo-700 dark:bg-indigo-950/20'
                      : 'border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900'
                  }`}
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-zinc-800 dark:bg-zinc-800">
                        {item.resultPreviewUrl ? (
                          <img
                            src={item.resultPreviewUrl}
                            alt={`Clean preview of ${item.outputName}`}
                            className="h-full w-full object-cover"
                          />
                        ) : item.status === 'error' ? (
                          <AlertCircle className="h-5 w-5 text-rose-500" aria-hidden="true" />
                        ) : (
                          <Loader2
                            className="h-5 w-5 animate-spin text-indigo-600 dark:text-indigo-400"
                            aria-hidden="true"
                          />
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-semibold text-slate-900 dark:text-zinc-100">
                          {item.outputName}
                        </p>
                        {item.status === 'processing' || item.status === 'pending' ? (
                          <div className="mt-1.5">
                            <ShimmerProgressBar label="Scanning EXIF tags and cleaning..." />
                          </div>
                        ) : item.status === 'error' ? (
                          <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                            {item.error}
                          </p>
                        ) : (
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 dark:text-zinc-400 tabular-nums">
                            <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                              <AnimatedCheckmark />
                              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              Metadata removed
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">
                              {formatBytes(item.file.size)} →{' '}
                              {formatBytes(item.resultBlob?.size ?? 0)}
                            </span>
                            {item.resultWidth && item.resultHeight && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono">
                                  {item.resultWidth} × {item.resultHeight}
                                </span>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-2 self-end sm:self-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {item.status === 'done' && item.resultBlob && (
                        <button
                          type="button"
                          onClick={() => triggerDownload(item.resultBlob!, item.outputName)}
                          className="btn-shine inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Download Clean Photo</span>
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={`Remove ${item.file.name}`}
                        onClick={() => removeItem(item.id)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Metadata Found Before Cleaning */}
                  {item.status === 'done' && item.inspection && (
                    <div className="mt-4 border-t border-slate-100 pt-4 dark:border-zinc-800">
                      {item.inspection.entries.length > 0 ? (
                        <div>
                          <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-zinc-200">
                            {item.inspection.hasGps ? (
                              <AlertTriangle
                                className="h-4 w-4 text-amber-600 dark:text-amber-400"
                                aria-hidden="true"
                              />
                            ) : (
                              <CheckCircle2
                                className="h-4 w-4 text-indigo-600 dark:text-indigo-400"
                                aria-hidden="true"
                              />
                            )}
                            <span>
                              Metadata found in original photo (now stripped from clean output):
                            </span>
                          </div>
                          <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-xs sm:grid-cols-2 lg:grid-cols-3">
                            {item.inspection.entries.map((entry) => (
                              <div
                                key={`${entry.label}-${entry.value}`}
                                className="flex flex-col border-b border-slate-100 pb-2 dark:border-zinc-800/80"
                              >
                                <dt className="flex items-center gap-1 text-slate-500 dark:text-zinc-400">
                                  {entry.category === 'Location' && (
                                    <MapPin className="h-3 w-3 text-rose-500" aria-hidden="true" />
                                  )}
                                  <span>{entry.label}</span>
                                </dt>
                                <dd className="mt-0.5 font-mono font-medium text-slate-900 dark:text-zinc-100">
                                  {entry.value}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 dark:text-zinc-400">
                          No readable EXIF or GPS tags were found in this file. Your download is
                          still freshly re-encoded with zero hidden metadata blocks.
                        </p>
                      )}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </ToolPageShell>
  );
}
