import {
  AlertCircle,
  Archive,
  Download,
  Loader2,
  RefreshCw,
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
import { ToolDefinition } from '../data/tools';
import { ImageEditState, createDefaultEditState } from '../lib/imageEditor';
import {
  convertImageFile,
  downloadFilesAsZip,
  formatBytes,
  getSourceFormatLabel,
  replaceExtension,
  triggerDownload,
} from '../lib/imageProcessor';
import { useRouter } from '../lib/router';
import { useEditableQueue } from '../lib/useEditableQueue';

interface FormatConverterToolProps {
  tool: ToolDefinition;
  targetMime: 'image/jpeg' | 'image/png' | 'image/webp';
  targetExt: 'jpg' | 'png' | 'webp';
  hasQualitySlider: boolean;
  defaultQuality?: number;
  isDark: boolean;
  onToggleTheme: () => void;
}

export function FormatConverterTool({
  tool,
  targetMime,
  targetExt,
  hasQualitySlider,
  defaultQuality = 90,
  isDark,
  onToggleTheme,
}: FormatConverterToolProps) {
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
  } = useEditableQueue<EditableImageEntry>();

  const [quality, setQuality] = useState<number>(defaultQuality);
  const [zipBusy, setZipBusy] = useState(false);
  const debounceRef = useRef<Map<string, number>>(new Map());
  const qualityRef = useRef(quality);
  qualityRef.current = quality;

  useEffect(() => {
    const timers = debounceRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const processSingle = useCallback(
    async (
      entry: {
        id: string;
        file: File;
        sourceCanvas?: HTMLCanvasElement;
        originalPreviewUrl?: string;
        edits: ImageEditState;
      },
      qPercent: number,
    ) => {
      setItems((prev) =>
        prev.map((it) =>
          it.id === entry.id ? { ...it, status: 'processing', error: undefined } : it,
        ),
      );

      try {
        const result = await convertImageFile(entry.file, targetMime, qPercent / 100, {
          sourceCanvas: entry.sourceCanvas,
          originalPreviewUrl: entry.originalPreviewUrl,
          edits: entry.edits,
        });
        trackUrl(result.previewUrl);
        trackUrl(result.originalPreviewUrl);

        setItems((prev) =>
          prev.map((it) =>
            it.id === entry.id
              ? {
                  ...it,
                  status: 'done',
                  resultBlob: result.blob,
                  resultPreviewUrl: result.previewUrl,
                  sourceCanvas: result.sourceCanvas,
                  originalPreviewUrl: result.originalPreviewUrl,
                  originalWidth: result.originalWidth,
                  originalHeight: result.originalHeight,
                  resultWidth: result.width,
                  resultHeight: result.height,
                }
              : it,
          ),
        );
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to convert this image inside your browser.';
        setItems((prev) =>
          prev.map((it) =>
            it.id === entry.id ? { ...it, status: 'error', error: message } : it,
          ),
        );
      }
    },
    [setItems, targetMime, trackUrl],
  );

  const scheduleReprocess = useCallback(
    (updated: EditableImageEntry) => {
      const existing = debounceRef.current.get(updated.id);
      if (existing) window.clearTimeout(existing);
      const timer = window.setTimeout(() => {
        debounceRef.current.delete(updated.id);
        void processSingle(updated, qualityRef.current);
      }, 180);
      debounceRef.current.set(updated.id, timer);
    },
    [processSingle],
  );

  const enqueueFiles = useCallback(
    (files: File[]) => {
      if (files.length === 0) return;
      const newItems: EditableImageEntry[] = files.map((file) => ({
        id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
        file,
        outputName: replaceExtension(file.name, targetExt),
        sourceFormat: getSourceFormatLabel(file),
        targetFormat: targetExt.toUpperCase(),
        status: 'pending',
        edits: createDefaultEditState(),
        historyPast: [],
        historyFuture: [],
      }));

      setItems((prev) => [...prev, ...newItems]);
      setSelectedId((prev) => prev ?? newItems[0].id);

      void (async () => {
        for (const item of newItems) {
          await processSingle(item, qualityRef.current);
        }
      })();
    },
    [processSingle, setItems, setSelectedId, targetExt],
  );

  useEffect(() => {
    const initial = consumePendingFiles();
    if (initial.length > 0) {
      enqueueFiles(initial);
    }
  }, [consumePendingFiles, enqueueFiles]);

  const handleReconvertAll = () => {
    if (items.length === 0) return;
    void (async () => {
      for (const item of items) {
        await processSingle(item, quality);
      }
    })();
  };

  const handleDownloadZip = async () => {
    const ready = items.filter((it) => it.status === 'done' && it.resultBlob);
    if (ready.length === 0) return;
    setZipBusy(true);
    try {
      await downloadFilesAsZip(
        ready.map((it) => ({ filename: it.outputName, blob: it.resultBlob! })),
        `${tool.id}-converted.zip`,
      );
    } finally {
      setZipBusy(false);
    }
  };

  const completedItems = items.filter((it) => it.status === 'done' && it.resultBlob);
  const processingCount = items.filter(
    (it) => it.status === 'pending' || it.status === 'processing',
  ).length;

  return (
    <ToolPageShell tool={tool} isDark={isDark} onToggleTheme={onToggleTheme}>
      {/* Controls Bar */}
      {hasQualitySlider && (
        <div className="mb-5 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex-1">
            <div className="flex items-center justify-between gap-4">
              <label
                htmlFor="quality-slider"
                className="font-display text-sm font-semibold text-slate-900 dark:text-zinc-100"
              >
                {targetExt.toUpperCase()} Output Quality
              </label>
              <span className="font-mono text-sm font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                {quality}%
              </span>
            </div>
            <input
              id="quality-slider"
              type="range"
              min={10}
              max={100}
              step={1}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="mt-2.5 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600 dark:bg-zinc-800"
            />
            <div className="mt-1 flex justify-between text-xs text-slate-500 dark:text-zinc-400">
              <span>Smaller file (10%)</span>
              <span>Balanced (85–90%)</span>
              <span>Maximum (100%)</span>
            </div>
          </div>

          {items.length > 0 && (
            <button
              type="button"
              onClick={handleReconvertAll}
              disabled={processingCount > 0}
              className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Re-apply Quality ({quality}%)</span>
            </button>
          )}
        </div>
      )}

      {/* Drop Zone */}
      <DropZone
        accept={tool.accept}
        onFilesSelected={enqueueFiles}
        compact={items.length > 0}
        headline={`Drop ${tool.acceptLabel} here`}
        subline={`Convert locally to ${targetExt.toUpperCase()} · Built-in preview & editor · Your files never leave your device`}
        buttonLabel={`Select ${tool.acceptLabel}`}
      />

      {/* Interactive Large Preview & Built-in Editor */}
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

      {/* Batch List & ZIP Export */}
      {items.length > 0 && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-zinc-800">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
                {completedItems.length} of {items.length} converted
              </h2>
              {processingCount > 0 && (
                <p className="mt-0.5 text-xs text-indigo-600 dark:text-indigo-400">
                  Processing {processingCount} {processingCount === 1 ? 'file' : 'files'} locally...
                </p>
              )}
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
                      ? `All (${completedItems.length}) as ZIP`
                      : 'as ZIP'}
                  </span>
                </MagneticButton>
              )}
            </div>
          </div>

          <ul className="divide-y divide-slate-200 dark:divide-zinc-800">
            <AnimatePresence initial={false}>
              {items.map((item) => {
                const isSelected = item.id === selectedId;
                const sizeDiff =
                  item.resultBlob && item.file.size > 0
                    ? Math.round(((item.resultBlob.size - item.file.size) / item.file.size) * 100)
                    : null;

                return (
                  <motion.li
                    key={item.id}
                    initial={{ opacity: 0, y: 12, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 26 }}
                    onClick={() => setSelectedId(item.id)}
                    className={`flex cursor-pointer flex-col justify-between gap-4 px-5 py-4 transition-colors sm:flex-row sm:items-center ${
                      isSelected
                        ? 'bg-indigo-50/50 dark:bg-indigo-950/20'
                        : 'hover:bg-slate-50/70 dark:hover:bg-zinc-800/40'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-zinc-800 dark:bg-zinc-800">
                        {item.resultPreviewUrl ? (
                          <img
                            src={item.resultPreviewUrl}
                            alt={`Preview of ${item.outputName}`}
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
                            <ShimmerProgressBar label="Converting locally..." />
                          </div>
                        ) : item.status === 'error' ? (
                          <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                            {item.error}
                          </p>
                        ) : (
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
                            <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                              <AnimatedCheckmark />
                              Ready
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">
                              {formatBytes(item.file.size)} → {formatBytes(item.resultBlob?.size ?? 0)}
                            </span>
                            {sizeDiff !== null && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span
                                  className={
                                    sizeDiff <= 0
                                      ? 'font-medium text-emerald-700 dark:text-emerald-400'
                                      : ''
                                  }
                                >
                                  {sizeDiff > 0 ? `+${sizeDiff}%` : `${sizeDiff}%`}
                                </span>
                              </>
                            )}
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
                          <span>Download {targetExt.toUpperCase()}</span>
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
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        </div>
      )}
    </ToolPageShell>
  );
}
