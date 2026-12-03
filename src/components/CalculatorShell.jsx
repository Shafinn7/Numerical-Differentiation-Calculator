'use client';

import { useEffect, useState } from 'react';
import InputPanel from './InputPanel';
import FunctionPlot from './FunctionPlot';
import ResultsTabs from './ResultsTabs';
import PermalinkBar from './PermalinkBar';
import { useCalcStore } from '@/store/useCalcStore';

/**
 * Responsive Calculator workspace:
 * - Desktop (lg+): persistent left sidebar + FunctionPlot + inline ResultsTabs.
 * - Tablet (md..lg): persistent left sidebar + FunctionPlot + slide-up bottom sheet for ResultsTabs.
 * - Mobile (< md): collapsible left drawer for InputPanel + slide-up bottom sheet for ResultsTabs.
 * @returns {import('react').JSX.Element}
 */
export default function CalculatorShell() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const fn = useCalcStore((s) => s.fn);
  const x = useCalcStore((s) => s.x);
  const h = useCalcStore((s) => s.h);
  const methods = useCalcStore((s) => s.methods);

  // Close drawer or bottom sheet on Escape key for keyboard accessibility
  useEffect(() => {
    if (!drawerOpen && !sheetOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        setSheetOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen, sheetOpen]);

  return (
    <div className="space-y-4 pb-16 lg:pb-0">
      {/* Top Action Bar (Mobile summary + drawer trigger + Copy link permalink) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface px-4 py-2.5 shadow-sm">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
            aria-controls="mobile-input-drawer"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-border-strong bg-elevated px-3 py-1.5 text-xs font-medium text-primary hover:bg-muted-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent md:hidden"
          >
            <svg
              aria-hidden="true"
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 6h16M4 12h16M4 18h10" />
            </svg>
            Inputs
          </button>

          <div className="min-w-0">
            <p className="truncate font-mono text-xs text-primary">
              f(x) = {fn || '...'}
            </p>
            <p className="font-mono text-[11px] text-muted">
              x0={x} &middot; h={h} &middot; {methods.length} method
              {methods.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        <PermalinkBar />
      </div>

      {/* Mobile (< md) collapsible drawer for InputPanel */}
      {drawerOpen && (
        <div
          id="mobile-input-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Calculator inputs"
          className="fixed inset-0 z-50 flex md:hidden"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col overflow-y-auto border-r border-border-subtle bg-surface p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-border-subtle pb-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-primary">
                Inputs &amp; Methods
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close inputs drawer"
                className="rounded-md p-1 text-muted hover:bg-elevated hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <svg
                  aria-hidden="true"
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <InputPanel />
          </aside>
        </div>
      )}

      {/* Main Workspace: Left (inputs on md+) + Center/Bottom */}
      <div className="flex flex-col gap-5 md:flex-row md:items-start">
        <aside className="hidden md:block md:w-75 lg:w-80 shrink-0 rounded-xl border border-border-subtle bg-surface p-5 shadow-sm">
          <h2 className="mb-4 border-b border-border-subtle pb-2.5 text-xs font-semibold uppercase tracking-wider text-muted">
            Inputs &amp; Methods
          </h2>
          <InputPanel />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <section
            aria-label="Visualization workspace"
            className="rounded-xl border border-border-subtle bg-surface p-5 shadow-sm"
          >
            <FunctionPlot />
          </section>

          {/* Desktop (lg+): inline Results & Error plot */}
          <div className="hidden lg:block">
            <ResultsTabs />
          </div>
        </div>
      </div>

      {/* Tablet & Mobile (< lg): sticky bottom bar + slide-up bottom sheet for Results */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border-subtle bg-surface/95 px-4 py-2.5 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <span className="text-xs font-medium text-secondary">
            Results &amp; Error Convergence ({methods.length} active)
          </span>
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-expanded={sheetOpen}
            aria-controls="tablet-results-sheet"
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-1.5 text-xs font-medium text-white dark:text-slate-950 hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <svg
              aria-hidden="true"
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m18 15-6-6-6 6" />
            </svg>
            Open Results
          </button>
        </div>
      </div>

      {sheetOpen && (
        <div
          id="tablet-results-sheet"
          role="dialog"
          aria-modal="true"
          aria-label="Results and error convergence sheet"
          className="fixed inset-0 z-50 flex items-end lg:hidden"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setSheetOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 flex max-h-[82vh] w-full flex-col overflow-y-auto rounded-t-2xl border-t border-border-subtle bg-surface p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between border-b border-border-subtle pb-2.5">
              <div className="flex items-center gap-2">
                <span
                  className="inline-block h-1.5 w-8 rounded-full bg-border-strong"
                  aria-hidden="true"
                />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-primary">
                  Analysis &amp; Error Plot
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Close results bottom sheet"
                className="rounded-md p-1 text-muted hover:bg-elevated hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <svg
                  aria-hidden="true"
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <ResultsTabs />
          </div>
        </div>
      )}
    </div>
  );
}
