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
  createThumbnailPreview,
  downloadFilesAsZip,
  formatBytes,
  getSourceFormatLabel,
  replaceExtension,
  resizeImageFile,
  triggerDownload,
} from '../lib/imageProcessor';
import { useRouter } from '../lib/router';
import { useEditableQueue } from '../lib/useEditableQueue';

const SIZE_PRESETS = [
  { label: 'Instagram Square', width: 1080, height: 1080 },
  { label: 'HD (720p)', width: 1280, height: 720 },
  { label: 'Full HD (1080p)', width: 1920, height: 1080 },
  { label: '4K UHD', width: 3840, height: 2160 },
  { label: 'Profile', width: 600, height: 600 },
  { label: 'Thumbnail', width: 400, height: 400 },
];

export function ResizeImageTool({
  isDark,
  onToggleTheme,
}: {
  isDark: boolean;
  onToggleTheme: () => void;
}) {
  const tool = TOOL_BY_ID['resize-image'];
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

  const [mode, setMode] = useState<'pixels' | 'percent'>('pixels');
  const [widthInput, setWidthInput] = useState<string>('1200');
  const [heightInput, setHeightInput] = useState<string>('1200');
  const [percent, setPercent] = useState<number>(50);
  const [maintainAspect, setMaintainAspect] = useState<boolean>(true);
  const [aspectRatio, setAspectRatio] = useState<number | null>(null);
  const [outputMime, setOutputMime] = useState<'original' | 'image/jpeg' | 'image/png' | 'image/webp'>('original');
  const [quality, setQuality] = useState<number>(90);
  const [zipBusy, setZipBusy] = useState(false);

  const debounceRef = useRef<Map<string, number>>(new Map());
  const optsRef = useRef({
    mode,
    widthInput,
    heightInput,
    percent,
    maintainAspect,
    outputMime,
    quality,
  });
  optsRef.current = {
    mode,
    widthInput,
    heightInput,
    percent,
    maintainAspect,
    outputMime,
    quality,
  };

  useEffect(() => {
    const timers = debounceRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const processSingle = useCallback(
    async (
      entry: EditableImageEntry,
      opts: {
        mode: 'pixels' | 'percent';
        w: number;
        h: number;
        percent: number;
        maintainAspect: boolean;
        outputMime: 'original' | 'image/jpeg' | 'image/png' | 'image/webp';
        quality: number;
      },
    ) => {
      setItems((prev) =>
        prev.map((it) =>
          it.id === entry.id ? { ...it, status: 'processing', error: undefined } : it,
        ),
      );
      try {
        const res = await resizeImageFile(entry.file, {
          mode: opts.mode,
          width: opts.w,
          height: opts.h,
          percent: opts.percent,
          maintainAspect: opts.maintainAspect,
          outputMime: opts.outputMime,
          quality: opts.quality / 100,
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
                  outputName: replaceExtension(it.file.name, res.outputExt),
                  targetFormat: res.outputExt.toUpperCase(),
                  resultBlob: res.blob,
                  resultPreviewUrl: res.previewUrl,
                  sourceCanvas: res.sourceCanvas,
                  originalPreviewUrl: res.originalPreviewUrl,
                  originalWidth: res.sourceCanvas.width,
                  originalHeight: res.sourceCanvas.height,
                  resultWidth: res.width,
                  resultHeight: res.height,
                }
              : it,
          ),
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Could not resize this image locally.';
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
    (updated: EditableImageEntry) => {
      const existing = debounceRef.current.get(updated.id);
      if (existing) window.clearTimeout(existing);
      const timer = window.setTimeout(() => {
        debounceRef.current.delete(updated.id);
        const cur = optsRef.current;
        void processSingle(updated, {
          mode: cur.mode,
          w: Number(cur.widthInput) || 1200,
          h: Number(cur.heightInput) || 1200,
          percent: cur.percent,
          maintainAspect: cur.maintainAspect,
          outputMime: cur.outputMime,
          quality: cur.quality,
        });
      }, 180);
      debounceRef.current.set(updated.id, timer);
    },
    [processSingle],
  );

  const enqueueFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;

      let detectedW = Number(optsRef.current.widthInput) || 1200;
      let detectedH = Number(optsRef.current.heightInput) || 1200;
      let firstDecoded: {
        previewUrl: string;
        sourceCanvas: HTMLCanvasElement;
        width: number;
        height: number;
      } | null = null;

      if (items.length === 0 && files[0]) {
        try {
          firstDecoded = await createThumbnailPreview(files[0]);
          trackUrl(firstDecoded.previewUrl);
          const ratio = firstDecoded.width / firstDecoded.height;
          setAspectRatio(ratio);
          if (optsRef.current.maintainAspect) {
            detectedW = Math.min(firstDecoded.width, 1920);
            detectedH = Math.max(1, Math.round(detectedW / ratio));
            setWidthInput(String(detectedW));
            setHeightInput(String(detectedH));
          }
        } catch {
          // resizeImageFile reports clear error cleanly
        }
      }

      const newItems: EditableImageEntry[] = files.map((file, idx) => ({
        id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
        file,
        outputName: file.name,
        sourceFormat: getSourceFormatLabel(file),
        status: 'pending',
        sourceCanvas: idx === 0 && firstDecoded ? firstDecoded.sourceCanvas : undefined,
        originalPreviewUrl: idx === 0 && firstDecoded ? firstDecoded.previewUrl : undefined,
        originalWidth: idx === 0 && firstDecoded ? firstDecoded.width : undefined,
        originalHeight: idx === 0 && firstDecoded ? firstDecoded.height : undefined,
        edits: createDefaultEditState(),
        historyPast: [],
        historyFuture: [],
      }));

      setItems((prev) => [...prev, ...newItems]);
      setSelectedId((prev) => prev ?? newItems[0].id);

      const cur = optsRef.current;
      for (const item of newItems) {
        await processSingle(item, {
          mode: cur.mode,
          w: detectedW,
          h: detectedH,
          percent: cur.percent,
          maintainAspect: cur.maintainAspect,
          outputMime: cur.outputMime,
          quality: cur.quality,
        });
      }
    },
    [items.length, processSingle, setItems, setSelectedId, trackUrl],
  );

  useEffect(() => {
    const initial = consumePendingFiles();
    if (initial.length > 0) {
      void enqueueFiles(initial);
    }
  }, [consumePendingFiles, enqueueFiles]);

  const handleWidthChange = (val: string) => {
    setWidthInput(val);
    const num = Number(val);
    if (maintainAspect && aspectRatio && Number.isFinite(num) && num > 0) {
      setHeightInput(String(Math.max(1, Math.round(num / aspectRatio))));
    }
  };

  const handleHeightChange = (val: string) => {
    setHeightInput(val);
    const num = Number(val);
    if (maintainAspect && aspectRatio && Number.isFinite(num) && num > 0) {
      setWidthInput(String(Math.max(1, Math.round(num * aspectRatio))));
    }
  };

  const runBatchWith = (opts: {
    mode: 'pixels' | 'percent';
    w: number;
    h: number;
    percent: number;
    maintainAspect: boolean;
    outputMime: 'original' | 'image/jpeg' | 'image/png' | 'image/webp';
    quality: number;
  }) => {
    if (items.length === 0) return;
    void (async () => {
      for (const item of items) {
        await processSingle(item, opts);
      }
    })();
  };

  const applyPreset = (w: number, h: number) => {
    setMode('pixels');
    setMaintainAspect(false);
    setWidthInput(String(w));
    setHeightInput(String(h));
    runBatchWith({
      mode: 'pixels',
      w,
      h,
      percent,
      maintainAspect: false,
      outputMime,
      quality,
    });
  };

  const handleApplyResize = () => {
    runBatchWith({
      mode,
      w: Number(widthInput) || 1200,
      h: Number(heightInput) || 1200,
      percent,
      maintainAspect,
      outputMime,
      quality,
    });
  };

  const handleDownloadZip = async () => {
    const ready = items.filter((it) => it.status === 'done' && it.resultBlob);
    if (ready.length === 0) return;
    setZipBusy(true);
    try {
      await downloadFilesAsZip(
        ready.map((it) => ({ filename: it.outputName, blob: it.resultBlob! })),
        'resized-images.zip',
      );
    } finally {
      setZipBusy(false);
    }
  };

  const completedItems = items.filter((it) => it.status === 'done' && it.resultBlob);

  return (
    <ToolPageShell tool={tool} isDark={isDark} onToggleTheme={onToggleTheme}>
      {/* Resize Configuration Panel */}
      <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-zinc-800">
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-zinc-800 dark:bg-zinc-950">
            <button
              type="button"
              onClick={() => setMode('pixels')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'pixels'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              By Pixels (px)
            </button>
            <button
              type="button"
              onClick={() => setMode('percent')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'percent'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              By Percentage (%)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label
              htmlFor="resize-format"
              className="text-xs font-medium text-slate-600 dark:text-zinc-400"
            >
              Format:
            </label>
            <select
              id="resize-format"
              value={outputMime}
              onChange={(e) =>
                setOutputMime(
                  e.target.value as 'original' | 'image/jpeg' | 'image/png' | 'image/webp',
                )
              }
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            >
              <option value="original">Keep Original</option>
              <option value="image/jpeg">JPG</option>
              <option value="image/png">PNG</option>
              <option value="image/webp">WebP</option>
            </select>

            <label
              htmlFor="resize-quality"
              className="text-xs font-medium text-slate-600 dark:text-zinc-400 tabular-nums"
            >
              Quality: {quality}%
            </label>
            <input
              id="resize-quality"
              type="range"
              min={20}
              max={100}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="h-1.5 w-24 cursor-pointer accent-indigo-600"
            />
          </div>
        </div>

        {mode === 'pixels' ? (
          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label
                  htmlFor="resize-width"
                  className="block text-xs font-medium text-slate-600 dark:text-zinc-400"
                >
                  Width (px)
                </label>
                <input
                  id="resize-width"
                  type="number"
                  min={1}
                  max={10000}
                  value={widthInput}
                  onChange={(e) => handleWidthChange(e.target.value)}
                  className="mt-1 w-32 rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="resize-height"
                  className="block text-xs font-medium text-slate-600 dark:text-zinc-400"
                >
                  Height (px)
                </label>
                <input
                  id="resize-height"
                  type="number"
                  min={1}
                  max={10000}
                  value={heightInput}
                  onChange={(e) => handleHeightChange(e.target.value)}
                  className="mt-1 w-32 rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 tabular-nums"
                />
              </div>

              <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-zinc-300">
                <input
                  type="checkbox"
                  checked={maintainAspect}
                  onChange={(e) => setMaintainAspect(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
                />
                <span>Keep aspect ratio</span>
              </label>

              {items.length > 0 && (
                <button
                  type="button"
                  onClick={handleApplyResize}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Apply Resize</span>
                </button>
              )}
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                Common Size Presets
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {SIZE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyPreset(preset.width, preset.height)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-indigo-500 tabular-nums"
                  >
                    {preset.label} ({preset.width}×{preset.height})
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <div className="flex flex-wrap gap-2">
              {[25, 50, 75, 150].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPercent(p)}
                  className={`min-h-[40px] rounded-xl px-3.5 py-2 font-mono text-xs font-semibold transition-colors tabular-nums ${
                    percent === p
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
                  }`}
                >
                  {p}%
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="percent-input"
                className="text-xs font-medium text-slate-600 dark:text-zinc-400"
              >
                Custom %:
              </label>
              <input
                id="percent-input"
                type="number"
                min={5}
                max={400}
                value={percent}
                onChange={(e) => setPercent(Math.max(5, Math.min(400, Number(e.target.value) || 50)))}
                className="w-24 rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 tabular-nums"
              />
            </div>

            {items.length > 0 && (
              <button
                type="button"
                onClick={handleApplyResize}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Apply {percent}% Scale</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Drop Zone */}
      <DropZone
        accept={tool.accept}
        onFilesSelected={(files) => void enqueueFiles(files)}
        compact={items.length > 0}
        headline="Drop images to resize locally"
        subline="Supports JPG, PNG, WebP, AVIF, and HEIC · Built-in preview, crop & editor · Batch ZIP export"
        buttonLabel="Select Images to Resize"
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
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
              {completedItems.length} of {items.length} resized
            </h2>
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
                            alt={`Resized preview of ${item.outputName}`}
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
                            <ShimmerProgressBar label="Resizing locally..." />
                          </div>
                        ) : item.status === 'error' ? (
                          <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                            {item.error}
                          </p>
                        ) : (
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 dark:text-zinc-400 tabular-nums">
                            <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                              <AnimatedCheckmark />
                              Resized
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono font-medium text-slate-900 dark:text-zinc-200">
                              {item.originalWidth}×{item.originalHeight} → {item.resultWidth}×
                              {item.resultHeight}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">
                              {formatBytes(item.file.size)} → {formatBytes(item.resultBlob?.size ?? 0)}
                            </span>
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
