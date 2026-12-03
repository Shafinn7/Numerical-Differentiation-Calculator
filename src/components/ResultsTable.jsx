'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import { METHOD_MAP } from '@/lib/contracts';
import { compute } from '@/lib/engine';
import {
  buildMethodsLatex,
  downloadCsv,
  downloadJson,
} from '@/lib/exportUtils';
import { getMethodColor, METHOD_STYLES } from '@/lib/theme';
import { useCalcStore } from '@/store/useCalcStore';

/**
 * Subscribe to `.dark` class mutations on `document.documentElement`.
 * @param {() => void} callback
 * @returns {() => void}
 */
function subscribeTheme(callback) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  });
  return () => observer.disconnect();
}

/** @returns {'light' | 'dark'} */
function getThemeSnapshot() {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

/** @returns {'light' | 'dark'} */
function getServerThemeSnapshot() {
  return 'light';
}

/**
 * Format a numeric value with the selected precision, using scientific notation
 * for very small or very large magnitudes.
 * @param {number | undefined} val
 * @param {number} decimals
 * @returns {string}
 */
function formatNum(val, decimals) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return '—';
  if (val === 0) return (0).toFixed(decimals);
  const abs = Math.abs(val);
  if (abs < 1e-4 || abs >= 1e6) {
    return val.toExponential(Math.max(1, decimals - 1));
  }
  return val.toFixed(decimals);
}

/**
 * Determine confidence badge styling and label from relative error.
 * @param {number | undefined} relError
 * @param {string | undefined} error
 * @returns {{ label: string, className: string }}
 */
