import heic2any from 'heic2any';
import JSZip from 'jszip';
import { jsPDF } from 'jspdf';
import exifr from 'exifr';

export interface DecodedImage {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  previewUrl: string;
}

export interface ExifEntry {
  category: 'Location' | 'Camera' | 'Capture' | 'File';
  label: string;
  value: string;
  sensitive?: boolean;
}

export interface ExifInspectionResult {
  hasMetadata: boolean;
  hasGps: boolean;
  entries: ExifEntry[];
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function replaceExtension(filename: string, newExt: string): string {
  const cleanExt = newExt.startsWith('.') ? newExt.slice(1) : newExt;
  const dotIndex = filename.lastIndexOf('.');
  const base = dotIndex > 0 ? filename.slice(0, dotIndex) : filename;
  return `${base}.${cleanExt}`;
}

export function getFileExtension(filename: string): string {
  const dotIndex = filename.lastIndexOf('.');
  return dotIndex >= 0 ? filename.slice(dotIndex + 1).toLowerCase() : '';
}

export function isHeicFile(file: File): boolean {
  const ext = getFileExtension(file.name);
  const type = file.type.toLowerCase();
  return (
    ext === 'heic' ||
    ext === 'heif' ||
    type === 'image/heic' ||
    type === 'image/heif' ||
    type === 'image/heic-sequence' ||
    type === 'image/heif-sequence'
  );
}

export function isAvifFile(file: File): boolean {
  const ext = getFileExtension(file.name);
  return ext === 'avif' || file.type.toLowerCase() === 'image/avif';
}

export function isWebpFile(file: File): boolean {
  const ext = getFileExtension(file.name);
  return ext === 'webp' || file.type.toLowerCase() === 'image/webp';
}

export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function downloadFilesAsZip(
  items: Array<{ filename: string; blob: Blob }>,
  zipFilename: string,
) {
  const zip = new JSZip();
  const usedNames = new Map<string, number>();

  for (const item of items) {
    let targetName = item.filename;
    const count = usedNames.get(targetName) ?? 0;
    if (count > 0) {
      const dot = targetName.lastIndexOf('.');
      targetName =
        dot > 0
          ? `${targetName.slice(0, dot)}_${count + 1}${targetName.slice(dot)}`
          : `${targetName}_${count + 1}`;
    }
    usedNames.set(item.filename, count + 1);
    zip.file(targetName, item.blob);
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(zipBlob, zipFilename);
}

async function decodeBlobToImageElement(blob: Blob, originalName: string): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Image decode failed'));
      image.src = url;
    });
    return img;
  } catch {
    const ext = getFileExtension(originalName).toUpperCase() || 'image';
    if (ext === 'AVIF') {
      throw new Error(
        'Your current browser could not decode this AVIF image. Please use the latest Chrome, Edge, Firefox, or Safari 16.4+.',
      );
    }
    throw new Error(
      `Could not decode "${originalName}". The file may be corrupted or in an unsupported ${ext} variant.`,
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function decodeFileToCanvas(file: File): Promise<{
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}> {
  let sourceBlob: Blob = file;

  if (isHeicFile(file)) {
    try {
      const converted = await heic2any({
        blob: file,
        toType: 'image/png',
      });
      sourceBlob = Array.isArray(converted) ? converted[0] : converted;
    } catch {
      throw new Error(
        `Unable to decode HEIC file "${file.name}". It may use an unsupported HEIF variant or be corrupted.`,
      );
    }
  }

  const img = await decodeBlobToImageElement(sourceBlob, file.name);
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;

  if (!width || !height) {
    throw new Error(`Image "${file.name}" reported zero dimensions.`);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas context is unavailable.');
  }
  ctx.drawImage(img, 0, 0, width, height);

  return { canvas, width, height };
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp',
  quality = 0.9,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    // If converting to JPEG, composite onto solid white so transparent areas do not turn black
    let targetCanvas = canvas;
    if (mimeType === 'image/jpeg') {
      const flat = document.createElement('canvas');
      flat.width = canvas.width;
      flat.height = canvas.height;
      const flatCtx = flat.getContext('2d');
      if (!flatCtx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      flatCtx.fillStyle = '#FFFFFF';
      flatCtx.fillRect(0, 0, flat.width, flat.height);
      flatCtx.drawImage(canvas, 0, 0);
      targetCanvas = flat;
    }

    targetCanvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`Browser failed to encode ${mimeType}.`));
          return;
        }
        resolve(blob);
      },
      mimeType,
      mimeType === 'image/png' ? undefined : quality,
    );
  });
}

