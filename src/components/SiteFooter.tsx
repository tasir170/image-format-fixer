import { Lock, Moon, Sun } from 'lucide-react';
import { Link } from '../lib/router';
import { TOOLS } from '../data/tools';

interface SiteFooterProps {
  isDark: boolean;
  onToggleTheme: () => void;
}

export function SiteFooter({ isDark, onToggleTheme }: SiteFooterProps) {
  const convertTools = TOOLS.filter((t) => t.category === 'convert');
  const otherTools = TOOLS.filter((t) => t.category !== 'convert');

  return (
    <footer className="mt-20 border-t border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link
              to="/"
              className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100"
            >
              Image Format Fixer
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
              Free browser-based image conversion, exact-KB compression, resizing, EXIF metadata
              removal, and PDF creation.
            </p>
            <div className="mt-4 flex items-start gap-2 text-xs font-medium text-slate-700 dark:text-zinc-300">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <span>Your files never leave your device. Zero server uploads.</span>
            </div>
          </div>

          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-zinc-100">
              Format Converters
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-zinc-400">
              {convertTools.map((tool) => (
                <li key={tool.id}>
                  <Link
                    to={tool.path}
                    className="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    {tool.footerLabel}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-zinc-100">
              Optimize, Privacy & PDF
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-zinc-400">
              {otherTools.map((tool) => (
                <li key={tool.id}>
                  <Link
                    to={tool.path}
                    className="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    {tool.footerLabel}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-zinc-100">
              Company & Legal
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-zinc-400">
              <li>
                <Link
                  to="/about"
                  className="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  About Image Format Fixer
                </Link>
              </li>
              <li>
                <Link
                  to="/privacy"
                  className="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  Contact Us
                </Link>
              </li>
            </ul>

            <div className="mt-6">
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                {isDark ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                    <span>Switch to Light Mode</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                    <span>Switch to Dark Mode</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center dark:border-zinc-800 dark:text-zinc-400">
          <p>© {new Date().getFullYear()} Image Format Fixer. 100% client-side image tools.</p>
          <p>Runs locally in Chrome, Safari, Firefox, Edge, iOS & Android.</p>
        </div>
      </div>
    </footer>
  );
}
