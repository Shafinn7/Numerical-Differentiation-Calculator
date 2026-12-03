import { METHODS } from '@/lib/contracts';
import { METHOD_STYLES } from '@/lib/theme';

/**
 * Placeholder Calculator page (Phase 1 scaffold).
 * @returns {import('react').JSX.Element}
 */
export default function CalculatorPage() {
  return (
    <section className="space-y-6">
      <div className="rounded-xl border border-border-subtle bg-surface p-6 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight text-primary">
          Calculator
        </h1>
        <p className="mt-2 text-sm text-secondary">
          Phase 1 scaffold ready. Interactive function input, stencil plot, and
          error-convergence charts will be built here in upcoming phases.
        </p>
      </div>

      <div className="rounded-xl border border-border-subtle bg-surface p-6 shadow-sm">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">
          Configured Methods &amp; Colorblind-Safe Palette
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {METHODS.map((method) => {
            const style = METHOD_STYLES[method.id];
            return (
              <div
                key={method.id}
                className="rounded-lg border border-border-subtle bg-elevated p-3"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="inline-block h-3 w-3 rounded-full"
                    style={{ backgroundColor: style.color }}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-semibold text-primary">
                    {method.shortName}
                  </span>
                </div>
                <p className="mt-1 font-mono text-xs text-muted">
                  {method.order} &middot; dash: {style.dash}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
