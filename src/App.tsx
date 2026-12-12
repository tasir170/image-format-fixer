import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';
import {
  HOMEPAGE_FAQS,
  HOMEPAGE_META,
  STATIC_PAGES,
  TOOL_BY_ID,
  TOOLS,
} from './data/tools';
import { Link, RouterProvider, useRouter } from './lib/router';
import { updateRouteSeo } from './lib/seo';
import { AboutPage } from './pages/AboutPage';
import { CompressImageTool } from './pages/CompressImageTool';
import { ContactPage } from './pages/ContactPage';
import { FormatConverterTool } from './pages/FormatConverterTool';
import { HomePage } from './pages/HomePage';
import { ImagesToPdfTool } from './pages/ImagesToPdfTool';
import { PrivacyPage } from './pages/PrivacyPage';
import { RemoveExifTool } from './pages/RemoveExifTool';
import { ResizeImageTool } from './pages/ResizeImageTool';

function AppShell() {
  const { pathname } = useRouter();
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('iff-theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('iff-theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [isDark]);

  const toggleTheme = () => setIsDark((prev) => !prev);

  // Sync per-route document.title, meta description, canonical, OpenGraph, and JSON-LD
  useEffect(() => {
    if (pathname === '/') {
      updateRouteSeo({
        title: HOMEPAGE_META.seoTitle,
        description: HOMEPAGE_META.metaDescription,
        path: '/',
        faqs: HOMEPAGE_FAQS,
        includeWebAppSchema: true,
      });
      return;
    }

    const matchedTool = TOOLS.find((t) => t.path === pathname);
    if (matchedTool) {
      updateRouteSeo({
        title: matchedTool.seoTitle,
        description: matchedTool.metaDescription,
        path: matchedTool.path,
        faqs: matchedTool.faqs,
      });
      return;
    }

    if (pathname === '/about' || pathname === '/privacy' || pathname === '/contact') {
      const pageMeta = STATIC_PAGES[pathname];
      updateRouteSeo({
        title: pageMeta.seoTitle,
        description: pageMeta.metaDescription,
        path: pageMeta.path,
      });
      return;
    }

    updateRouteSeo({
      title: 'Page Not Found | Image Format Fixer',
      description: HOMEPAGE_META.metaDescription,
      path: pathname,
    });
  }, [pathname]);

  const renderRoute = () => {
    switch (pathname) {
      case '/':
        return <HomePage isDark={isDark} onToggleTheme={toggleTheme} />;
      case '/heic-to-jpg':
        return (
          <FormatConverterTool
            key={pathname}
            tool={TOOL_BY_ID['heic-to-jpg']}
            targetMime="image/jpeg"
            targetExt="jpg"
            hasQualitySlider={true}
            defaultQuality={90}
            isDark={isDark}
            onToggleTheme={toggleTheme}
          />
        );
      case '/heic-to-png':
        return (
          <FormatConverterTool
            key={pathname}
            tool={TOOL_BY_ID['heic-to-png']}
            targetMime="image/png"
            targetExt="png"
            hasQualitySlider={false}
            isDark={isDark}
            onToggleTheme={toggleTheme}
          />
        );
      case '/webp-to-jpg':
        return (
          <FormatConverterTool
            key={pathname}
            tool={TOOL_BY_ID['webp-to-jpg']}
            targetMime="image/jpeg"
            targetExt="jpg"
            hasQualitySlider={true}
            defaultQuality={90}
            isDark={isDark}
            onToggleTheme={toggleTheme}
          />
        );
      case '/webp-to-png':
        return (
          <FormatConverterTool
            key={pathname}
            tool={TOOL_BY_ID['webp-to-png']}
            targetMime="image/png"
            targetExt="png"
            hasQualitySlider={false}
            isDark={isDark}
            onToggleTheme={toggleTheme}
          />
        );
      case '/avif-to-jpg':
        return (
          <FormatConverterTool
            key={pathname}
            tool={TOOL_BY_ID['avif-to-jpg']}
            targetMime="image/jpeg"
            targetExt="jpg"
            hasQualitySlider={true}
            defaultQuality={90}
            isDark={isDark}
            onToggleTheme={toggleTheme}
          />
        );
      case '/jpg-to-webp':
        return (
          <FormatConverterTool
            key={pathname}
            tool={TOOL_BY_ID['jpg-to-webp']}
            targetMime="image/webp"
            targetExt="webp"
            hasQualitySlider={true}
            defaultQuality={82}
            isDark={isDark}
            onToggleTheme={toggleTheme}
          />
        );
      case '/png-to-webp':
        return (
          <FormatConverterTool
            key={pathname}
            tool={TOOL_BY_ID['png-to-webp']}
            targetMime="image/webp"
            targetExt="webp"
            hasQualitySlider={true}
            defaultQuality={85}
            isDark={isDark}
            onToggleTheme={toggleTheme}
          />
        );
      case '/compress-image':
        return <CompressImageTool isDark={isDark} onToggleTheme={toggleTheme} />;
      case '/resize-image':
        return <ResizeImageTool isDark={isDark} onToggleTheme={toggleTheme} />;
      case '/remove-exif':
        return <RemoveExifTool isDark={isDark} onToggleTheme={toggleTheme} />;
      case '/images-to-pdf':
        return <ImagesToPdfTool isDark={isDark} onToggleTheme={toggleTheme} />;
      case '/about':
        return <AboutPage />;
      case '/privacy':
        return <PrivacyPage />;
      case '/contact':
        return <ContactPage />;
      default:
        return (
          <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
            <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-zinc-100">
              Page not found
            </h1>
            <p className="mt-3 text-base text-slate-600 dark:text-zinc-400">
              The image tool or page you requested could not be found. Remember: all tools on Image
              Format Fixer run locally in your browser and your files never leave your device.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/"
                className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
              >
                Back to Homepage
              </Link>
              <Link
                to="/heic-to-jpg"
                className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Open HEIC to JPG
              </Link>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-zinc-950 dark:text-zinc-100">
      <SiteHeader />
      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {renderRoute()}
          </motion.div>
        </AnimatePresence>
      </main>
      <SiteFooter isDark={isDark} onToggleTheme={toggleTheme} />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <RouterProvider>
        <AppShell />
      </RouterProvider>
    </MotionConfig>
  );
}
