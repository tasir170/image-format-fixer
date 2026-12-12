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
import { AnimatePresence, motion } from 'motion/react';
import React, { useCallback, useEffect, useState } from 'react';
import { DropZone } from '../components/DropZone';
import { EditableImageEntry, ImagePreviewEditor } from '../components/ImagePreviewEditor';
import {
  AnimatedCheckmark,
  MagneticButton,
  ShimmerProgressBar,
} from '../components/MotionPrimitives';
import { ToolPageShell } from '../components/ToolPageShell';
import { TOOL_BY_ID } from '../data/tools';
import {
  createDefaultEditState,
  isEditStateModified,
  renderEditedCanvas,
} from '../lib/imageEditor';
import {
  createPdfFromImages,
  createThumbnailPreview,
  formatBytes,
  getSourceFormatLabel,
  triggerDownload,
} from '../lib/imageProcessor';
import { useRouter } from '../lib/router';
import { useEditableQueue } from '../lib/useEditableQueue';

export function ImagesToPdfTool({
  isDark,
  onToggleTheme,
}: {
  isDark: boolean;
  onToggleTheme: () => void;
}) {
  const tool = TOOL_BY_ID['images-to-pdf'];
  const { consumePendingFiles } = useRouter();

  const {
    items: pages,
    setItems: setPages,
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

  const [pageSize, setPageSize] = useState<'a4' | 'letter'>('a4');
  const [orientation, setOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [marginMm, setMarginMm] = useState<number>(10);
  const [building, setBuilding] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const enqueueFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      setPdfError(null);

      const placeholders: EditableImageEntry[] = files.map((file) => ({
        id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
        file,
        outputName: file.name,
        sourceFormat: getSourceFormatLabel(file),
        targetFormat: 'PDF Page',
        status: 'processing',
        edits: createDefaultEditState(),
        historyPast: [],
        historyFuture: [],
      }));

      setPages((prev) => [...prev, ...placeholders]);
      setSelectedId((prev) => prev ?? placeholders[0].id);

      for (const entry of placeholders) {
        try {
          const preview = await createThumbnailPreview(entry.file);
          trackUrl(preview.previewUrl);
          setPages((prev) =>
            prev.map((p) =>
              p.id === entry.id
                ? {
                    ...p,
                    status: 'done',
                    sourceCanvas: preview.sourceCanvas,
                    originalPreviewUrl: preview.previewUrl,
                    resultPreviewUrl: preview.previewUrl,
                    originalWidth: preview.width,
                    originalHeight: preview.height,
                    resultWidth: preview.width,
                    resultHeight: preview.height,
                  }
                : p,
            ),
          );
        } catch (err) {
          const message =
            err instanceof Error ? err.message : 'Unable to decode this image for PDF.';
          setPages((prev) =>
            prev.map((p) =>
              p.id === entry.id ? { ...p, status: 'error', error: message } : p,
            ),
          );
        }
      }
    },
    [setPages, setSelectedId, trackUrl],
  );

  useEffect(() => {
    const initial = consumePendingFiles();
    if (initial.length > 0) {
      void enqueueFiles(initial);
    }
  }, [consumePendingFiles, enqueueFiles]);

  // Keep page dimensions / thumbnail updated when edits are applied
  const refreshEditedDimensions = useCallback(
    (updated: EditableImageEntry) => {
      if (!updated.sourceCanvas) return;
      const previewCanvas = renderEditedCanvas(updated.sourceCanvas, updated.edits, {
        maxDimension: 600,
      });
      const outW = updated.edits.crop
        ? Math.max(1, Math.round(updated.sourceCanvas.width * updated.edits.crop.w))
        : updated.sourceCanvas.width;
      const outH = updated.edits.crop
        ? Math.max(1, Math.round(updated.sourceCanvas.height * updated.edits.crop.h))
        : updated.sourceCanvas.height;
      const rotatedW =
        updated.edits.rotation === 90 || updated.edits.rotation === 270 ? outH : outW;
      const rotatedH =
        updated.edits.rotation === 90 || updated.edits.rotation === 270 ? outW : outH;
      const thumbUrl = isEditStateModified(updated.edits)
        ? previewCanvas.toDataURL('image/jpeg', 0.85)
        : updated.originalPreviewUrl;

      setPages((prev) =>
        prev.map((p) =>
          p.id === updated.id
            ? {
                ...p,
                resultPreviewUrl: thumbUrl,
                resultWidth: rotatedW,
                resultHeight: rotatedH,
              }
            : p,
        ),
      );
    },
    [setPages],
  );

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
    const validPages = pages.filter((p) => p.status === 'done');
    if (validPages.length === 0) return;
    setBuilding(true);
    setPdfError(null);
    setProgress({ done: 0, total: validPages.length });

    try {
      const blob = await createPdfFromImages(
        validPages.map((p) => ({
          file: p.file,
          sourceCanvas: p.sourceCanvas,
          edits: p.edits,
        })),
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

  const readyCount = pages.filter((p) => p.status === 'done').length;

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
        subline="Built-in preview & editor per page · Reorder pages, pick A4 or Letter · Zero uploads"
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

      {/* Interactive Large Preview & Editor */}
      {pages.length > 0 && (
        <ImagePreviewEditor
          items={pages}
          selectedId={selectedId}
          onSelectId={setSelectedId}
          onUpdateEdits={(id, nextEdits, opts) =>
            applyEditUpdate(id, nextEdits, opts, refreshEditedDimensions)
          }
          onUndo={(id) => undoEdit(id, refreshEditedDimensions)}
          onRedo={(id) => redoEdit(id, refreshEditedDimensions)}
          onResetAll={(id) => resetAllEdits(id, refreshEditedDimensions)}
          onDuplicate={duplicateItem}
          onRemove={removeItem}
          supportsBeforeAfter={false}
        />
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
                Click a row to edit that page above, or drag / use arrows to reorder.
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

              <MagneticButton
                onClick={() => void handleCreatePdf()}
                disabled={building || readyCount === 0}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60 whitespace-nowrap shrink-0"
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
              </MagneticButton>
            </div>
          </div>

          <ul className="divide-y divide-slate-200 dark:divide-zinc-800">
            <AnimatePresence initial={false}>
              {pages.map((page, index) => {
                const isSelected = page.id === selectedId;
                return (
                  <motion.li
                    key={page.id}
                    initial={{ opacity: 0, y: 12, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 26 }}
                    draggable
                    onDragStart={() => handleDragStart(index)}
                    onDragOver={(e) => handleDragOverRow(e, index)}
                    onDragEnd={() => setDragIndex(null)}
                    onClick={() => setSelectedId(page.id)}
                    className={`flex cursor-pointer items-center justify-between gap-4 px-5 py-3.5 transition-colors ${
                      dragIndex === index
                        ? 'bg-indigo-50/80 dark:bg-indigo-950/35'
                        : isSelected
                          ? 'bg-indigo-50/50 dark:bg-indigo-950/20'
                          : 'hover:bg-slate-50/70 dark:hover:bg-zinc-800/40'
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
                        {page.resultPreviewUrl ? (
                          <img
                            src={page.resultPreviewUrl}
                            alt={`Page ${index + 1}: ${page.file.name}`}
                            className="h-full w-full object-cover"
                          />
                        ) : page.error ? (
                          <AlertCircle className="h-4 w-4 text-rose-500" aria-hidden="true" />
                        ) : page.status === 'processing' ? (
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
                        {page.status === 'processing' ? (
                          <div className="mt-1">
                            <ShimmerProgressBar label="Decoding page..." />
                          </div>
                        ) : page.error ? (
                          <p className="mt-0.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                            {page.error}
                          </p>
                        ) : (
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
                            <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                              <AnimatedCheckmark />
                              Ready
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">
                              {formatBytes(page.file.size)}
                              {page.resultWidth && page.resultHeight
                                ? ` · ${page.resultWidth} × ${page.resultHeight}`
                                : ''}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-1.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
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
                        onClick={() => removeItem(page.id)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-rose-600 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800"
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
