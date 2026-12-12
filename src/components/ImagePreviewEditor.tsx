import {
  Check,
  Columns2,
  Copy,
  Crop,
  FlipHorizontal2,
  FlipVertical2,
  Maximize2,
  Redo2,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { motion } from 'motion/react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ASPECT_PRESETS,
  AspectPresetId,
  CropRect,
  DEFAULT_CROP,
  FILTER_PRESETS,
  ImageEditState,
  TextOverlay,
  cloneEditState,
  createDefaultEditState,
  isEditStateModified,
  renderEditedCanvas,
  renderOrientedCanvas,
} from '../lib/imageEditor';
import { formatBytes } from '../lib/imageProcessor';

export interface EditableImageEntry {
  id: string;
  file: File;
  outputName: string;
  sourceFormat: string;
  targetFormat?: string;
  status: 'pending' | 'processing' | 'done' | 'error';
  sourceCanvas?: HTMLCanvasElement;
  originalPreviewUrl?: string;
  resultPreviewUrl?: string;
  resultBlob?: Blob;
  originalWidth?: number;
  originalHeight?: number;
  resultWidth?: number;
  resultHeight?: number;
  error?: string;
  edits: ImageEditState;
  historyPast: ImageEditState[];
  historyFuture: ImageEditState[];
}

interface ImagePreviewEditorProps {
  items: EditableImageEntry[];
  selectedId: string | null;
  onSelectId: (id: string) => void;
  onUpdateEdits: (
    id: string,
    nextEdits: ImageEditState,
    options?: { commitHistory?: boolean },
  ) => void;
  onUndo: (id: string) => void;
  onRedo: (id: string) => void;
  onResetAll: (id: string) => void;
  onDuplicate: (id: string) => void;
  onRemove?: (id: string) => void;
  supportsBeforeAfter?: boolean;
}

type EditorTab = 'transform' | 'crop' | 'adjust' | 'filters' | 'text';

const TEXT_COLORS = ['#FFFFFF', '#0F172A', '#4F46E5', '#F43F5E', '#F59E0B', '#10B981'];

