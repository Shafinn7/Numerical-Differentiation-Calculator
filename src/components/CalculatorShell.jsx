'use client';

import { useState } from 'react';
import InputPanel from './InputPanel';
import { useCalcStore } from '@/store/useCalcStore';

/**
 * Desktop-first Calculator layout with a persistent left input panel on md+
 * and a collapsible slide-over drawer below the md breakpoint.
 * @returns {import('react').JSX.Element}
 */
export default function CalculatorShell() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const fn = useCalcStore((s) => s.fn);
  const x = useCalcStore((s) => s.x);
  const h = useCalcStore((s) => s.h);
  const methods = useCalcStore((s) => s.methods);

  return (
    <div className="space-y-4">
      {/* Mobile (< md) drawer trigger bar */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface px-4 py-2.5 shadow-sm md:hidden">
        <div className="min-w-0">
          <p className="truncate font-mono text-xs text-primary">
            f(x) = {fn || '...'}
          </p>
          <p className="font-mono text-[11px] text-muted">
            x0={x} &middot; h={h} &middot; {methods.length} methods
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-expanded={drawerOpen}
          aria-controls="mobile-input-drawer"
          className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-border-strong bg-elevated px-3 py-1.5 text-sm font-medium text-primary hover:bg-muted-bg focus:outline-none focus:ring-2 focus:ring-accent"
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
      </div>

      {/* Mobile (< md) collapsible drawer */}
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
          <aside className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col border-r border-border-subtle bg-surface p-5 shadow-xl overflow-y-auto">
            <div className="mb-4 flex items-center justify-between border-b border-border-subtle pb-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-primary">
                Inputs &amp; Methods
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close inputs drawer"
                className="rounded-md p-1 text-muted hover:bg-elevated hover:text-primary focus:outline-none focus:ring-2 focus:ring-accent"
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

      {/* Desktop-first 3-region workspace: Left (inputs) + Center (plots) + Right/Bottom (results) */}
      <div className="flex flex-col gap-5 md:flex-row md:items-start">
        {/* Persistent left sidebar on md+ */}
        <aside className="hidden md:block md:w-75 lg:w-80 shrink-0 rounded-xl border border-border-subtle bg-surface p-5 shadow-sm">
          <h2 className="mb-4 border-b border-border-subtle pb-2.5 text-xs font-semibold uppercase tracking-wider text-muted">
            Inputs &amp; Methods
          </h2>
          <InputPanel />
        </aside>

        {/* Center + Right/Bottom region */}
        <div className="grid min-w-0 flex-1 grid-cols-1 gap-5 xl:grid-cols-[1fr_320px]">
          {/* Center area placeholder */}
          <section
            aria-label="Visualization workspace"
            className="flex min-h-[420px] flex-col justify-between rounded-xl border border-dashed border-border-strong bg-surface p-6 shadow-sm"
          >
            <div>
              <span className="inline-block rounded-md bg-elevated px-2.5 py-1 text-xs font-medium text-muted">
                Center Area &middot; Placeholder
              </span>
              <h1 className="mt-3 text-lg font-semibold text-primary">
                Function &amp; Error Convergence Plots
              </h1>
              <p className="mt-1 text-sm text-secondary">
                Plotly visualizations for f(x), tangent/secant stencils, and
                log-log |error| vs. h will render here.
              </p>
            </div>

            <div className="mt-6 rounded-lg border border-border-subtle bg-elevated p-4 font-mono text-xs text-secondary">
              <div>fn: {fn || '(empty)'}</div>
              <div>x0: {x}</div>
              <div>h: {h}</div>
              <div>methods: [{methods.join(', ')}]</div>
            </div>
          </section>

          {/* Right / Bottom area placeholder */}
          <aside
            aria-label="Results summary"
            className="flex min-h-[220px] flex-col justify-between rounded-xl border border-dashed border-border-strong bg-surface p-6 shadow-sm"
          >
            <div>
              <span className="inline-block rounded-md bg-elevated px-2.5 py-1 text-xs font-medium text-muted">
                Right / Bottom Area &middot; Placeholder
              </span>
              <h2 className="mt-3 text-lg font-semibold text-primary">
                Numerical Results &amp; Error Table
              </h2>
              <p className="mt-1 text-sm text-secondary">
                Approximated f&prime;(x<sub>0</sub>), exact derivative, and
                absolute/relative errors for each selected method will appear
                here.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
