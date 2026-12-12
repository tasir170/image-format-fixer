import { ArrowRight, Check, Lock, Moon, Sun, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { DropZone } from '../components/DropZone';
import { FaqSection } from '../components/HowToAndFaq';
import {
  AnimatedCounter,
  FormatMarquee,
  HeroAurora,
  ScrollReveal,
  TiltCard,
} from '../components/MotionPrimitives';
import { ToolIcon } from '../components/ToolIcon';
import { HOMEPAGE_FAQS, HOMEPAGE_META, TOOLS, ToolDefinition } from '../data/tools';
import { formatBytes, getFileExtension, isAvifFile, isHeicFile, isWebpFile } from '../lib/imageProcessor';
import { Link, useRouter } from '../lib/router';

interface HomePageProps {
  isDark: boolean;
  onToggleTheme: () => void;
}

export function HomePage({ isDark, onToggleTheme }: HomePageProps) {
  const { navigate, setPendingFiles } = useRouter();
  const [stagedFiles, setStagedFiles] = useState<File[]>([]);
  const [activeCategory, setActiveCategory] = useState<'all' | 'convert' | 'optimize' | 'privacy-pdf'>('all');

  const recommendedTools = useMemo<ToolDefinition[]>(() => {
    if (stagedFiles.length === 0) return [];
    const first = stagedFiles[0];
    if (isHeicFile(first)) {
      return TOOLS.filter((t) =>
        ['heic-to-jpg', 'heic-to-png', 'compress-image', 'resize-image', 'images-to-pdf'].includes(
          t.id,
        ),
      );
    }
    if (isWebpFile(first)) {
      return TOOLS.filter((t) =>
        ['webp-to-jpg', 'webp-to-png', 'compress-image', 'resize-image', 'images-to-pdf'].includes(
          t.id,
        ),
      );
    }
    if (isAvifFile(first)) {
      return TOOLS.filter((t) =>
        ['avif-to-jpg', 'compress-image', 'resize-image', 'images-to-pdf'].includes(t.id),
      );
    }
    const ext = getFileExtension(first.name);
    if (ext === 'png') {
      return TOOLS.filter((t) =>
        ['png-to-webp', 'compress-image', 'resize-image', 'remove-exif', 'images-to-pdf'].includes(
          t.id,
        ),
      );
    }
    return TOOLS.filter((t) =>
      ['jpg-to-webp', 'compress-image', 'resize-image', 'remove-exif', 'images-to-pdf'].includes(
        t.id,
      ),
    );
  }, [stagedFiles]);

  const filteredTools = useMemo(() => {
    if (activeCategory === 'all') return TOOLS;
    return TOOLS.filter((t) => t.category === activeCategory);
  }, [activeCategory]);

  const handleOpenToolWithStaged = (toolPath: string) => {
    setPendingFiles(stagedFiles);
    navigate(toolPath);
  };

  return (
    <div className="relative overflow-x-clip pb-16 pt-6">
      <HeroAurora />

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Subtle utility row with privacy statement + theme switch */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-zinc-400">
          <div className="flex items-center gap-2 font-medium text-slate-700 dark:text-zinc-300">
            <Lock className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <span>Your files never leave your device</span>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            {isDark ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                <span>Dark</span>
              </>
            )}
          </button>
        </div>

        {/* Hero Section with Staggered Spring Entrance */}
        <section className="mx-auto max-w-4xl text-center">
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className="text-balance font-display text-[clamp(2.15rem,4.2vw,3.45rem)] font-extrabold leading-[1.1] tracking-tight text-slate-900 dark:text-zinc-100"
          >
            {HOMEPAGE_META.h1}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 250, damping: 24, delay: 0.06 }}
            className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-zinc-400"
          >
            Convert iPhone HEIC, WebP, AVIF, compress to exact kilobytes, strip GPS metadata, or
            build PDFs directly in your browser. Completely free, no sign-up, and{' '}
            <strong className="font-semibold text-slate-900 dark:text-zinc-200">
              your files are never uploaded to any server
            </strong>
            .
          </motion.p>

          {/* Clean Unboxed Trust Bar */}
          <motion.ul
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 250, damping: 24, delay: 0.12 }}
            aria-label="Key privacy and compatibility guarantees"
            className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-600 sm:text-sm dark:text-zinc-300"
          >
            <li className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <span>100% Free</span>
            </li>
            <li className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <span>No sign-up</span>
            </li>
            <li className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <span>Files never uploaded</span>
            </li>
            <li className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <span>Works on Windows, Mac, Android, iPhone</span>
            </li>
          </motion.ul>

          {/* Prominent Hero Drag-and-Drop Zone */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 24, delay: 0.18 }}
            className="mt-8 text-left"
          >
            {stagedFiles.length === 0 ? (
              <DropZone
                onFilesSelected={(files) => setStagedFiles(files)}
                headline="Drop any photo here to convert, edit, compress, or resize"
                subline="HEIC, WebP, AVIF, JPG, or PNG · Built-in preview & editor · Zero uploads"
                buttonLabel="Select Images"
              />
            ) : (
              <div className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm dark:border-indigo-900/60 dark:bg-zinc-900">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-zinc-800">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-zinc-100">
                      {stagedFiles.length}{' '}
                      {stagedFiles.length === 1 ? 'image ready locally' : 'images ready locally'}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
                      {stagedFiles
                        .slice(0, 3)
                        .map((f) => `${f.name} (${formatBytes(f.size)})`)
                        .join(' · ')}
                      {stagedFiles.length > 3 ? ` · +${stagedFiles.length - 3} more` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStagedFiles([])}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                </div>

                <p className="mt-4 text-sm font-medium text-slate-700 dark:text-zinc-300">
                  Choose what you want to do with {stagedFiles.length === 1 ? 'this file' : 'these files'}:
                </p>

                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {recommendedTools.map((tool) => (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => handleOpenToolWithStaged(tool.path)}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-left transition-all duration-150 hover:border-indigo-400 hover:bg-indigo-50/60 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-indigo-500 dark:hover:bg-indigo-950/30"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tool.iconBgClass}`}
                        >
                          <ToolIcon toolId={tool.id} className="h-4 w-4" />
                        </span>
                        <span className="truncate font-display text-sm font-semibold text-slate-900 dark:text-zinc-100">
                          {tool.name}
                        </span>
                      </div>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-slate-400 dark:text-zinc-500"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </section>
      </div>

      {/* Supported Formats Marquee */}
      <FormatMarquee />

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* All Image Tools Grid */}
        <section id="tools" aria-labelledby="all-tools-heading" className="mt-16">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2
                id="all-tools-heading"
                className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-zinc-100"
              >
                All Client-Side Image Tools
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-zinc-400">
                Every tool includes instant preview, crop, rotate, filters, text overlay, and batch ZIP export.
              </p>
            </div>

            {/* Interactive category filter controls */}
            <div
              role="tablist"
              aria-label="Filter image tools by category"
              className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900"
            >
              {(
                [
                  { id: 'all', label: 'All (11)' },
                  { id: 'convert', label: 'Convert' },
                  { id: 'optimize', label: 'Compress & Resize' },
                  { id: 'privacy-pdf', label: 'EXIF & PDF' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === tab.id}
                  onClick={() => setActiveCategory(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    activeCategory === tab.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTools.map((tool, index) => (
              <motion.div
                key={tool.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{
                  type: 'spring',
                  stiffness: 260,
                  damping: 24,
                  delay: Math.min(index * 0.04, 0.28),
                }}
              >
                <TiltCard className="h-full rounded-2xl border border-slate-200 bg-white transition-shadow duration-200 hover:border-indigo-300 hover:shadow-lg hover:shadow-indigo-500/10 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-indigo-600/60">
                  <Link
                    to={tool.path}
                    className="group flex h-full flex-col justify-between p-6 focus-visible:outline-2 focus-visible:outline-indigo-600 rounded-2xl"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <div
                          className={`flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3 ${tool.iconBgClass}`}
                        >
                          <ToolIcon toolId={tool.id} className="h-5 w-5" />
                        </div>
                        <ArrowRight
                          className="h-4 w-4 text-slate-300 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-indigo-600 dark:text-zinc-600 dark:group-hover:text-indigo-400"
                          aria-hidden="true"
                        />
                      </div>
                      <h3 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-zinc-100">
                        {tool.name}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
                        {tool.cardBenefit}
                      </p>
                    </div>
                    <div className="mt-4 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                      Open {tool.shortName} tool
                    </div>
                  </Link>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Animated Key Figures + Privacy Architecture Highlights */}
        <ScrollReveal>
          <section className="mt-16 rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-8 grid grid-cols-1 gap-6 border-b border-slate-100 pb-8 sm:grid-cols-3 dark:border-zinc-800">
              <div>
                <div className="font-display text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
                  <AnimatedCounter to={11} />
                </div>
                <p className="mt-1 text-sm font-medium text-slate-700 dark:text-zinc-300">
                  Dedicated browser tools with built-in editor
                </p>
              </div>
              <div>
                <div className="font-display text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
                  <AnimatedCounter to={100} suffix="%" />
                </div>
                <p className="mt-1 text-sm font-medium text-slate-700 dark:text-zinc-300">
                  Local WebAssembly & Canvas processing
                </p>
              </div>
              <div>
                <div className="font-display text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
                  <AnimatedCounter to={0} />
                </div>
                <p className="mt-1 text-sm font-medium text-slate-700 dark:text-zinc-300">
                  Files uploaded to any external server
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-zinc-100">
                  Your files never leave your device
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
                  Unlike traditional online converters that upload photos to remote cloud servers,
                  Image Format Fixer processes pixels locally inside your browser tab.
                </p>
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-zinc-100">
                  Preview, crop & edit before saving
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
                  Inspect full previews (even HEIC), compare before/after sizes with a draggable
                  slider, crop, rotate, adjust exposure, or add text at full resolution.
                </p>
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-zinc-100">
                  Built for real-world upload limits
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
                  Hit strict 20KB, 50KB, or 100KB form requirements, strip hidden GPS coordinates
                  before sharing photos, or combine receipts into clean A4 and Letter PDFs.
                </p>
              </div>
            </div>
          </section>
        </ScrollReveal>

        {/* Homepage 6-question FAQ */}
        <FaqSection title="Frequently Asked Questions" faqs={HOMEPAGE_FAQS} />
      </div>
    </div>
  );
}