export function ImagePreviewEditor({
  items,
  selectedId,
  onSelectId,
  onUpdateEdits,
  onUndo,
  onRedo,
  onResetAll,
  onDuplicate,
  onRemove,
  supportsBeforeAfter = true,
}: ImagePreviewEditorProps) {
  const selectedItem = useMemo(
    () => items.find((it) => it.id === selectedId) ?? items[0] ?? null,
    [items, selectedId],
  );

  const [activeTab, setActiveTab] = useState<EditorTab>('transform');
  const [compareMode, setCompareMode] = useState<boolean>(false);
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [cropDraft, setCropDraft] = useState<CropRect>(DEFAULT_CROP);
  const [aspectPreset, setAspectPreset] = useState<AspectPresetId>('free');
  const [activeTextId, setActiveTextId] = useState<string | null>(null);
  const [editedPreviewDataUrl, setEditedPreviewDataUrl] = useState<string | null>(null);
  const [orientedPreviewUrl, setOrientedPreviewUrl] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const imageBoxRef = useRef<HTMLDivElement>(null);
  const isPanningRef = useRef(false);
  const panStartRef = useRef<{ x: number; y: number; panX: number; panY: number }>({
    x: 0,
    y: 0,
    panX: 0,
    panY: 0,
  });
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);
  const isDraggingSplitRef = useRef(false);
  const cropDragRef = useRef<{
    handle: 'move' | 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';
    startX: number;
    startY: number;
    startCrop: CropRect;
  } | null>(null);
  const textDragRef = useRef<{
    overlayId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  // Sync draft crop & zoom when selected item changes
  useEffect(() => {
    if (!selectedItem) return;
    setCropDraft({ ...selectedItem.edits.crop });
    setActiveTextId(selectedItem.edits.textOverlays[0]?.id ?? null);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [selectedItem?.id]);

  // Turn off compare mode automatically when entering Crop or Text tab
  useEffect(() => {
    if (activeTab === 'crop' || activeTab === 'text') {
      setCompareMode(false);
    }
  }, [activeTab]);

  // Generate fast interactive preview from sourceCanvas + edits
  useEffect(() => {
    if (!selectedItem?.sourceCanvas) {
      setEditedPreviewDataUrl(null);
      setOrientedPreviewUrl(null);
      return;
    }

    const previewCanvas = renderEditedCanvas(selectedItem.sourceCanvas, selectedItem.edits, {
      maxDimension: 1200,
    });
    setEditedPreviewDataUrl(previewCanvas.toDataURL('image/jpeg', 0.9));

    if (activeTab === 'crop') {
      // Oriented uncropped canvas for interactive crop overlay
      const oriented = renderOrientedCanvas(
        selectedItem.sourceCanvas,
        selectedItem.edits.rotation,
        selectedItem.edits.flipH,
        selectedItem.edits.flipV,
      );
      // Scale down for snappy UI if very large
      const maxDim = 1200;
      if (Math.max(oriented.width, oriented.height) > maxDim) {
        const s = maxDim / Math.max(oriented.width, oriented.height);
        const scaled = document.createElement('canvas');
        scaled.width = Math.max(1, Math.round(oriented.width * s));
        scaled.height = Math.max(1, Math.round(oriented.height * s));
        const ctx = scaled.getContext('2d');
        ctx?.drawImage(oriented, 0, 0, scaled.width, scaled.height);
        setOrientedPreviewUrl(scaled.toDataURL('image/jpeg', 0.88));
      } else {
        setOrientedPreviewUrl(oriented.toDataURL('image/jpeg', 0.88));
      }
    }
  }, [selectedItem?.sourceCanvas, selectedItem?.edits, activeTab]);

  const handleWheelZoom = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    if (activeTab === 'crop') return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.15 : -0.15;
    setZoom((prev) => {
      const next = Math.max(0.5, Math.min(4, Number((prev + delta).toFixed(2))));
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  }, [activeTab]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartRef.current = { dist: Math.hypot(dx, dy), zoom };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const scale = dist / Math.max(1, pinchStartRef.current.dist);
      const next = Math.max(0.5, Math.min(4, Number((pinchStartRef.current.zoom * scale).toFixed(2))));
      setZoom(next);
      if (next <= 1) setPan({ x: 0, y: 0 });
    }
  };

  const handleTouchEnd = () => {
    pinchStartRef.current = null;
  };

  if (!selectedItem) return null;

  const edits = selectedItem.edits;
  const hasAnyEdits = isEditStateModified(edits);
  const canCompare =
    supportsBeforeAfter &&
    Boolean(selectedItem.originalPreviewUrl) &&
    Boolean(selectedItem.resultPreviewUrl) &&
    activeTab !== 'crop';

  const displayDimensions = (() => {
    if (selectedItem.resultWidth && selectedItem.resultHeight) {
      return `${selectedItem.resultWidth} × ${selectedItem.resultHeight} px`;
    }
    if (selectedItem.originalWidth && selectedItem.originalHeight) {
      return `${selectedItem.originalWidth} × ${selectedItem.originalHeight} px`;
    }
    return 'Decoding dimensions...';
  })();

  const activeTextOverlay =
    edits.textOverlays.find((t) => t.id === activeTextId) ?? edits.textOverlays[0] ?? null;

  // --- Transform handlers ---
  const rotateBy = (deg: 90 | -90) => {
    const nextRot = (((edits.rotation + deg) % 360) + 360) % 360;
    onUpdateEdits(
      selectedItem.id,
      { ...cloneEditState(edits), rotation: nextRot as 0 | 90 | 180 | 270 },
      { commitHistory: true },
    );
  };

  const flip = (axis: 'h' | 'v') => {
    const next = cloneEditState(edits);
    if (axis === 'h') next.flipH = !next.flipH;
    else next.flipV = !next.flipV;
    onUpdateEdits(selectedItem.id, next, { commitHistory: true });
  };

  // --- Crop interaction ---
  const handleSelectAspect = (presetId: AspectPresetId) => {
    setAspectPreset(presetId);
    const preset = ASPECT_PRESETS.find((p) => p.id === presetId);
    if (!preset || !preset.ratio || !selectedItem.sourceCanvas) {
      return;
    }

    const baseW =
      edits.rotation === 90 || edits.rotation === 270
        ? selectedItem.sourceCanvas.height
        : selectedItem.sourceCanvas.width;
    const baseH =
      edits.rotation === 90 || edits.rotation === 270
        ? selectedItem.sourceCanvas.width
        : selectedItem.sourceCanvas.height;
    const imgAspect = baseW / baseH;
    const targetNormAspect = preset.ratio / imgAspect;

    let w = 0.84;
    let h = w / targetNormAspect;
    if (h > 0.84) {
      h = 0.84;
      w = h * targetNormAspect;
    }
    w = Math.min(1, Math.max(0.1, w));
    h = Math.min(1, Math.max(0.1, h));

    setCropDraft({
      x: (1 - w) / 2,
      y: (1 - h) / 2,
      w,
      h,
    });
  };

  const startCropDrag = (
    e: React.PointerEvent,
    handle: 'move' | 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w',
  ) => {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    cropDragRef.current = {
      handle,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: { ...cropDraft },
    };
  };

  const moveCropDrag = (e: React.PointerEvent) => {
    if (!cropDragRef.current || !imageBoxRef.current) return;
    const rect = imageBoxRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const dx = (e.clientX - cropDragRef.current.startX) / rect.width;
    const dy = (e.clientY - cropDragRef.current.startY) / rect.height;
    const s = cropDragRef.current.startCrop;
    const minSize = 0.08;
    const h = cropDragRef.current.handle;

    let nextX = s.x;
    let nextY = s.y;
    let nextW = s.w;
    let nextH = s.h;

    if (h === 'move') {
      nextX = Math.max(0, Math.min(1 - s.w, s.x + dx));
      nextY = Math.max(0, Math.min(1 - s.h, s.y + dy));
    } else {
      if (h.includes('w')) {
        const maxDx = s.w - minSize;
        const clampedDx = Math.max(-s.x, Math.min(maxDx, dx));
        nextX = s.x + clampedDx;
        nextW = s.w - clampedDx;
      }
      if (h.includes('e')) {
        nextW = Math.max(minSize, Math.min(1 - s.x, s.w + dx));
      }
      if (h.includes('n')) {
        const maxDy = s.h - minSize;
        const clampedDy = Math.max(-s.y, Math.min(maxDy, dy));
        nextY = s.y + clampedDy;
        nextH = s.h - clampedDy;
      }
      if (h.includes('s')) {
        nextH = Math.max(minSize, Math.min(1 - s.y, s.h + dy));
      }
    }

    setCropDraft({ x: nextX, y: nextY, w: nextW, h: nextH });
  };

  const endCropDrag = () => {
    cropDragRef.current = null;
  };

  const applyCrop = () => {
    const next = cloneEditState(edits);
    next.crop = { ...cropDraft };
    onUpdateEdits(selectedItem.id, next, { commitHistory: true });
    setActiveTab('transform');
  };

  const resetCrop = () => {
    setCropDraft({ ...DEFAULT_CROP });
    setAspectPreset('free');
    const next = cloneEditState(edits);
    next.crop = { ...DEFAULT_CROP };
    onUpdateEdits(selectedItem.id, next, { commitHistory: true });
  };

  // --- Text Overlay handlers ---
  const addTextOverlay = () => {
    const id = `txt-${crypto.randomUUID()}`;
    const next = cloneEditState(edits);
    const newOverlay: TextOverlay = {
      id,
      text: 'Your Text',
      x: 0.5,
      y: 0.5,
      fontSize: 48,
      color: '#FFFFFF',
      bold: true,
      backgroundPill: true,
    };
    next.textOverlays.push(newOverlay);
    setActiveTextId(id);
    onUpdateEdits(selectedItem.id, next, { commitHistory: true });
  };

  const updateActiveOverlay = (
    patch: Partial<TextOverlay>,
    commitHistory = false,
  ) => {
    if (!activeTextOverlay) return;
    const next = cloneEditState(edits);
    next.textOverlays = next.textOverlays.map((ov) =>
      ov.id === activeTextOverlay.id ? { ...ov, ...patch } : ov,
    );
    onUpdateEdits(selectedItem.id, next, { commitHistory });
  };

  const deleteActiveOverlay = () => {
    if (!activeTextOverlay) return;
    const next = cloneEditState(edits);
    next.textOverlays = next.textOverlays.filter((ov) => ov.id !== activeTextOverlay.id);
    setActiveTextId(next.textOverlays[0]?.id ?? null);
    onUpdateEdits(selectedItem.id, next, { commitHistory: true });
  };

  const startTextDrag = (e: React.PointerEvent, overlay: TextOverlay) => {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setActiveTextId(overlay.id);
    textDragRef.current = {
      overlayId: overlay.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: overlay.x,
      origY: overlay.y,
    };
  };

  const moveTextDrag = (e: React.PointerEvent) => {
    if (!textDragRef.current || !imageBoxRef.current) return;
    const rect = imageBoxRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const dx = (e.clientX - textDragRef.current.startX) / rect.width;
    const dy = (e.clientY - textDragRef.current.startY) / rect.height;
    const nextX = Math.max(0.05, Math.min(0.95, textDragRef.current.origX + dx));
    const nextY = Math.max(0.05, Math.min(0.95, textDragRef.current.origY + dy));

    const next = cloneEditState(edits);
    next.textOverlays = next.textOverlays.map((ov) =>
      ov.id === textDragRef.current?.overlayId ? { ...ov, x: nextX, y: nextY } : ov,
    );
    onUpdateEdits(selectedItem.id, next, { commitHistory: false });
  };

  const endTextDrag = () => {
    if (!textDragRef.current) return;
    textDragRef.current = null;
    onUpdateEdits(selectedItem.id, cloneEditState(edits), { commitHistory: true });
  };

  // Preview image URL selection
  const mainImageSrc =
    activeTab === 'crop'
      ? orientedPreviewUrl || editedPreviewDataUrl || selectedItem.originalPreviewUrl
      : editedPreviewDataUrl || selectedItem.resultPreviewUrl || selectedItem.originalPreviewUrl;

  const afterImageSrc =
    editedPreviewDataUrl || selectedItem.resultPreviewUrl || selectedItem.originalPreviewUrl;

  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      {/* Top Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <span className="font-display text-sm font-bold text-slate-900 dark:text-zinc-100">
            Preview & Editor
          </span>
          {hasAnyEdits && (
            <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
              · Edited
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Before / After Toggle */}
          {canCompare && (
            <button
              type="button"
              onClick={() => setCompareMode((v) => !v)}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                compareMode
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{compareMode ? 'Exit Compare' : 'Before / After'}</span>
            </button>
          )}

          {/* Zoom Controls */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => {
                setZoom((z) => {
                  const next = Math.max(0.5, Number((z - 0.25).toFixed(2)));
                  if (next <= 1) setPan({ x: 0, y: 0 });
                  return next;
                });
              }}
              className="flex h-9 w-9 items-center justify-center text-slate-600 hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white"
            >
              <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="w-12 text-center font-mono text-xs font-semibold text-slate-700 dark:text-zinc-200 tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(4, Number((z + 0.25).toFixed(2))))}
              className="flex h-9 w-9 items-center justify-center text-slate-600 hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white"
            >
              <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              className="border-l border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 dark:border-zinc-700 dark:text-zinc-300 dark:hover:text-white"
            >
              Fit
            </button>
          </div>

          {/* Undo / Redo / Reset */}
          <button
            type="button"
            aria-label="Undo edit"
            disabled={selectedItem.historyPast.length === 0}
            onClick={() => onUndo(selectedItem.id)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-35 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <Undo2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Redo edit"
            disabled={selectedItem.historyFuture.length === 0}
            onClick={() => onRedo(selectedItem.id)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-35 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <Redo2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={!hasAnyEdits}
            onClick={() => {
              setCropDraft({ ...DEFAULT_CROP });
              onResetAll(selectedItem.id);
            }}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-35 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Main Large Preview Stage */}
      <div
        ref={stageRef}
        onWheel={handleWheelZoom}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onPointerDown={(e) => {
          if (zoom <= 1 || activeTab === 'crop' || compareMode) return;
          isPanningRef.current = true;
          panStartRef.current = {
            x: e.clientX,
            y: e.clientY,
            panX: pan.x,
            panY: pan.y,
          };
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (isDraggingSplitRef.current && stageRef.current) {
            const rect = stageRef.current.getBoundingClientRect();
            const pct = ((e.clientX - rect.left) / rect.width) * 100;
            setSplitPercent(Math.max(2, Math.min(98, pct)));
            return;
          }
          if (!isPanningRef.current) return;
          setPan({
            x: panStartRef.current.panX + (e.clientX - panStartRef.current.x),
            y: panStartRef.current.panY + (e.clientY - panStartRef.current.y),
          });
        }}
        onPointerUp={() => {
          isPanningRef.current = false;
          isDraggingSplitRef.current = false;
        }}
        className={`relative flex min-h-[300px] max-h-[480px] w-full select-none items-center justify-center overflow-hidden bg-slate-100/90 p-4 sm:min-h-[380px] dark:bg-zinc-950 ${
          zoom > 1 && !compareMode && activeTab !== 'crop' ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(148,163,184,0.22) 1px, transparent 0)',
          backgroundSize: '18px 18px',
        }}
      >
        {!mainImageSrc ? (
          <div className="flex flex-col items-center gap-2 text-sm text-slate-500 dark:text-zinc-400">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
            <span>Decoding preview locally...</span>
          </div>
        ) : compareMode && canCompare && selectedItem.originalPreviewUrl && afterImageSrc ? (
          /* Before / After Comparison Slider Stage */
          <div className="relative flex h-[320px] w-full max-w-3xl items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white sm:h-[400px] dark:border-zinc-800 dark:bg-zinc-900">
            {/* After (Result) Full Layer */}
            <img
              src={afterImageSrc}
              alt={`Result preview of ${selectedItem.outputName}`}
              className="h-full w-full object-contain pointer-events-none"
            />

            {/* Before (Original) Clipped Layer */}
            <div
              className="absolute inset-0 overflow-hidden pointer-events-none"
              style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
            >
              <img
                src={selectedItem.originalPreviewUrl}
                alt={`Original preview of ${selectedItem.file.name}`}
                className="h-full w-full object-contain"
              />
            </div>

            {/* Draggable Split Handle */}
            <div
              role="slider"
              aria-label="Before and after comparison slider"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(splitPercent)}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') setSplitPercent((p) => Math.max(2, p - 4));
                if (e.key === 'ArrowRight') setSplitPercent((p) => Math.min(98, p + 4));
              }}
              onPointerDown={(e) => {
                e.stopPropagation();
                isDraggingSplitRef.current = true;
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (!isDraggingSplitRef.current || !e.currentTarget.parentElement) return;
                const rect = e.currentTarget.parentElement.getBoundingClientRect();
                const pct = ((e.clientX - rect.left) / rect.width) * 100;
                setSplitPercent(Math.max(2, Math.min(98, pct)));
              }}
              onPointerUp={() => {
                isDraggingSplitRef.current = false;
              }}
              className="absolute inset-y-0 z-20 flex w-8 -translate-x-1/2 cursor-ew-resize items-center justify-center touch-none focus-visible:outline-none"
              style={{ left: `${splitPercent}%` }}
            >
              <div className="h-full w-0.5 bg-indigo-600 shadow-[0_0_8px_rgba(79,70,229,0.75)]" />
              <div className="absolute flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-indigo-600 text-white shadow-lg">
                <Columns2 className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>

            {/* Before / After Labels */}
            <div className="pointer-events-none absolute left-3 top-3 rounded-lg bg-slate-900/80 px-2.5 py-1 font-mono text-xs font-medium text-white backdrop-blur-sm tabular-nums">
              Before · {formatBytes(selectedItem.file.size)}
            </div>
            <div className="pointer-events-none absolute right-3 top-3 rounded-lg bg-indigo-600/90 px-2.5 py-1 font-mono text-xs font-medium text-white backdrop-blur-sm tabular-nums">
              After · {formatBytes(selectedItem.resultBlob?.size ?? selectedItem.file.size)}
            </div>
          </div>
        ) : (
          /* Standard / Interactive Crop / Draggable Text Stage */
          <motion.div
            key={selectedItem.id}
            initial={{ opacity: 0.4, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.22 }}
            className="relative flex max-h-[440px] max-w-full items-center justify-center"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transition: isPanningRef.current ? 'none' : 'transform 140ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <div ref={imageBoxRef} className="relative inline-block">
              <img
                src={mainImageSrc}
                alt={`Preview of ${selectedItem.file.name}`}
                className="max-h-[420px] max-w-full rounded-lg object-contain shadow-md pointer-events-none"
              />

              {/* Interactive Crop Box with 8 Draggable Handles */}
              {activeTab === 'crop' && (
                <div className="absolute inset-0">
                  {/* Dimmed exterior mask */}
                  <div
                    className="pointer-events-none absolute inset-0 bg-slate-950/55"
                    style={{
                      clipPath: `polygon(
                        0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%,
                        ${cropDraft.x * 100}% ${cropDraft.y * 100}%,
                        ${cropDraft.x * 100}% ${(cropDraft.y + cropDraft.h) * 100}%,
                        ${(cropDraft.x + cropDraft.w) * 100}% ${(cropDraft.y + cropDraft.h) * 100}%,
                        ${(cropDraft.x + cropDraft.w) * 100}% ${cropDraft.y * 100}%,
                        ${cropDraft.x * 100}% ${cropDraft.y * 100}%
                      )`,
                    }}
                  />

                  {/* Draggable Crop Area */}
                  <div
                    onPointerDown={(e) => startCropDrag(e, 'move')}
                    onPointerMove={moveCropDrag}
                    onPointerUp={endCropDrag}
                    className="absolute cursor-move border-2 border-white shadow-[0_0_0_1px_rgba(79,70,229,0.8)] touch-none"
                    style={{
                      left: `${cropDraft.x * 100}%`,
                      top: `${cropDraft.y * 100}%`,
                      width: `${cropDraft.w * 100}%`,
                      height: `${cropDraft.h * 100}%`,
                    }}
                  >
                    {/* Rule-of-thirds gridlines */}
                    <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                      <div className="border-r border-b border-white/25" />
                      <div className="border-r border-b border-white/25" />
                      <div className="border-b border-white/25" />
                      <div className="border-r border-b border-white/25" />
                      <div className="border-r border-b border-white/25" />
                      <div className="border-b border-white/25" />
                      <div className="border-r border-white/25" />
                      <div className="border-r border-white/25" />
                      <div />
                    </div>

                    {/* 8 Resize Handles */}
                    {(
                      [
                        { id: 'nw', pos: '-left-1.5 -top-1.5 cursor-nwse-resize' },
                        { id: 'n', pos: 'left-1/2 -top-1.5 -translate-x-1/2 cursor-ns-resize' },
                        { id: 'ne', pos: '-right-1.5 -top-1.5 cursor-nesw-resize' },
                        { id: 'e', pos: '-right-1.5 top-1/2 -translate-y-1/2 cursor-ew-resize' },
                        { id: 'se', pos: '-right-1.5 -bottom-1.5 cursor-nwse-resize' },
                        { id: 's', pos: 'left-1/2 -bottom-1.5 -translate-x-1/2 cursor-ns-resize' },
                        { id: 'sw', pos: '-left-1.5 -bottom-1.5 cursor-nesw-resize' },
                        { id: 'w', pos: '-left-1.5 top-1/2 -translate-y-1/2 cursor-ew-resize' },
                      ] as const
                    ).map((h) => (
                      <div
                        key={h.id}
                        onPointerDown={(e) => startCropDrag(e, h.id)}
                        onPointerMove={moveCropDrag}
                        onPointerUp={endCropDrag}
                        className={`absolute h-3.5 w-3.5 rounded-full border-2 border-indigo-600 bg-white shadow ${h.pos}`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Draggable Text Handles when Text Tab is active */}
              {activeTab === 'text' &&
                edits.textOverlays.map((ov) => (
                  <button
                    key={ov.id}
                    type="button"
                    aria-label={`Drag text overlay: ${ov.text}`}
                    onPointerDown={(e) => startTextDrag(e, ov)}
                    onPointerMove={moveTextDrag}
                    onPointerUp={endTextDrag}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-move rounded-lg border-2 px-3 py-1 text-xs font-semibold shadow-md touch-none ${
                      activeTextId === ov.id
                        ? 'border-indigo-500 bg-indigo-600/85 text-white'
                        : 'border-white/80 bg-slate-900/70 text-white'
                    }`}
                    style={{
                      left: `${ov.x * 100}%`,
                      top: `${ov.y * 100}%`,
                    }}
                  >
                    Drag: {ov.text || 'Text'}
                  </button>
                ))}
            </div>
          </motion.div>
        )}
      </div>

      {/* File Metadata Strip Under Preview */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-2.5 text-xs text-slate-600 sm:px-5 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400 tabular-nums">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
          <span className="max-w-[240px] truncate font-semibold text-slate-900 dark:text-zinc-100">
            {selectedItem.file.name}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">
            {selectedItem.sourceFormat}
            {selectedItem.targetFormat ? ` → ${selectedItem.targetFormat}` : ''}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">{displayDimensions}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">
            {formatBytes(selectedItem.file.size)}
            {selectedItem.resultBlob
              ? ` → ${formatBytes(selectedItem.resultBlob.size)}`
              : ''}
          </span>
        </div>

        <span className="text-[11px] text-slate-500 dark:text-zinc-400">
          Scroll/pinch to zoom · Drag when zoomed to pan
        </span>
      </div>

      {/* Multi-file Thumbnail Gallery Strip */}
      {items.length > 1 && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 sm:px-5 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
            {items.map((item, idx) => {
              const isSelected = item.id === selectedItem.id;
              const thumbSrc = item.resultPreviewUrl || item.originalPreviewUrl;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectId(item.id)}
                  className={`group relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 transition-all ${
                    isSelected
                      ? 'border-indigo-600 ring-2 ring-indigo-600/20'
                      : 'border-slate-200 hover:border-indigo-300 dark:border-zinc-700 dark:hover:border-indigo-500'
                  }`}
                >
                  {thumbSrc ? (
                    <img
                      src={thumbSrc}
                      alt={`Thumbnail ${idx + 1}: ${item.file.name}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="font-mono text-[10px] text-slate-400">#{idx + 1}</span>
                  )}
                  <span className="absolute bottom-0.5 right-0.5 rounded bg-slate-900/75 px-1 font-mono text-[10px] text-white tabular-nums">
                    {idx + 1}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Built-in Editor Controls Tabs */}
      <div className="border-t border-slate-200 bg-white p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div
          role="tablist"
          aria-label="Image editor tools"
          className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 pb-3 dark:border-zinc-800"
        >
          {(
            [
              { id: 'transform', label: 'Transform & Duplicate', icon: RotateCw },
              { id: 'crop', label: 'Crop', icon: Crop },
              { id: 'adjust', label: 'Adjust', icon: SlidersHorizontal },
              { id: 'filters', label: 'Filters', icon: Sparkles },
              { id: 'text', label: 'Text', icon: Type },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Panels */}
        <div className="pt-4">
          {activeTab === 'transform' && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => rotateBy(-90)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rotate Left 90°</span>
              </button>
              <button
                type="button"
                onClick={() => rotateBy(90)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rotate Right 90°</span>
              </button>
              <button
                type="button"
                onClick={() => flip('h')}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  edits.flipH
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
                }`}
              >
                <FlipHorizontal2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Flip Horizontal</span>
              </button>
              <button
                type="button"
                onClick={() => flip('v')}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  edits.flipV
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
                }`}
              >
                <FlipVertical2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Flip Vertical</span>
              </button>
              <button
                type="button"
                onClick={() => onDuplicate(selectedItem.id)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300 dark:hover:bg-indigo-950"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Duplicate Image</span>
              </button>
              {onRemove && (
                <button
                  type="button"
                  onClick={() => onRemove(selectedItem.id)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          )}

          {activeTab === 'crop' && (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                  Aspect Ratio:
                </span>
                {ASPECT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectAspect(preset.id)}
                    className={`min-h-[36px] rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition-colors ${
                      aspectPreset === preset.id
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetCrop}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset Crop</span>
                </button>
                <button
                  type="button"
                  onClick={applyCrop}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Apply Crop</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'adjust' && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div>
                <div className="flex justify-between text-xs">
                  <label htmlFor="adj-brightness" className="font-semibold text-slate-700 dark:text-zinc-300">
                    Brightness
                  </label>
                  <span className="font-mono text-indigo-600 dark:text-indigo-400 tabular-nums">
                    {edits.brightness}%
                  </span>
                </div>
                <input
                  id="adj-brightness"
                  type="range"
                  min={50}
                  max={150}
                  value={edits.brightness}
                  onChange={(e) =>
                    onUpdateEdits(
                      selectedItem.id,
                      { ...cloneEditState(edits), brightness: Number(e.target.value) },
                      { commitHistory: false },
                    )
                  }
                  onPointerUp={() =>
                    onUpdateEdits(selectedItem.id, cloneEditState(edits), { commitHistory: true })
                  }
                  className="mt-2 h-2 w-full cursor-pointer accent-indigo-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <label htmlFor="adj-contrast" className="font-semibold text-slate-700 dark:text-zinc-300">
                    Contrast
                  </label>
                  <span className="font-mono text-indigo-600 dark:text-indigo-400 tabular-nums">
                    {edits.contrast}%
                  </span>
                </div>
                <input
                  id="adj-contrast"
                  type="range"
                  min={50}
                  max={150}
                  value={edits.contrast}
                  onChange={(e) =>
                    onUpdateEdits(
                      selectedItem.id,
                      { ...cloneEditState(edits), contrast: Number(e.target.value) },
                      { commitHistory: false },
                    )
                  }
                  onPointerUp={() =>
                    onUpdateEdits(selectedItem.id, cloneEditState(edits), { commitHistory: true })
                  }
                  className="mt-2 h-2 w-full cursor-pointer accent-indigo-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <label htmlFor="adj-saturation" className="font-semibold text-slate-700 dark:text-zinc-300">
                    Saturation
                  </label>
                  <span className="font-mono text-indigo-600 dark:text-indigo-400 tabular-nums">
                    {edits.saturation}%
                  </span>
                </div>
                <input
                  id="adj-saturation"
                  type="range"
                  min={0}
                  max={200}
                  value={edits.saturation}
                  onChange={(e) =>
                    onUpdateEdits(
                      selectedItem.id,
                      { ...cloneEditState(edits), saturation: Number(e.target.value) },
                      { commitHistory: false },
                    )
                  }
                  onPointerUp={() =>
                    onUpdateEdits(selectedItem.id, cloneEditState(edits), { commitHistory: true })
                  }
                  className="mt-2 h-2 w-full cursor-pointer accent-indigo-600"
                />
              </div>

              <div className="sm:col-span-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const next = cloneEditState(edits);
                    const def = createDefaultEditState();
                    next.brightness = def.brightness;
                    next.contrast = def.contrast;
                    next.saturation = def.saturation;
                    onUpdateEdits(selectedItem.id, next, { commitHistory: true });
                  }}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  Reset Adjustments
                </button>
              </div>
            </div>
          )}

          {activeTab === 'filters' && (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
              {FILTER_PRESETS.map((preset) => {
                const active = edits.filterPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      const next = cloneEditState(edits);
                      next.filterPreset = preset.id;
                      onUpdateEdits(selectedItem.id, next, { commitHistory: true });
                    }}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border p-2 transition-all ${
                      active
                        ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/20 dark:bg-indigo-950/40'
                        : 'border-slate-200 bg-slate-50 hover:border-indigo-300 dark:border-zinc-800 dark:bg-zinc-950'
                    }`}
                  >
                    <div className="h-12 w-full overflow-hidden rounded-lg bg-slate-200 dark:bg-zinc-800">
                      {selectedItem.originalPreviewUrl && (
                        <img
                          src={selectedItem.originalPreviewUrl}
                          alt={`${preset.label} preset`}
                          className="h-full w-full object-cover"
                          style={{ filter: preset.cssFilter }}
                        />
                      )}
                    </div>
                    <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === 'text' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={addTextOverlay}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Type className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Text Overlay</span>
                </button>
                {edits.textOverlays.length > 0 && (
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Drag the badge directly on the preview image above to reposition text.
                  </p>
                )}
              </div>

              {activeTextOverlay && (
                <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-zinc-800 dark:bg-zinc-950">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="text-overlay-input"
                      className="block text-xs font-semibold text-slate-700 dark:text-zinc-300"
                    >
                      Text Content
                    </label>
                    <input
                      id="text-overlay-input"
                      type="text"
                      value={activeTextOverlay.text}
                      onChange={(e) => updateActiveOverlay({ text: e.target.value }, false)}
                      onBlur={() => updateActiveOverlay({}, true)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs">
                      <label htmlFor="text-font-size" className="font-semibold text-slate-700 dark:text-zinc-300">
                        Size
                      </label>
                      <span className="font-mono text-indigo-600 dark:text-indigo-400 tabular-nums">
                        {activeTextOverlay.fontSize}px
                      </span>
                    </div>
                    <input
                      id="text-font-size"
                      type="range"
                      min={18}
                      max={120}
                      value={activeTextOverlay.fontSize}
                      onChange={(e) =>
                        updateActiveOverlay({ fontSize: Number(e.target.value) }, false)
                      }
                      onPointerUp={() => updateActiveOverlay({}, true)}
                      className="mt-2.5 h-2 w-full cursor-pointer accent-indigo-600"
                    />
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                      Color
                    </span>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      {TEXT_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          aria-label={`Color ${hex}`}
                          onClick={() => updateActiveOverlay({ color: hex }, true)}
                          className={`h-7 w-7 rounded-full border-2 ${
                            activeTextOverlay.color.toUpperCase() === hex
                              ? 'border-indigo-600 scale-110'
                              : 'border-slate-300 dark:border-zinc-700'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                      <input
                        type="color"
                        aria-label="Custom text color"
                        value={activeTextOverlay.color}
                        onChange={(e) => updateActiveOverlay({ color: e.target.value }, true)}
                        className="h-7 w-8 cursor-pointer rounded border border-slate-300 bg-transparent p-0"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3 dark:border-zinc-800">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateActiveOverlay({ bold: !activeTextOverlay.bold }, true)
                        }
                        className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                          activeTextOverlay.bold
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                        }`}
                      >
                        Bold
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateActiveOverlay(
                            { backgroundPill: !activeTextOverlay.backgroundPill },
                            true,
                          )
                        }
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          activeTextOverlay.backgroundPill
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                        }`}
                      >
                        Background Pill
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={deleteActiveOverlay}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete Text</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
