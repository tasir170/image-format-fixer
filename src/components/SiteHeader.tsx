import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useRouter } from '../lib/router';
import { TOOLS } from '../data/tools';

export function SiteHeader() {
  const { pathname } = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const primaryNav = [
    { label: 'HEIC to JPG', to: '/heic-to-jpg' },
    { label: 'WebP to JPG', to: '/webp-to-jpg' },
    { label: 'Compress', to: '/compress-image' },
    { label: 'Resize', to: '/resize-image' },
    { label: 'Images to PDF', to: '/images-to-pdf' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/85">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3 sm:px-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-zinc-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 rounded-md"
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2">
              <rect x="3" y="4" width="18" height="16" rx="3" />
              <circle cx="9" cy="10" r="1.5" />
              <path d="m21 16-4.5-4.5a1.5 1.5 0 0 0-2.1 0L7 19" />
            </svg>
          </span>
          <span>Image Format Fixer</span>
        </Link>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav
          aria-label="Primary tool navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-zinc-400"
        >
          {primaryNav.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-indigo-600 dark:hover:text-indigo-400 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600 rounded ${
                  active
                    ? 'font-semibold text-indigo-600 underline decoration-indigo-600/40 underline-offset-8 dark:text-indigo-400'
                    : ''
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action (desktop) + mobile menu toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/#tools"
            className="hidden sm:inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            All Tools
          </Link>
          <button
            type="button"
            aria-label={mobileOpen ? 'Close tool menu' : 'Open tool menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 md:hidden dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden dark:border-zinc-800 dark:bg-zinc-950">
          <p className="mb-2 text-xs font-semibold text-slate-500 dark:text-zinc-400">
            All Free Browser Tools
          </p>
          <div className="grid grid-cols-2 gap-2">
            {TOOLS.map((tool) => {
              const active = pathname === tool.path;
              return (
                <Link
                  key={tool.id}
                  to={tool.path}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-zinc-900'
                  }`}
                >
                  {tool.shortName}
                </Link>
              );
            })}
          </div>
          <div className="mt-3 flex items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-zinc-800 dark:text-zinc-400">
            <Link to="/about" onClick={() => setMobileOpen(false)} className="hover:text-slate-900 dark:hover:text-zinc-100">
              About
            </Link>
            <Link to="/privacy" onClick={() => setMobileOpen(false)} className="hover:text-slate-900 dark:hover:text-zinc-100">
              Privacy Policy
            </Link>
            <Link to="/contact" onClick={() => setMobileOpen(false)} className="hover:text-slate-900 dark:hover:text-zinc-100">
              Contact
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
