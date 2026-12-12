import { ChevronRight, Lock, Moon, Sun } from 'lucide-react';
import React from 'react';
import { FaqSection, HowToSection } from './HowToAndFaq';
import { ToolIcon } from './ToolIcon';
import { TOOLS, ToolDefinition } from '../data/tools';
import { Link } from '../lib/router';

interface ToolPageShellProps {
  tool: ToolDefinition;
  isDark: boolean;
  onToggleTheme: () => void;
  children: React.ReactNode;
}

export function ToolPageShell({ tool, isDark, onToggleTheme, children }: ToolPageShellProps) {
  const relatedTools = TOOLS.filter((t) => t.id !== tool.id).slice(0, 4);

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6">
      {/* Breadcrumb + Privacy Notice + Theme Switch */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-zinc-400">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5">
          <Link to="/" className="hover:text-indigo-600 dark:hover:text-indigo-400">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-medium text-slate-800 dark:text-zinc-200">{tool.name}</span>
        </nav>

        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-zinc-300">
            <Lock className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <span>Your files never leave your device</span>
          </span>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            {isDark ? (
              <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </div>

      {/* Tool Heading */}
      <header className="mb-8">
        <div className="flex items-center gap-3">
          <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${tool.iconBgClass}`}>
            <ToolIcon toolId={tool.id} className="h-5 w-5" />
          </div>
          <h1 className="text-balance font-display text-[clamp(1.75rem,3.4vw,2.6rem)] font-extrabold leading-tight tracking-tight text-slate-900 dark:text-zinc-100">
            {tool.h1}
          </h1>
        </div>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-slate-600 dark:text-zinc-400">
          {tool.subtitle}
        </p>
      </header>

      {/* Interactive Tool Workspace */}
      <section aria-label={`${tool.name} workspace`}>{children}</section>

      {/* 3-Step How-To Guide */}
      <HowToSection title={`How to use ${tool.name}`} steps={tool.howToSteps} />

      {/* Tool-specific FAQs */}
      <FaqSection title={`${tool.name} — Frequently Asked Questions`} faqs={tool.faqs} />

      {/* Related Tools Internal Links */}
      <section aria-labelledby="related-tools-heading" className="mt-14">
        <h2
          id="related-tools-heading"
          className="font-display text-lg font-bold text-slate-900 dark:text-zinc-100"
        >
          More Free Image Tools
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {relatedTools.map((rel) => (
            <Link
              key={rel.id}
              to={rel.path}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-sm dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-indigo-600/60"
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${rel.iconBgClass}`}
              >
                <ToolIcon toolId={rel.id} className="h-4 w-4" />
              </span>
              <span className="font-display text-sm font-semibold text-slate-900 dark:text-zinc-100">
                {rel.name}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