function getConfidenceBadge(relError, error) {
  if (error) {
    return {
      label: 'Error',
      className:
        'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30',
    };
  }
  if (typeof relError !== 'number' || !Number.isFinite(relError)) {
    return {
      label: 'N/A',
      className:
        'bg-elevated text-muted border-border-subtle',
    };
  }
  if (relError < 1e-4) {
    return {
      label: 'High',
      className:
        'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    };
  }
  if (relError < 1e-1) {
    return {
      label: 'Moderate',
      className:
        'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    };
  }
  return {
    label: 'Low',
    className:
      'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30',
  };
}

/**
 * Tabular comparison of numerical differentiation results, exact derivative,
 * absolute/relative errors, precision selector, and confidence badges.
 * @returns {import('react').JSX.Element}
 */
export default function ResultsTable() {
  const fn = useCalcStore((s) => s.fn);
  const x = useCalcStore((s) => s.x);
  const h = useCalcStore((s) => s.h);
  const methods = useCalcStore((s) => s.methods);

  const [decimals, setDecimals] = useState(6);
  const [copiedLatex, setCopiedLatex] = useState(false);

  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  const results = useMemo(
    () => methods.map((methodId) => compute(fn, x, h, methodId)),
    [fn, x, h, methods]
  );

  // Identify the method with the lowest absolute error
  const bestMethodId = useMemo(() => {
    let bestId = /** @type {import('@/lib/contracts').MethodId | null} */ (
      null
    );
    let minErr = Infinity;
    for (const res of results) {
      if (
        !res.error &&
        typeof res.absError === 'number' &&
        Number.isFinite(res.absError) &&
        res.absError < minErr
      ) {
        minErr = res.absError;
        bestId = res.method;
      }
    }
    return bestId;
  }, [results]);

  const handleExportCsv = () => {
    const headers = [
      'method',
      'name',
      'x0',
      'h',
      'value',
      'exact',
      'absError',
      'relError',
      'error',
    ];
    const rows = results.map((res) => [
      res.method,
      METHOD_MAP[res.method].name,
      res.x,
      res.h,
      Number.isFinite(res.value) ? res.value : '',
      res.exact ?? '',
      res.absError ?? '',
      res.relError ?? '',
      res.error ?? '',
    ]);
    downloadCsv(headers, rows, 'differentiation-results.csv');
  };

  const handleExportJson = () => {
    downloadJson(
      { fn, x, h, results },
      'differentiation-results.json'
    );
  };

  const handleCopyLatex = async () => {
    const latex = buildMethodsLatex(fn, x, h, results);
    try {
      await navigator.clipboard.writeText(latex);
      setCopiedLatex(true);
      setTimeout(() => setCopiedLatex(false), 2000);
    } catch {
      window.prompt('Copy LaTeX:', latex);
    }
  };

  const firstParseError = results.find(
    (r) => r.error && r.samplePoints.length === 0
  )?.error;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">
          Comparing {methods.length} method{methods.length === 1 ? '' : 's'} at{' '}
          <span className="font-mono text-primary">x0 = {x}</span>,{' '}
          <span className="font-mono text-primary">h = {h}</span>.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-md border border-border-subtle bg-elevated px-2.5 py-1 text-xs">
            <label htmlFor="results-precision" className="text-muted">
              Precision
            </label>
            <select
              id="results-precision"
              value={decimals}
              onChange={(e) => setDecimals(Number(e.target.value))}
              className="bg-transparent font-mono font-medium text-primary focus:outline-none"
            >
              <option value={4}>4 digits</option>
              <option value={6}>6 digits</option>
              <option value={8}>8 digits</option>
              <option value={12}>12 digits</option>
            </select>
          </div>

          <button
            type="button"
            disabled={results.length === 0}
            onClick={handleExportCsv}
            aria-label="Export results table as CSV"
            className="rounded-md border border-border-strong bg-surface px-2 py-1 text-xs font-medium text-primary hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            CSV
          </button>

          <button
            type="button"
            disabled={results.length === 0}
            onClick={handleExportJson}
            aria-label="Export results table as JSON"
            className="rounded-md border border-border-strong bg-surface px-2 py-1 text-xs font-medium text-primary hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            JSON
          </button>

          <button
            type="button"
            disabled={results.length === 0}
            onClick={handleCopyLatex}
            aria-label="Copy substituted LaTeX formulas"
            className="rounded-md border border-border-strong bg-surface px-2.5 py-1 text-xs font-medium text-primary hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {copiedLatex ? 'Copied LaTeX!' : 'Copy LaTeX'}
          </button>
        </div>
      </div>

      {firstParseError && (
        <p
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400"
        >
          Unable to evaluate: {firstParseError}
        </p>
      )}

      {methods.length === 0 ? (
        <div className="rounded-lg border border-border-subtle bg-elevated/50 p-6 text-center text-sm text-muted">
          Select at least one method in the left panel to view numerical
          results.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border-subtle">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border-subtle bg-elevated/80 text-xs font-semibold uppercase tracking-wider text-muted">
                <th className="px-3.5 py-2.5">Method</th>
                <th className="px-3.5 py-2.5 text-right">Value</th>
                <th className="px-3.5 py-2.5 text-right">Exact</th>
                <th className="px-3.5 py-2.5 text-right">Abs. Error</th>
                <th className="px-3.5 py-2.5 text-right">Rel. Error</th>
                <th className="px-3.5 py-2.5 text-center">Confidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {results.map((res) => {
                const meta = METHOD_MAP[res.method];
                const color = getMethodColor(res.method, theme);
                const style = METHOD_STYLES[res.method];
                const isBest = res.method === bestMethodId;
                const badge = getConfidenceBadge(res.relError, res.error);

                return (
                  <tr
                    key={res.method}
                    className={
                      isBest
                        ? 'bg-accent/8'
                        : 'bg-surface hover:bg-elevated/40'
                    }
                  >
                    <td className="px-3.5 py-2.5">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: color }}
                          aria-hidden="true"
                        />
                        <div>
                          <div className="flex items-center gap-1.5 font-medium text-primary">
                            <span>{meta.shortName}</span>
                            {isBest && (
                              <span className="rounded bg-accent/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent">
                                Best
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-[11px] text-muted">
                            {meta.order} &middot; {style.dash}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono text-xs text-primary">
                      {res.error ? 'Error' : formatNum(res.value, decimals)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono text-xs text-secondary">
                      {formatNum(res.exact, decimals)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono text-xs text-primary">
                      {formatNum(res.absError, decimals)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono text-xs text-secondary">
                      {typeof res.relError === 'number' &&
                      Number.isFinite(res.relError)
                        ? `${formatNum(res.relError * 100, Math.min(4, decimals))}%`
                        : '—'}
                    </td>
                    <td className="px-3.5 py-2.5 text-center">
                      <span
                        className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
