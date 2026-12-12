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
import { ToolDefinition } from '../data/tools';
import {
  convertImageFile,
  downloadFilesAsZip,
  formatBytes,
  replaceExtension,
  triggerDownload,
} from '../lib/imageProcessor';
import { useRouter } from '../lib/router';

interface ConvertedItem {
  id: string;
  file: File;
  outputName: string;
  status: 'pending' | 'processing' | 'done' | 'error';
  blob?: Blob;
  previewUrl?: string;
  width?: number;
  height?: number;
  error?: string;
}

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
  const [items, setItems] = useState<ConvertedItem[]>([]);
  const [quality, setQuality] = useState<number>(defaultQuality);
  const [zipBusy, setZipBusy] = useState(false);
  const urlsRef = useRef<string[]>([]);

  useEffect(() => {
    return () => {
      urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const processBatch = useCallback(
    async (batch: ConvertedItem[], qPercent: number) => {
      for (const entry of batch) {
        setItems((prev) =>
          prev.map((it) =>
            it.id === entry.id ? { ...it, status: 'processing', error: undefined } : it,
          ),
        );
        try {
          const result = await convertImageFile(entry.file, targetMime, qPercent / 100);
          urlsRef.current.push(result.previewUrl);
          setItems((prev) =>
            prev.map((it) =>
              it.id === entry.id
                ? {
                    ...it,
                    status: 'done',
                    blob: result.blob,
                    previewUrl: result.previewUrl,
                    width: result.width,
                    height: result.height,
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
      }
    },
    [targetMime],
  );

  const enqueueFiles = useCallback(
    (files: File[]) => {
      if (files.length === 0) return;
      const newItems: ConvertedItem[] = files.map((file) => ({
        id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
        file,
        outputName: replaceExtension(file.name, targetExt),
        status: 'pending',
      }));
      setItems((prev) => [...prev, ...newItems]);
      void processBatch(newItems, quality);
    },
    [processBatch, quality, targetExt],
  );

  useEffect(() => {
    const initial = consumePendingFiles();
    if (initial.length > 0) {
      enqueueFiles(initial);
    }
  }, [consumePendingFiles, enqueueFiles]);

  const handleReconvertAll = () => {
    if (items.length === 0) return;
    const resetItems = items.map((it) => ({ ...it, status: 'pending' as const }));
    setItems(resetItems);
    void processBatch(resetItems, quality);
  };

  const handleDownloadZip = async () => {
    const ready = items.filter((it) => it.status === 'done' && it.blob);
    if (ready.length === 0) return;
    setZipBusy(true);
    try {
      await downloadFilesAsZip(
        ready.map((it) => ({ filename: it.outputName, blob: it.blob! })),
        `${tool.id}-converted.zip`,
      );
    } finally {
      setZipBusy(false);
    }
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const clearAll = () => {
    setItems([]);
  };

  const completedItems = items.filter((it) => it.status === 'done' && it.blob);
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
        subline={`Convert locally to ${targetExt.toUpperCase()} · Multiple files & ZIP export · Your files never leave your device`}
        buttonLabel={`Select ${tool.acceptLabel}`}
      />

      {/* Batch Action Toolbar */}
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

          {/* File List */}
          <ul className="divide-y divide-slate-200 dark:divide-zinc-800">
            {items.map((item) => {
              const sizeDiff =
                item.blob && item.file.size > 0
                  ? Math.round(((item.blob.size - item.file.size) / item.file.size) * 100)
                  : null;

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
                        <div className="mt-1.5 w-44">
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
                            <div className="h-full w-2/3 animate-pulse rounded-full bg-indigo-600" />
                          </div>
                          <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                            Converting locally...
                          </p>
                        </div>
                      ) : item.status === 'error' ? (
                        <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                          {item.error}
                        </p>
                      ) : (
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Ready
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">
                            {formatBytes(item.file.size)} → {formatBytes(item.blob?.size ?? 0)}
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
                          {item.width && item.height && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">
                                {item.width} × {item.height}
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
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </ToolPageShell>
  );
}
