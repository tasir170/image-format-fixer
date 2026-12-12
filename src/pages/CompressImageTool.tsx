import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Download,
  Loader2,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DropZone } from '../components/DropZone';
import { ToolPageShell } from '../components/ToolPageShell';
import { TOOL_BY_ID } from '../data/tools';
import {
  compressToTargetKb,
  downloadFilesAsZip,
  formatBytes,
  replaceExtension,
  triggerDownload,
} from '../lib/imageProcessor';
import { useRouter } from '../lib/router';

const TARGET_PRESETS_KB = [
  { label: '20 KB', kb: 20 },
  { label: '50 KB', kb: 50 },
  { label: '100 KB', kb: 100 },
  { label: '200 KB', kb: 200 },
  { label: '500 KB', kb: 500 },
  { label: '1 MB', kb: 1024 },
];

interface CompressedItem {
  id: string;
  file: File;
  outputName: string;
  status: 'pending' | 'processing' | 'done' | 'error';
  blob?: Blob;
  previewUrl?: string;
  width?: number;
  height?: number;
  originalWidth?: number;
  originalHeight?: number;
  qualityUsed?: number;
  scaledDown?: boolean;
  error?: string;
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

  const [targetKb, setTargetKb] = useState<number>(100);
  const [customInput, setCustomInput] = useState<string>('100');
  const [outputMime, setOutputMime] = useState<'image/jpeg' | 'image/webp'>('image/jpeg');
  const [items, setItems] = useState<CompressedItem[]>([]);
  const [zipBusy, setZipBusy] = useState(false);
  const urlsRef = useRef<string[]>([]);

  useEffect(() => {
    return () => {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const runCompressionBatch = useCallback(
    async (batch: CompressedItem[], kbLimit: number, mime: 'image/jpeg' | 'image/webp') => {
      const ext = mime === 'image/webp' ? 'webp' : 'jpg';
      for (const entry of batch) {
        setItems((prev) =>
          prev.map((it) =>
            it.id === entry.id
              ? {
                  ...it,
                  outputName: replaceExtension(it.file.name, ext),
                  status: 'processing',
                  error: undefined,
                }
              : it,
          ),
        );
        try {
          const res = await compressToTargetKb(entry.file, kbLimit, mime);
          urlsRef.current.push(res.previewUrl);
          setItems((prev) =>
            prev.map((it) =>
              it.id === entry.id
                ? {
                    ...it,
                    status: 'done',
                    outputName: replaceExtension(it.file.name, ext),
                    blob: res.blob,
                    previewUrl: res.previewUrl,
                    width: res.width,
                    height: res.height,
                    originalWidth: res.originalWidth,
                    originalHeight: res.originalHeight,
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
      }
    },
    [],
  );

  const enqueueFiles = useCallback(
    (files: File[]) => {
      if (files.length === 0) return;
      const ext = outputMime === 'image/webp' ? 'webp' : 'jpg';
      const newItems: CompressedItem[] = files.map((file) => ({
        id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
        file,
        outputName: replaceExtension(file.name, ext),
        status: 'pending',
      }));
      setItems((prev) => [...prev, ...newItems]);
      void runCompressionBatch(newItems, targetKb, outputMime);
    },
    [outputMime, runCompressionBatch, targetKb],
  );

  useEffect(() => {
    const initial = consumePendingFiles();
    if (initial.length > 0) {
      enqueueFiles(initial);
    }
  }, [consumePendingFiles, enqueueFiles]);

  const handleSelectPreset = (kb: number) => {
    setTargetKb(kb);
    setCustomInput(String(kb));
    if (items.length > 0) {
      const reset = items.map((it) => ({ ...it, status: 'pending' as const }));
      setItems(reset);
      void runCompressionBatch(reset, kb, outputMime);
    }
  };

  const handleApplyCustom = () => {
    const parsed = Number(customInput);
    const safeKb = Number.isFinite(parsed) && parsed >= 5 ? Math.round(parsed) : 100;
    setTargetKb(safeKb);
    setCustomInput(String(safeKb));
    if (items.length > 0) {
      const reset = items.map((it) => ({ ...it, status: 'pending' as const }));
      setItems(reset);
      void runCompressionBatch(reset, safeKb, outputMime);
    }
  };

  const handleDownloadZip = async () => {
    const ready = items.filter((it) => it.status === 'done' && it.blob);
    if (ready.length === 0) return;
    setZipBusy(true);
    try {
      await downloadFilesAsZip(
        ready.map((it) => ({ filename: it.outputName, blob: it.blob! })),
        `compressed-under-${targetKb}kb.zip`,
      );
    } finally {
      setZipBusy(false);
    }
  };

  const completedItems = items.filter((it) => it.status === 'done' && it.blob);
  const totalBefore = completedItems.reduce((sum, it) => sum + it.file.size, 0);
  const totalAfter = completedItems.reduce((sum, it) => sum + (it.blob?.size ?? 0), 0);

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
                  if (items.length > 0) {
                    const reset = items.map((it) => ({ ...it, status: 'pending' as const }));
                    setItems(reset);
                    void runCompressionBatch(reset, targetKb, nextMime);
                  }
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
        headline={`Drop images to compress under ${targetKb >= 1024 ? `${(targetKb / 1024).toFixed(targetKb % 1024 === 0 ? 0 : 1)} MB` : `${targetKb} KB`}`}
        subline="JPG, PNG, WebP, AVIF, or HEIC · Before/after sizes shown locally · Zero uploads"
        buttonLabel="Select Images to Compress"
      />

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
                onClick={() => setItems([])}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear All</span>
              </button>

              {completedItems.length > 0 && (
                <button
                  type="button"
                  onClick={handleDownloadZip}
                  disabled={zipBusy}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {zipBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Archive className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    Download {completedItems.length > 1 ? `All (${completedItems.length}) as ZIP` : 'as ZIP'}
                  </span>
                </button>
              )}
            </div>
          </div>

          <ul className="divide-y divide-slate-200 dark:divide-zinc-800">
            {items.map((item) => {
              const savedPct =
                item.blob && item.file.size > 0
                  ? Math.round(((item.file.size - item.blob.size) / item.file.size) * 100)
                  : null;
              const hitTarget = item.blob ? item.blob.size <= targetKb * 1024 : false;

              return (
                <li
                  key={item.id}
                  className="flex flex-col justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-zinc-800 dark:bg-zinc-800">
                      {item.previewUrl ? (
                        <img
                          src={item.previewUrl}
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
                        <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                          Searching optimal quality under {targetKb} KB...
                        </p>
                      ) : item.status === 'error' ? (
                        <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                          {item.error}
                        </p>
                      ) : (
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 dark:text-zinc-400 tabular-nums">
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            {hitTarget ? `Under ${targetKb} KB` : 'Smallest size'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono font-medium text-slate-900 dark:text-zinc-200">
                            Before: {formatBytes(item.file.size)} → After:{' '}
                            {formatBytes(item.blob?.size ?? 0)}
                          </span>
                          {savedPct !== null && savedPct > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                {savedPct}% smaller
                              </span>
                            </>
                          )}
                          {item.width && item.height && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">
                                {item.width} × {item.height}
                                {item.scaledDown ? ' (scaled)' : ''}
                              </span>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    {item.status === 'done' && item.blob && (
                      <button
                        type="button"
                        onClick={() => triggerDownload(item.blob!, item.outputName)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Download</span>
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={`Remove ${item.file.name}`}
                      onClick={() => setItems((prev) => prev.filter((it) => it.id !== item.id))}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </ToolPageShell>
  );
}