export async function convertImageFile(
  file: File,
  targetMime: 'image/jpeg' | 'image/png' | 'image/webp',
  quality = 0.9,
): Promise<{
  blob: Blob;
  width: number;
  height: number;
  previewUrl: string;
}> {
  // Fast direct path for HEIC -> JPG / PNG using heic2any when applicable
  if (isHeicFile(file) && (targetMime === 'image/jpeg' || targetMime === 'image/png')) {
    try {
      const result = await heic2any({
        blob: file,
        toType: targetMime,
        quality: targetMime === 'image/jpeg' ? quality : undefined,
      });
      const outBlob = Array.isArray(result) ? result[0] : result;
      const img = await decodeBlobToImageElement(outBlob, file.name);
      return {
        blob: outBlob,
        width: img.naturalWidth,
        height: img.naturalHeight,
        previewUrl: URL.createObjectURL(outBlob),
      };
    } catch {
      throw new Error(
        `Unable to convert HEIC photo "${file.name}". The file may be corrupted or use an unsupported codec profile.`,
      );
    }
  }

  const { canvas, width, height } = await decodeFileToCanvas(file);
  const blob = await canvasToBlob(canvas, targetMime, quality);
  return {
    blob,
    width,
    height,
    previewUrl: URL.createObjectURL(blob),
  };
}

export async function compressToTargetKb(
  file: File,
  targetKb: number,
  outputMime: 'image/jpeg' | 'image/webp' = 'image/jpeg',
): Promise<{
  blob: Blob;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  qualityUsed: number;
  scaledDown: boolean;
  previewUrl: string;
}> {
  const targetBytes = Math.max(2048, Math.round(targetKb * 1024));
  const { canvas: baseCanvas, width: originalWidth, height: originalHeight } =
    await decodeFileToCanvas(file);

  const searchQualityOnCanvas = async (
    workCanvas: HTMLCanvasElement,
    minQ: number,
    maxQ: number,
  ): Promise<{ blob: Blob; quality: number } | null> => {
    // Check maxQ first
    const maxBlob = await canvasToBlob(workCanvas, outputMime, maxQ);
    if (maxBlob.size <= targetBytes) {
      return { blob: maxBlob, quality: maxQ };
    }

    // Check minQ to see if target is achievable at this resolution
    const minBlob = await canvasToBlob(workCanvas, outputMime, minQ);
    if (minBlob.size > targetBytes) {
      return null;
    }

    let low = minQ;
    let high = maxQ;
    let bestBlob = minBlob;
    let bestQ = minQ;

    for (let i = 0; i < 8; i++) {
      const mid = (low + high) / 2;
      const candidate = await canvasToBlob(workCanvas, outputMime, mid);
      if (candidate.size <= targetBytes) {
        bestBlob = candidate;
        bestQ = mid;
        low = mid;
      } else {
        high = mid;
      }
    }

    return { blob: bestBlob, quality: bestQ };
  };

  // Try full dimensions first
  const fullResAttempt = await searchQualityOnCanvas(baseCanvas, 0.08, 0.94);
  if (fullResAttempt) {
    return {
      blob: fullResAttempt.blob,
      width: originalWidth,
      height: originalHeight,
      originalWidth,
      originalHeight,
      qualityUsed: Math.round(fullResAttempt.quality * 100),
      scaledDown: false,
      previewUrl: URL.createObjectURL(fullResAttempt.blob),
    };
  }

  // Progressively scale down dimensions until target KB is reached cleanly
  let scale = 0.84;
  let lastBlob = await canvasToBlob(baseCanvas, outputMime, 0.12);
  let lastWidth = originalWidth;
  let lastHeight = originalHeight;
  let lastQuality = 12;

  for (let step = 0; step < 8; step++) {
    const nextW = Math.max(64, Math.round(originalWidth * scale));
    const nextH = Math.max(64, Math.round(originalHeight * scale));
    const scaledCanvas = document.createElement('canvas');
    scaledCanvas.width = nextW;
    scaledCanvas.height = nextH;
    const ctx = scaledCanvas.getContext('2d');
    if (!ctx) break;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(baseCanvas, 0, 0, nextW, nextH);

    const attempt = await searchQualityOnCanvas(scaledCanvas, 0.14, 0.85);
    if (attempt) {
      return {
        blob: attempt.blob,
        width: nextW,
        height: nextH,
        originalWidth,
        originalHeight,
        qualityUsed: Math.round(attempt.quality * 100),
        scaledDown: true,
        previewUrl: URL.createObjectURL(attempt.blob),
      };
    }

    lastBlob = await canvasToBlob(scaledCanvas, outputMime, 0.14);
    lastWidth = nextW;
    lastHeight = nextH;
    lastQuality = 14;
    scale *= 0.78;
  }

  return {
    blob: lastBlob,
    width: lastWidth,
    height: lastHeight,
    originalWidth,
    originalHeight,
    qualityUsed: lastQuality,
    scaledDown: true,
    previewUrl: URL.createObjectURL(lastBlob),
  };
}

