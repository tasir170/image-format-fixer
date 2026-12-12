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
import { useCallback, useEffect, useRef, useState } from 'react';
import { DropZone } from '../components/DropZone';
import { ToolPageShell } from '../components/ToolPageShell';
import { TOOL_BY_ID } from '../data/tools';
import {
  ExifInspectionResult,
  downloadFilesAsZip,
  formatBytes,
  inspectExifMetadata,
  replaceExtension,
  stripExifMetadata,
  triggerDownload,
} from '../lib/imageProcessor';
import { useRouter } from '../lib/router';

interface ExifItem {
  id: string;
  file: File;
  outputName: string;
  status: 'processing' | 'done' | 'error';
  inspection?: ExifInspectionResult;
  cleanBlob?: Blob;
  previewUrl?: string;
  width?: number;
  height?: number;
  error?: string;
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
  const [items, setItems] = useState<ExifItem[]>([]);
  const [zipBusy, setZipBusy] = useState(false);
  const urlsRef = useRef<string[]>([]);

  useEffect(() => {
    return () => {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const enqueueFiles = useCallback(async (files: File[]) => {
    if (files.length === 0) return;
    const placeholders: ExifItem[] = files.map((file) => ({
      id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
      file,
      outputName: file.name,
      status: 'processing',
    }));

    setItems((prev) => [...prev, ...placeholders]);

    for (const item of placeholders) {
      try {
        const [inspection, stripped] = await Promise.all([
          inspectExifMetadata(item.file),
          stripExifMetadata(item.file),
        ]);
        urlsRef.current.push(stripped.previewUrl);

        setItems((prev) =>
          prev.map((it) =>
            it.id === item.id
              ? {
                  ...it,
                  status: 'done',
                  outputName: replaceExtension(item.file.name, stripped.outputExt),
                  inspection,
                  cleanBlob: stripped.blob,
                  previewUrl: stripped.previewUrl,
                  width: stripped.width,
                  height: stripped.height,
                }
              : it,
          ),
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to process EXIF metadata locally.';
        setItems((prev) =>
          prev.map((it) =>
            it.id === item.id ? { ...it, status: 'error', error: message } : it,
          ),
        );
      }
    }
  }, []);

  useEffect(() => {
    const initial = consumePendingFiles();
    if (initial.length > 0) {
      void enqueueFiles(initial);
    }
  }, [consumePendingFiles, enqueueFiles]);

  const handleDownloadZip = async () => {
    const ready = items.filter((it) => it.status === 'done' && it.cleanBlob);
    if (ready.length === 0) return;
    setZipBusy(true);
    try {
      await downloadFilesAsZip(
        ready.map((it) => ({ filename: it.outputName, blob: it.cleanBlob! })),
        'exif-removed-photos.zip',
      );
    } finally {
      setZipBusy(false);
    }
  };

  const completedItems = items.filter((it) => it.status === 'done' && it.cleanBlob);

  return (
    <ToolPageShell tool={tool} isDark={isDark} onToggleTheme={onToggleTheme}>
      <DropZone
        accept={tool.accept}
        onFilesSelected={(files) => void enqueueFiles(files)}
        compact={items.length > 0}
        headline="Drop photos to inspect & remove hidden EXIF metadata"
        subline="Finds GPS location, camera model, lens, and timestamps locally, then strips all metadata"
        buttonLabel="Select Photos to Clean"
      />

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
                    Download {completedItems.length > 1 ? `All (${completedItems.length}) Clean ZIP` : 'Clean ZIP'}
                  </span>
                </button>
              )}
            </div>
          </div>

          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-zinc-800 dark:bg-zinc-800">
                    {item.previewUrl ? (
                      <img
                        src={item.previewUrl}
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
                    {item.status === 'processing' ? (
                      <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                        Scanning EXIF tags and creating clean copy...
                      </p>
                    ) : item.status === 'error' ? (
                      <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                        {item.error}
                      </p>
                    ) : (
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 dark:text-zinc-400 tabular-nums">
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Metadata removed
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">
                          {formatBytes(item.file.size)} → {formatBytes(item.cleanBlob?.size ?? 0)}
                        </span>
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
                  {item.status === 'done' && item.cleanBlob && (
                    <button
                      type="button"
                      onClick={() => triggerDownload(item.cleanBlob!, item.outputName)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Download Clean Photo</span>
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
              </div>

              {/* Metadata Found Before Cleaning */}
              {item.status === 'done' && item.inspection && (
                <div className="mt-4 border-t border-slate-100 pt-4 dark:border-zinc-800">
                  {item.inspection.entries.length > 0 ? (
                    <div>
                      <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-zinc-200">
                        {item.inspection.hasGps ? (
                          <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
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
                      No readable EXIF or GPS tags were found in this file. Your download is still
                      freshly re-encoded with zero hidden metadata blocks.
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </ToolPageShell>
  );
}
