export type FilterPresetId = 'original' | 'vivid' | 'mono' | 'warm' | 'cool' | 'vintage';

export type AspectPresetId = 'free' | '1:1' | '4:5' | '16:9' | '9:16' | '3:2';

export interface CropRect {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  w: number; // normalized 0..1
  h: number; // normalized 0..1
}

export interface TextOverlay {
  id: string;
  text: string;
  x: number; // normalized 0..1 center X on cropped canvas
  y: number; // normalized 0..1 center Y on cropped canvas
  fontSize: number; // base px (scaled relative to 900px reference dimension)
  color: string;
  bold: boolean;
  backgroundPill: boolean;
}

export interface ImageEditState {
  rotation: 0 | 90 | 180 | 270;
  flipH: boolean;
  flipV: boolean;
  crop: CropRect;
  brightness: number; // 50..150, default 100
  contrast: number; // 50..150, default 100
  saturation: number; // 0..200, default 100
  filterPreset: FilterPresetId;
  textOverlays: TextOverlay[];
}

export const DEFAULT_CROP: CropRect = { x: 0, y: 0, w: 1, h: 1 };

export function createDefaultEditState(): ImageEditState {
  return {
    rotation: 0,
    flipH: false,
    flipV: false,
    crop: { ...DEFAULT_CROP },
    brightness: 100,
    contrast: 100,
    saturation: 100,
    filterPreset: 'original',
    textOverlays: [],
  };
}

export function cloneEditState(state: ImageEditState): ImageEditState {
  return {
    ...state,
    crop: { ...state.crop },
    textOverlays: state.textOverlays.map((t) => ({ ...t })),
  };
}

export function isEditStateModified(state: ImageEditState): boolean {
  return (
    state.rotation !== 0 ||
    state.flipH ||
    state.flipV ||
    state.crop.x > 0.001 ||
    state.crop.y > 0.001 ||
    state.crop.w < 0.999 ||
    state.crop.h < 0.999 ||
    state.brightness !== 100 ||
    state.contrast !== 100 ||
    state.saturation !== 100 ||
    state.filterPreset !== 'original' ||
    state.textOverlays.length > 0
  );
}

export const FILTER_PRESETS: Array<{
  id: FilterPresetId;
  label: string;
  cssFilter: string;
}> = [
  { id: 'original', label: 'Original', cssFilter: 'none' },
  { id: 'vivid', label: 'Vivid', cssFilter: 'contrast(1.12) saturate(1.38) brightness(1.03)' },
  { id: 'mono', label: 'Mono', cssFilter: 'grayscale(1) contrast(1.12)' },
  { id: 'warm', label: 'Warm', cssFilter: 'sepia(0.28) saturate(1.22) brightness(1.03)' },
  { id: 'cool', label: 'Cool', cssFilter: 'hue-rotate(188deg) saturate(0.88) contrast(1.04)' },
  { id: 'vintage', label: 'Vintage', cssFilter: 'sepia(0.42) contrast(0.92) brightness(0.97) saturate(0.86)' },
];

export const ASPECT_PRESETS: Array<{ id: AspectPresetId; label: string; ratio: number | null }> = [
  { id: 'free', label: 'Free', ratio: null },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:5', label: '4:5', ratio: 4 / 5 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: '9:16', label: '9:16', ratio: 9 / 16 },
  { id: '3:2', label: '3:2', ratio: 3 / 2 },
];

export function buildCanvasFilterString(edits: ImageEditState): string {
  const parts: string[] = [];

  if (edits.brightness !== 100) {
    parts.push(`brightness(${(edits.brightness / 100).toFixed(2)})`);
  }
  if (edits.contrast !== 100) {
    parts.push(`contrast(${(edits.contrast / 100).toFixed(2)})`);
  }
  if (edits.saturation !== 100) {
    parts.push(`saturate(${(edits.saturation / 100).toFixed(2)})`);
  }

  if (edits.filterPreset === 'vivid') {
    parts.push('contrast(1.12)', 'saturate(1.35)', 'brightness(1.03)');
  } else if (edits.filterPreset === 'mono') {
    parts.push('grayscale(1)', 'contrast(1.12)');
  } else if (edits.filterPreset === 'warm') {
    parts.push('sepia(0.26)', 'saturate(1.2)', 'brightness(1.03)');
  } else if (edits.filterPreset === 'cool') {
    parts.push('saturate(0.9)', 'contrast(1.05)', 'brightness(1.01)');
  } else if (edits.filterPreset === 'vintage') {
    parts.push('sepia(0.42)', 'contrast(0.92)', 'brightness(0.97)', 'saturate(0.85)');
  }

  return parts.length > 0 ? parts.join(' ') : 'none';
}

export function getOrientedDimensions(
  srcWidth: number,
  srcHeight: number,
  rotation: 0 | 90 | 180 | 270,
): { width: number; height: number } {
  if (rotation === 90 || rotation === 270) {
    return { width: srcHeight, height: srcWidth };
  }
  return { width: srcWidth, height: srcHeight };
}

