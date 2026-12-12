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
import { TOOL_BY_ID } from '../data/tools';
import { createDefaultEditState } from '../lib/imageEditor';
import {
  compressToTargetKb,
  downloadFilesAsZip,
  formatBytes,
  getSourceFormatLabel,
  replaceExtension,
  triggerDownload,
} from '../lib/imageProcessor';
import { useRouter } from '../lib/router';
import { useEditableQueue } from '../lib/useEditableQueue';

const TARGET_PRESETS_KB = [
  { label: '20 KB', kb: 20 },
  { label: '50 KB', kb: 50 },
  { label: '100 KB', kb: 100 },
  { label: '200 KB', kb: 200 },
  { label: '500 KB', kb: 500 },
  { label: '1 MB', kb: 1024 },
];

interface CompressedEntry extends EditableImageEntry {
  qualityUsed?: number;
  scaledDown?: boolean;
}

export function CompressImageTool({
  isDark,
  onToggleTheme,
}: {
  isDark: boolean;
  onToggleTheme: () => void;
}) {
  const tool = TOOL_BY_ID['compress-image'];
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
  } = useEditableQueue<CompressedEntry>();

  const [targetKb, setTargetKb] = useState<number>(100);
  const [customInput, setCustomInput] = useState<string>('100');
  const [outputMime, setOutputMime] = useState<'image/jpeg' | 'image/webp'>('image/jpeg');
  const [zipBusy, setZipBusy] = useState(false);

  const debounceRef = useRef<Map<string, number>>(new Map());
  const settingsRef = useRef({ targetKb, outputMime });
  settingsRef.current = { targetKb, outputMime };

  useEffect(() => {
    const timers = debounceRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const processSingle = useCallback(
    async (
      entry: CompressedEntry,
      kbLimit: number,
      mime: 'image/jpeg' | 'image/webp',
    ) => {
      const ext = mime === 'image/webp' ? 'webp' : 'jpg';
      setItems((prev) =>
        prev.map((it) =>
          it.id === entry.id
            ? {
                ...it,
                outputName: replaceExtension(it.file.name, ext),
                targetFormat: ext.toUpperCase(),
                status: 'processing',
                error: undefined,
              }
            : it,
        ),
      );

      try {
        const res = await compressToTargetKb(entry.file, kbLimit, mime, {
          sourceCanvas: entry.sourceCanvas,
          originalPreviewUrl: entry.originalPreviewUrl,
          edits: entry.edits,
        });
        trackUrl(res.previewUrl);
        trackUrl(res.originalPreviewUrl);

        setItems((prev) =>
          prev.map((it) =>
            it.id === entry.id
              ? {
                  ...it,
                  status: 'done',
                  outputName: replaceExtension(it.file.name, ext),
                  targetFormat: ext.toUpperCase(),
                  resultBlob: res.blob,
                  resultPreviewUrl: res.previewUrl,
                  sourceCanvas: res.sourceCanvas,
                  originalPreviewUrl: res.originalPreviewUrl,
                  originalWidth: res.originalWidth,
                  originalHeight: res.originalHeight,
                  resultWidth: res.width,
                  resultHeight: res.height,
                  qualityUsed: res.qualityUsed,
                  scaledDown: res.scaledDown,
                }
              : it,
          ),
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to compress this image locally.';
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
    (updated: CompressedEntry) => {
      const existing = debounceRef.current.get(updated.id);
      if (existing) window.clearTimeout(existing);
      const timer = window.setTimeout(() => {
        debounceRef.current.delete(updated.id);
        void processSingle(
          updated,
          settingsRef.current.targetKb,
          settingsRef.current.outputMime,
        );
      }, 200);
      debounceRef.current.set(updated.id, timer);
    },
    [processSingle],
  );

  const enqueueFiles = useCallback(
    (files: File[]) => {
      if (files.length === 0) return;
      const ext = settingsRef.current.outputMime === 'image/webp' ? 'webp' : 'jpg';
      const newItems: CompressedEntry[] = files.map((file) => ({
        id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
        file,
        outputName: replaceExtension(file.name, ext),
        sourceFormat: getSourceFormatLabel(file),
        targetFormat: ext.toUpperCase(),
        status: 'pending',
        edits: createDefaultEditState(),
        historyPast: [],
        historyFuture: [],
      }));

      setItems((prev) => [...prev, ...newItems]);
      setSelectedId((prev) => prev ?? newItems[0].id);

      void (async () => {
        for (const item of newItems) {
          await processSingle(
            item,
            settingsRef.current.targetKb,
            settingsRef.current.outputMime,
          );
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

  const reprocessAll = (kb: number, mime: 'image/jpeg' | 'image/webp') => {
    if (items.length === 0) return;
    void (async () => {
      for (const item of items) {
        await processSingle(item, kb, mime);
      }
    })();
  };

  const handleSelectPreset = (kb: number) => {
    setTargetKb(kb);
    setCustomInput(String(kb));
    reprocessAll(kb, outputMime);
  };

  const handleApplyCustom = () => {
    const parsed = Number(customInput);
    const safeKb = Number.isFinite(parsed) && parsed >= 5 ? Math.round(parsed) : 100;
    setTargetKb(safeKb);
    setCustomInput(String(safeKb));
    reprocessAll(safeKb, outputMime);
  };

  const handleDownloadZip = async () => {
    const ready = items.filter((it) => it.status === 'done' && it.resultBlob);
    if (ready.length === 0) return;
    setZipBusy(true);
    try {
      await downloadFilesAsZip(
        ready.map((it) => ({ filename: it.outputName, blob: it.resultBlob! })),
        `compressed-under-${targetKb}kb.zip`,
      );
    } finally {
      setZipBusy(false);
    }
  };

  const completedItems = items.filter((it) => it.status === 'done' && it.resultBlob);
  const totalBefore = completedItems.reduce((sum, it) => sum + it.file.size, 0);
  const totalAfter = completedItems.reduce((sum, it) => sum + (it.resultBlob?.size ?? 0), 0);

  return (
    <ToolPageShell tool={tool} isDark={isDark} onToggleTheme={onToggleTheme}>
      {/* Target Size Controls */}
      <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-display text-sm font-semibold text-slate-900 dark:text-zinc-100">
              Target Maximum File Size
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {TARGET_PRESETS_KB.map((preset) => {
                const active = targetKb === preset.kb;
                return (
                  <button
                    key={preset.kb}
                    type="button"
                    onClick={() => handleSelectPreset(preset.kb)}
                    className={`min-h-[40px] rounded-xl px-3.5 py-2 font-mono text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      active
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-indigo-500'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label
                htmlFor="custom-kb-input"
                className="block text-xs font-medium text-slate-600 dark:text-zinc-400"
              >
                Custom Target (KB)
              </label>
              <div className="mt-1 flex items-center gap-2">
                <input
                  id="custom-kb-input"
                  type="number"
                  min={5}
                  max={20480}
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  className="w-28 rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 tabular-nums"
                />
                <button
                  type="button"
                  onClick={handleApplyCustom}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Set KB</span>
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="compress-format"
                className="block text-xs font-medium text-slate-600 dark:text-zinc-400"
              >
                Output Format
              </label>
              <select
                id="compress-format"
                value={outputMime}
                onChange={(e) => {
                  const nextMime = e.target.value as 'image/jpeg' | 'image/webp';
                  setOutputMime(nextMime);
                  reprocessAll(targetKb, nextMime);
                }}
                className="mt-1 min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              >
                <option value="image/jpeg">JPG (Universal)</option>
                <option value="image/webp">WebP (Smallest)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Drop Zone */}
      <DropZone
        accept={tool.accept}
        onFilesSelected={enqueueFiles}
        compact={items.length > 0}
        headline={`Drop images to compress under ${
          targetKb >= 1024
            ? `${(targetKb / 1024).toFixed(targetKb % 1024 === 0 ? 0 : 1)} MB`
            : `${targetKb} KB`
        }`}
        subline="JPG, PNG, WebP, AVIF, or HEIC · Built-in preview, crop, edit & before/after slider · Zero uploads"
        buttonLabel="Select Images to Compress"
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

      {/* Results List */}
      {items.length > 0 && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-zinc-800">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
                {completedItems.length} of {items.length} compressed
              </h2>
              {completedItems.length > 0 && (
                <p className="mt-0.5 font-mono text-xs text-slate-600 dark:text-zinc-400 tabular-nums">
                  Total: {formatBytes(totalBefore)} → {formatBytes(totalAfter)}{' '}
                  {totalBefore > 0 && (
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      (-{Math.max(0, Math.round(((totalBefore - totalAfter) / totalBefore) * 100))}%)
                    </span>
                  )}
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
                const savedPct =
                  item.resultBlob && item.file.size > 0
                    ? Math.round(((item.file.size - item.resultBlob.size) / item.file.size) * 100)
                    : null;
                const hitTarget = item.resultBlob ? item.resultBlob.size <= targetKb * 1024 : false;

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
                            alt={`Compressed preview of ${item.outputName}`}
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
                            <ShimmerProgressBar
                              label={`Compressing under ${targetKb} KB...`}
                            />
                          </div>
                        ) : item.status === 'error' ? (
                          <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                            {item.error}
                          </p>
                        ) : (
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 dark:text-zinc-400 tabular-nums">
                            <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                              <AnimatedCheckmark />
                              {hitTarget ? `Under ${targetKb} KB` : 'Smallest size'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono font-medium text-slate-900 dark:text-zinc-200">
                              Before: {formatBytes(item.file.size)} → After:{' '}
                              {formatBytes(item.resultBlob?.size ?? 0)}
                            </span>
                            {savedPct !== null && savedPct > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                  {savedPct}% smaller
                                </span>
                              </>
                            )}
                            {item.resultWidth && item.resultHeight && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono">
                                  {item.resultWidth} × {item.resultHeight}
                                  {item.scaledDown ? ' (scaled)' : ''}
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
                          <span>Download</span>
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