export async function resizeImageFile(
  file: File,
  options: {
    mode: 'pixels' | 'percent';
    width?: number;
    height?: number;
    percent?: number;
    maintainAspect: boolean;
    outputMime: 'original' | 'image/jpeg' | 'image/png' | 'image/webp';
    quality: number;
  },
): Promise<{
  blob: Blob;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  outputExt: string;
  previewUrl: string;
}> {
  const { canvas: srcCanvas, width: origW, height: origH } = await decodeFileToCanvas(file);

  let targetW = origW;
  let targetH = origH;

  if (options.mode === 'percent') {
    const ratio = Math.max(1, options.percent ?? 50) / 100;
    targetW = Math.max(1, Math.round(origW * ratio));
    targetH = Math.max(1, Math.round(origH * ratio));
  } else {
    const reqW = options.width && options.width > 0 ? Math.round(options.width) : undefined;
    const reqH = options.height && options.height > 0 ? Math.round(options.height) : undefined;

    if (options.maintainAspect) {
      if (reqW && !reqH) {
        targetW = reqW;
        targetH = Math.max(1, Math.round((origH / origW) * reqW));
      } else if (!reqW && reqH) {
        targetH = reqH;
        targetW = Math.max(1, Math.round((origW / origH) * reqH));
      } else if (reqW && reqH) {
        const scale = Math.min(reqW / origW, reqH / origH);
        targetW = Math.max(1, Math.round(origW * scale));
        targetH = Math.max(1, Math.round(origH * scale));
      }
    } else {
      targetW = reqW ?? origW;
      targetH = reqH ?? origH;
    }
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = targetW;
  outCanvas.height = targetH;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) throw new Error('Browser canvas context is unavailable.');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(srcCanvas, 0, 0, targetW, targetH);

  let resolvedMime: 'image/jpeg' | 'image/png' | 'image/webp' = 'image/jpeg';
  if (options.outputMime === 'original') {
    const ext = getFileExtension(file.name);
    if (ext === 'png' || file.type === 'image/png') resolvedMime = 'image/png';
    else if (ext === 'webp' || file.type === 'image/webp') resolvedMime = 'image/webp';
    else resolvedMime = 'image/jpeg';
  } else {
    resolvedMime = options.outputMime;
  }

  const blob = await canvasToBlob(outCanvas, resolvedMime, options.quality);
  const outputExt =
    resolvedMime === 'image/png' ? 'png' : resolvedMime === 'image/webp' ? 'webp' : 'jpg';

  return {
    blob,
    width: targetW,
    height: targetH,
    originalWidth: origW,
    originalHeight: origH,
    outputExt,
    previewUrl: URL.createObjectURL(blob),
  };
}

export async function inspectExifMetadata(file: File): Promise<ExifInspectionResult> {
  try {
    const parsed = await exifr.parse(file, {
      tiff: true,
      exif: true,
      gps: true,
      iptc: true,
      xmp: true,
    });

    if (!parsed || typeof parsed !== 'object') {
      return { hasMetadata: false, hasGps: false, entries: [] };
    }

    const entries: ExifEntry[] = [];
    let hasGps = false;

    if (typeof parsed.latitude === 'number' && typeof parsed.longitude === 'number') {
      hasGps = true;
      const latDir = parsed.latitude >= 0 ? 'N' : 'S';
      const lonDir = parsed.longitude >= 0 ? 'E' : 'W';
      entries.push({
        category: 'Location',
        label: 'GPS Coordinates',
        value: `${Math.abs(parsed.latitude).toFixed(5)}° ${latDir}, ${Math.abs(
          parsed.longitude,
        ).toFixed(5)}° ${lonDir}`,
        sensitive: true,
      });
    }

    if (typeof parsed.GPSAltitude === 'number') {
      entries.push({
        category: 'Location',
        label: 'GPS Altitude',
        value: `${Math.round(parsed.GPSAltitude)} m`,
        sensitive: true,
      });
    }

    if (parsed.Make || parsed.Model) {
      entries.push({
        category: 'Camera',
        label: 'Camera / Device',
        value: [parsed.Make, parsed.Model].filter(Boolean).join(' ').trim(),
      });
    }

    if (parsed.LensModel) {
      entries.push({
        category: 'Camera',
        label: 'Lens',
        value: String(parsed.LensModel),
      });
    }

    if (parsed.Software) {
      entries.push({
        category: 'File',
        label: 'Software / OS',
        value: String(parsed.Software),
      });
    }

    const dateVal = parsed.DateTimeOriginal || parsed.CreateDate || parsed.ModifyDate;
    if (dateVal) {
      const formatted =
        dateVal instanceof Date ? dateVal.toLocaleString() : String(dateVal);
      entries.push({
        category: 'Capture',
        label: 'Date & Time Taken',
        value: formatted,
        sensitive: true,
      });
    }

    const exposureParts: string[] = [];
    if (parsed.FocalLength) exposureParts.push(`${parsed.FocalLength}mm`);
    if (parsed.FNumber) exposureParts.push(`f/${parsed.FNumber}`);
    if (parsed.ExposureTime) {
      const exp =
        parsed.ExposureTime < 1
          ? `1/${Math.round(1 / parsed.ExposureTime)}s`
          : `${parsed.ExposureTime}s`;
      exposureParts.push(exp);
    }
    if (parsed.ISO) exposureParts.push(`ISO ${parsed.ISO}`);

    if (exposureParts.length > 0) {
      entries.push({
        category: 'Capture',
        label: 'Exposure Settings',
        value: exposureParts.join(' · '),
      });
    }

    if (parsed.Artist || parsed.Copyright) {
      entries.push({
        category: 'File',
        label: 'Author / Copyright',
        value: [parsed.Artist, parsed.Copyright].filter(Boolean).join(' — '),
        sensitive: true,
      });
    }

    return {
      hasMetadata: entries.length > 0 || Object.keys(parsed).length > 0,
      hasGps,
      entries,
    };
  } catch {
    return { hasMetadata: false, hasGps: false, entries: [] };
  }
}