export function renderOrientedCanvas(
  sourceCanvas: HTMLCanvasElement,
  rotation: 0 | 90 | 180 | 270,
  flipH: boolean,
  flipV: boolean,
): HTMLCanvasElement {
  const { width, height } = getOrientedDimensions(sourceCanvas.width, sourceCanvas.height, rotation);
  const oriented = document.createElement('canvas');
  oriented.width = width;
  oriented.height = height;
  const ctx = oriented.getContext('2d');
  if (!ctx) return sourceCanvas;

  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
  ctx.drawImage(sourceCanvas, -sourceCanvas.width / 2, -sourceCanvas.height / 2);
  ctx.restore();

  return oriented;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function renderEditedCanvas(
  sourceCanvas: HTMLCanvasElement,
  edits: ImageEditState,
  options?: { maxDimension?: number },
): HTMLCanvasElement {
  // Optionally downscale source first for fast interactive preview rendering
  let workingSource = sourceCanvas;
  if (options?.maxDimension && Math.max(sourceCanvas.width, sourceCanvas.height) > options.maxDimension) {
    const scale = options.maxDimension / Math.max(sourceCanvas.width, sourceCanvas.height);
    const small = document.createElement('canvas');
    small.width = Math.max(1, Math.round(sourceCanvas.width * scale));
    small.height = Math.max(1, Math.round(sourceCanvas.height * scale));
    const sCtx = small.getContext('2d');
    if (sCtx) {
      sCtx.imageSmoothingEnabled = true;
      sCtx.imageSmoothingQuality = 'high';
      sCtx.drawImage(sourceCanvas, 0, 0, small.width, small.height);
      workingSource = small;
    }
  }

  const oriented = renderOrientedCanvas(
    workingSource,
    edits.rotation,
    edits.flipH,
    edits.flipV,
  );

  const sx = Math.max(0, Math.min(oriented.width - 1, Math.round(edits.crop.x * oriented.width)));
  const sy = Math.max(0, Math.min(oriented.height - 1, Math.round(edits.crop.y * oriented.height)));
  const sw = Math.max(1, Math.min(oriented.width - sx, Math.round(edits.crop.w * oriented.width)));
  const sh = Math.max(1, Math.min(oriented.height - sy, Math.round(edits.crop.h * oriented.height)));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = sw;
  outCanvas.height = sh;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) return oriented;

  ctx.save();
  const filterStr = buildCanvasFilterString(edits);
  if ('filter' in ctx) {
    ctx.filter = filterStr;
  }
  ctx.drawImage(oriented, sx, sy, sw, sh, 0, 0, sw, sh);
  ctx.restore();

  // Subtle cool blue atmospheric glaze when 'cool' preset is active
  if (edits.filterPreset === 'cool') {
    ctx.save();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.fillRect(0, 0, sw, sh);
    ctx.restore();
  }

  // Render full-resolution text overlays scaled proportionally to the cropped canvas size
  if (edits.textOverlays.length > 0) {
    const scaleFactor = Math.max(sw, sh) / 900;
    for (const overlay of edits.textOverlays) {
      if (!overlay.text.trim()) continue;
      const pxSize = Math.max(12, Math.round(overlay.fontSize * scaleFactor));
      const fontWeight = overlay.bold ? '700' : '500';
      ctx.save();
      ctx.font = `${fontWeight} ${pxSize}px "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const cx = overlay.x * sw;
      const cy = overlay.y * sh;
      const lines = overlay.text.split('\n');
      const lineHeight = pxSize * 1.24;
      const totalH = lines.length * lineHeight;

      if (overlay.backgroundPill) {
        const maxLineW = Math.max(...lines.map((l) => ctx.measureText(l).width));
        const padX = pxSize * 0.55;
        const padY = pxSize * 0.32;
        const boxW = maxLineW + padX * 2;
        const boxH = totalH + padY * 2;
        // Pick dark pill for light text, light pill for dark text
        const isDarkText =
          overlay.color.toLowerCase() === '#000000' ||
          overlay.color.toLowerCase() === '#0f172a' ||
          overlay.color.toLowerCase() === '#111827';
        ctx.fillStyle = isDarkText ? 'rgba(255, 255, 255, 0.86)' : 'rgba(15, 23, 42, 0.78)';
        drawRoundedRectPath(ctx, cx - boxW / 2, cy - boxH / 2, boxW, boxH, pxSize * 0.45);
        ctx.fill();
      } else {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx.shadowBlur = Math.max(2, pxSize * 0.14);
        ctx.shadowOffsetY = Math.max(1, pxSize * 0.05);
      }

      ctx.fillStyle = overlay.color;
      lines.forEach((line, idx) => {
        const lineY = cy - totalH / 2 + lineHeight * (idx + 0.5);
        ctx.fillText(line, cx, lineY);
      });
      ctx.restore();
    }
  }

  return outCanvas;
}
