import React, { useRef, useState } from 'react';
import { Lock, Upload } from 'lucide-react';
import { motion } from 'motion/react';

interface DropZoneProps {
  onFilesSelected: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  headline?: string;
  subline?: string;
  buttonLabel?: string;
  compact?: boolean;
}

export function DropZone({
  onFilesSelected,
  accept = 'image/*,.heic,.heif,.avif,.webp',
  multiple = true,
  headline = 'Drop your images here, or browse your device',
  subline = 'Supports batch selection · Your files never leave your device',
  buttonLabel = 'Choose Images',
  compact = false,
}: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    onFilesSelected(files);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  return (
    <motion.div
      role="button"
      tabIndex={0}
      aria-label={headline}
      whileHover={{ scale: 1.005 }}
      whileTap={{ scale: 0.996 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`group relative cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
        compact ? 'px-6 py-8' : 'px-6 py-12 sm:px-10 sm:py-14'
      } ${
        isDragging
          ? 'animate-dropzone-glow border-indigo-600 bg-indigo-50/90 dark:border-indigo-400 dark:bg-indigo-950/40'
          : 'border-slate-300 bg-white/95 hover:border-indigo-400 hover:bg-indigo-50/30 dark:border-zinc-700 dark:bg-zinc-900/95 dark:hover:border-indigo-500 dark:hover:bg-zinc-900/80'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <div className="flex flex-col items-center text-center">
        <motion.div
          animate={isDragging ? { y: [-2, 2, -2], scale: 1.08 } : { y: 0, scale: 1 }}
          transition={isDragging ? { repeat: Infinity, duration: 1 } : { duration: 0.2 }}
          className={`mb-4 flex h-14 w-14 items-center justify-center rounded-2xl transition-colors duration-200 ${
            isDragging
              ? 'bg-indigo-600 text-white'
              : 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100 dark:bg-indigo-950/80 dark:text-indigo-400'
          }`}
        >
          <Upload className="h-6 w-6" aria-hidden="true" />
        </motion.div>

        <p className="font-display text-lg font-semibold text-slate-900 dark:text-zinc-100 sm:text-xl">
          {isDragging ? 'Release to load images locally' : headline}
        </p>

        <p className="mt-1.5 max-w-lg text-sm text-slate-600 dark:text-zinc-400">{subline}</p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
          <span className="btn-shine inline-flex min-h-[42px] items-center justify-center rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 group-hover:from-indigo-500 group-hover:to-violet-500 whitespace-nowrap shrink-0">
            {buttonLabel}
          </span>
        </div>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400">
          <Lock className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <span>100% client-side · Your files never leave your device</span>
        </div>
      </div>
    </motion.div>
  );
}