export async function stripExifMetadata(file: File): Promise<{
  blob: Blob;
  outputExt: string;
  width: number;
  height: number;
  previewUrl: string;
}> {
  const { canvas, width, height } = await decodeFileToCanvas(file);
  const ext = getFileExtension(file.name);
  let targetMime: 'image/jpeg' | 'image/png' | 'image/webp' = 'image/jpeg';
  let outputExt = 'jpg';

  if (ext === 'png' || file.type === 'image/png') {
    targetMime = 'image/png';
    outputExt = 'png';
  } else if (ext === 'webp' || file.type === 'image/webp') {
    targetMime = 'image/webp';
    outputExt = 'webp';
  }

  const blob = await canvasToBlob(canvas, targetMime, 0.94);
  return {
    blob,
    outputExt,
    width,
    height,
    previewUrl: URL.createObjectURL(blob),
  };
}

export async function createPdfFromImages(
  files: File[],
  options: {
    pageSize: 'a4' | 'letter';
    orientation: 'auto' | 'portrait' | 'landscape';
    marginMm: number;
  },
  onProgress?: (completed: number, total: number) => void,
): Promise<Blob> {
  if (files.length === 0) {
    throw new Error('Please add at least one image before creating a PDF.');
  }

  let doc: jsPDF | null = null;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const { canvas, width, height } = await decodeFileToCanvas(file);

    const pageOrientation: 'portrait' | 'landscape' =
      options.orientation === 'auto'
        ? width > height
          ? 'landscape'
          : 'portrait'
        : options.orientation;

    if (!doc) {
      doc = new jsPDF({
        orientation: pageOrientation,
        unit: 'mm',
        format: options.pageSize,
        compress: true,
      });
    } else {
      doc.addPage(options.pageSize, pageOrientation);
    }

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const maxW = Math.max(10, pageWidth - options.marginMm * 2);
    const maxH = Math.max(10, pageHeight - options.marginMm * 2);

    const ratio = Math.min(maxW / width, maxH / height);
    const drawW = width * ratio;
    const drawH = height * ratio;
    const x = (pageWidth - drawW) / 2;
    const y = (pageHeight - drawH) / 2;

    const imgDataUrl = canvas.toDataURL('image/jpeg', 0.92);
    doc.addImage(imgDataUrl, 'JPEG', x, y, drawW, drawH, undefined, 'FAST');

    if (onProgress) onProgress(i + 1, files.length);
  }

  if (!doc) {
    throw new Error('Failed to initialize PDF document.');
  }

  return doc.output('blob');
}

export async function createThumbnailPreview(file: File): Promise<{
  previewUrl: string;
  width?: number;
  height?: number;
}> {
  if (isHeicFile(file)) {
    const converted = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.75 });
    const blob = Array.isArray(converted) ? converted[0] : converted;
    const img = await decodeBlobToImageElement(blob, file.name);
    return {
      previewUrl: URL.createObjectURL(blob),
      width: img.naturalWidth,
      height: img.naturalHeight,
    };
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Preview load error'));
      el.src = url;
    });
    return {
      previewUrl: url,
      width: img.naturalWidth,
      height: img.naturalHeight,
    };
  } catch {
    URL.revokeObjectURL(url);
    throw new Error(
      `Preview unavailable for "${file.name}". Your browser may not support decoding this format.`,
    );
  }
}
