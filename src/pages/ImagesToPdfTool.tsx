import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Download,
  FileText,
  GripVertical,
  Loader2,
  Trash2,
} from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { DropZone } from '../components/DropZone';
import { ToolPageShell } from '../components/ToolPageShell';
import { TOOL_BY_ID } from '../data/tools';
import {
  createPdfFromImages,
  createThumbnailPreview,
  formatBytes,
  triggerDownload,
} from '../lib/imageProcessor';
import { useRouter } from '../lib/router';

interface PdfPageItem {
  id: string;
  file: File;
  previewUrl?: string;
  width?: number;
  height?: number;
  loading: boolean;
  error?: string;
}

export function ImagesToPdfTool({
  isDark,
  onToggleTheme,
}: {
  isDark: boolean;
  onToggleTheme: () => void;
}) {
  const tool = TOOL_BY_ID['images-to-pdf'];
  const { consumePendingFiles } = useRouter();

  const [pages, setPages] = useState<PdfPageItem[]>([]);
  const [pageSize, setPageSize] = useState<'a4' | 'letter'>('a4');
  const [orientation, setOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [marginMm, setMarginMm] = useState<number>(10);
  const [building, setBuilding] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const urlsRef = useRef<string[]>([]);

  useEffect(() => {
    return () => {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const enqueueFiles = useCallback(async (files: File[]) => {
    if (files.length === 0) return;
    setPdfError(null);

    const placeholders: PdfPageItem[] = files.map((file) => ({
      id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
      file,
      loading: true,
    }));

    setPages((prev) => [...prev, ...placeholders]);

    for (const entry of placeholders) {
      try {
        const preview = await createThumbnailPreview(entry.file);
        urlsRef.current.push(preview.previewUrl);
        setPages((prev) =>
          prev.map((p) =>
            p.id === entry.id
              ? {
                  ...p,
                  loading: false,
                  previewUrl: preview.previewUrl,
                  width: preview.width,
                  height: preview.height,
                }
              : p,
          ),
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to decode this image for PDF.';
        setPages((prev) =>
          prev.map((p) =>
            p.id === entry.id ? { ...p, loading: false, error: message } : p,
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

  const movePage = (index: number, direction: -1 | 1) => {
    setPages((prev) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, moved);
      return copy;
    });
  };

  const handleDragStart = (index: number) => {
    setDragIndex(index);
  };

  const handleDragOverRow = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (dragIndex === null || dragIndex === index) return;
    setPages((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(dragIndex, 1);
      copy.splice(index, 0, moved);
      return copy;
    });
    setDragIndex(index);
  };

  const handleCreatePdf = async () => {
    const validPages = pages.filter((p) => !p.error);
    if (validPages.length === 0) return;
    setBuilding(true);
    setPdfError(null);
    setProgress({ done: 0, total: validPages.length });

    try {
      const blob = await createPdfFromImages(
        validPages.map((p) => p.file),
        { pageSize, orientation, marginMm },
        (done, total) => setProgress({ done, total }),
      );
      triggerDownload(blob, 'images-combined.pdf');
    } catch (err) {
      setPdfError(
        err instanceof Error ? err.message : 'Failed to build PDF in your browser.',
      );
    } finally {
      setBuilding(false);
      setProgress(null);
    }
  };

  const readyCount = pages.filter((p) => !p.loading && !p.error).length;

  return (
    <ToolPageShell tool={tool} isDark={isDark} onToggleTheme={onToggleTheme}>
      {/* PDF Page Settings */}
      <div className="mb-5 grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-3 dark:border-zinc-800 dark:bg-zinc-900">
        <div>
          <label
            htmlFor="pdf-paper-size"
            className="block text-xs font-semibold text-slate-700 dark:text-zinc-300"
          >
            Paper Size
          </label>
          <select
            id="pdf-paper-size"
            value={pageSize}
            onChange={(e) => setPageSize(e.target.value as 'a4' | 'letter')}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          >
            <option value="a4">A4 (210 × 297 mm)</option>
            <option value="letter">US Letter (8.5 × 11 in)</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="pdf-orientation"
            className="block text-xs font-semibold text-slate-700 dark:text-zinc-300"
          >
            Page Orientation
          </label>
          <select
            id="pdf-orientation"
            value={orientation}
            onChange={(e) =>
              setOrientation(e.target.value as 'auto' | 'portrait' | 'landscape')
            }
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          >
            <option value="auto">Auto (match each photo)</option>
            <option value="portrait">Portrait</option>
            <option value="landscape">Landscape</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="pdf-margins"
            className="block text-xs font-semibold text-slate-700 dark:text-zinc-300"
          >
            Page Margin
          </label>
          <select
            id="pdf-margins"
            value={marginMm}
            onChange={(e) => setMarginMm(Number(e.target.value))}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          >
            <option value={0}>No Margin (Full Bleed)</option>
            <option value={10}>Standard Margin (10 mm)</option>
            <option value={20}>Wide Margin (20 mm)</option>
          </select>
        </div>
      </div>

      {/* Drop Zone */}
      <DropZone
        accept={tool.accept}
        onFilesSelected={(files) => void enqueueFiles(files)}
        compact={pages.length > 0}
        headline="Drop JPG, PNG, WebP, or HEIC images to combine into PDF"
        subline="Reorder pages below, pick A4 or Letter, and export locally · Zero uploads"
        buttonLabel="Add Images to PDF"
      />

      {pdfError && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{pdfError}</span>
        </div>
      )}

      {/* Reorderable Pages & Create PDF */}
      {pages.length > 0 && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-zinc-800">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
                {pages.length} {pages.length === 1 ? 'page' : 'pages'} in PDF
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                Drag rows or use arrows to reorder pages before exporting.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setPages([])}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear All</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCreatePdf()}
                disabled={building || readyCount === 0}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {building ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {building && progress
                    ? `Building PDF (${progress.done}/${progress.total})...`
                    : `Create & Download PDF (${readyCount})`}
                </span>
              </button>
            </div>
          </div>

          <ul className="divide-y divide-slate-200 dark:divide-zinc-800">
            {pages.map((page, index) => (
              <li
                key={page.id}
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragOver={(e) => handleDragOverRow(e, index)}
                onDragEnd={() => setDragIndex(null)}
                className={`flex items-center justify-between gap-4 px-5 py-3.5 transition-colors ${
                  dragIndex === index ? 'bg-indigo-50/60 dark:bg-indigo-950/30' : ''
                }`}
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span
                    aria-hidden="true"
                    className="cursor-grab text-slate-400 hover:text-slate-600 dark:text-zinc-500"
                  >
                    <GripVertical className="h-4 w-4" />
                  </span>

                  <span className="w-12 shrink-0 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                    Page {index + 1}
                  </span>

                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-zinc-800 dark:bg-zinc-800">
                    {page.previewUrl ? (
                      <img
                        src={page.previewUrl}
                        alt={`Page ${index + 1}: ${page.file.name}`}
                        className="h-full w-full object-cover"
                      />
                    ) : page.error ? (
                      <AlertCircle className="h-4 w-4 text-rose-500" aria-hidden="true" />
                    ) : page.loading ? (
                      <Loader2
                        className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400"
                        aria-hidden="true"
                      />
                    ) : (
                      <FileText className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-semibold text-slate-900 dark:text-zinc-100">
                      {page.file.name}
                    </p>
                    {page.error ? (
                      <p className="mt-0.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                        {page.error}
                      </p>
                    ) : (
                      <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
                        {formatBytes(page.file.size)}
                        {page.width && page.height ? ` · ${page.width} × ${page.height}` : ''}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label={`Move ${page.file.name} up`}
                    disabled={index === 0}
                    onClick={() => movePage(index, -1)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-35 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${page.file.name} down`}
                    disabled={index === pages.length - 1}
                    onClick={() => movePage(index, 1)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-35 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${page.file.name}`}
                    onClick={() => setPages((prev) => prev.filter((p) => p.id !== page.id))}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-rose-600 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ToolPageShell>
  );
}
