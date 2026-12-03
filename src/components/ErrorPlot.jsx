'use client';

import { useMemo, useRef, useSyncExternalStore } from 'react';
import { derivative, parse } from 'mathjs';
import PlotlyChart from './PlotlyChart';
import { METHOD_MAP } from '@/lib/contracts';
import { errorSeries } from '@/lib/engine';
import {
  downloadCsv,
  downloadJson,
  downloadPlotlyImage,
} from '@/lib/exportUtils';
import { getMethodColor, getThemeTokens, METHOD_STYLES } from '@/lib/theme';
import { useCalcStore } from '@/store/useCalcStore';

const MIN_PLOT_ERR = 1e-16;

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
 * Estimate higher-order Taylor truncation bound parameters (C, p) for a method
 * using exact symbolic derivatives f''(x0) or f'''(x0) via math.js.
 *
 * @param {string} fnString
 * @param {number} x0
 * @returns {{ d2: number | null, d3: number | null }}
 */
function estimateHigherDerivatives(fnString, x0) {
  try {
    const node = parse(fnString.trim());
    const d1 = derivative(node, 'x');
    const d2Node = derivative(d1, 'x');
    const d3Node = derivative(d2Node, 'x');

    const raw2 = d2Node.evaluate({ x: x0 });
    const num2 = typeof raw2 === 'number' ? raw2 : Number(raw2);
    const d2 = Number.isFinite(num2) ? Math.abs(num2) : null;

    const raw3 = d3Node.evaluate({ x: x0 });
    const num3 = typeof raw3 === 'number' ? raw3 : Number(raw3);
    const d3 = Number.isFinite(num3) ? Math.abs(num3) : null;

    return { d2, d3 };
  } catch {
    return { d2: null, d3: null };
  }
}

/**
 * Return theoretical truncation bound coefficient C and order p for a method.
 * @param {import('@/lib/contracts').MethodId} methodId
 * @param {{ d2: number | null, d3: number | null }} derivs
 * @returns {{ C: number, p: number } | null}
 */
function getMethodBound(methodId, derivs) {
  if (methodId === 'forward' || methodId === 'backward' || methodId === 'div1') {
    if (derivs.d2 !== null && derivs.d2 > 0) {
      return { C: derivs.d2 / 2, p: 1 };
    }
    return null;
  }
  if (methodId === 'central') {
    if (derivs.d3 !== null && derivs.d3 > 0) {
      return { C: derivs.d3 / 6, p: 2 };
    }
    return null;
  }
  if (methodId === 'div2') {
    if (derivs.d3 !== null && derivs.d3 > 0) {
      return { C: derivs.d3 / 3, p: 2 };
    }
    return null;
  }
  return null;
}

/**
 * Log-log plot of absolute error vs. step size h (1e-1 to 1e-14),
 * showing O(h) and O(h^2) reference slopes and the recommended step size.
 * @returns {import('react').JSX.Element}
 */
export default function ErrorPlot() {
  const fn = useCalcStore((s) => s.fn);
  const x = useCalcStore((s) => s.x);
  const methods = useCalcStore((s) => s.methods);

  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );
  const tokens = getThemeTokens(theme);
  const graphDivRef = useRef(/** @type {HTMLElement | null} */ (null));

  const { traces, recommended, hasData, rawSeriesByMethod } = useMemo(() => {
    /** @type {Record<string, unknown>[]} */
    const list = [];
    /** @type {Record<string, import('@/lib/contracts').ErrorSeriesPoint[]>} */
    const seriesMap = {};
    let bestH = /** @type {number | null} */ (null);
    let bestErr = Infinity;
    let bestMethod = /** @type {import('@/lib/contracts').MethodId | null} */ (
      null
    );
    let anchorErr = 0;
    const higherDerivs = estimateHigherDerivatives(fn, x);

    for (const methodId of methods) {
      const series = errorSeries(fn, x, methodId);
      if (series.length === 0) continue;
      seriesMap[methodId] = series;

      const meta = METHOD_MAP[methodId];
      const style = METHOD_STYLES[methodId];
      const color = getMethodColor(methodId, theme);

      const hs = [];
      const errs = [];

      for (const pt of series) {
        hs.push(pt.h);
        const clampedErr = Math.max(MIN_PLOT_ERR, pt.absError);
        errs.push(clampedErr);

        if (pt.absError < bestErr) {
          bestErr = pt.absError;
          bestH = pt.h;
          bestMethod = methodId;
        }
      }

      if (errs[0] > anchorErr) {
        anchorErr = errs[0];
      }

      list.push({
        type: 'scatter',
        mode: 'lines+markers',
        name: `${meta.shortName} (${meta.order})`,
        x: hs,
        y: errs,
        line: {
          color,
          width: 2,
          dash: style.dash,
        },
        marker: {
          color,
          size: 4,
        },
        hovertemplate: `${meta.shortName}<br>h = %{x:.3e}<br>|err| = %{y:.3e}<extra></extra>`,
      });

      // Theoretical Taylor truncation bound C * h^p for this method
      const bound = getMethodBound(methodId, higherDerivs);
      if (bound) {
        const boundHs = [];
        const boundErrs = [];
        for (const hVal of hs) {
          const val = bound.C * Math.pow(hVal, bound.p);
          if (val >= MIN_PLOT_ERR) {
            boundHs.push(hVal);
            boundErrs.push(val);
          }
        }
        if (boundHs.length >= 2) {
          list.push({
            type: 'scatter',
            mode: 'lines',
            name: `${meta.shortName} bound (${bound.C.toExponential(1)}·h^${bound.p})`,
            x: boundHs,
            y: boundErrs,
            opacity: 0.6,
            line: {
              color,
              width: 1.5,
              dash: 'dot',
            },
            hovertemplate: `${meta.shortName} bound<br>C·h^${bound.p} = %{y:.3e}<extra></extra>`,
          });
        }
      }
    }

    const validData = list.length > 0;

    // Add dashed reference lines of slope 1 (O(h)) and slope 2 (O(h^2))
    if (validData) {
      const refH = [1e-6, 1e-1];
      const topAnchor = anchorErr > 0 ? anchorErr : 1e-1;
      // Scale C1 and C2 so the reference lines sit cleanly near the truncation region
      const c1 = topAnchor / 1e-1;
      const c2 = (topAnchor * 0.25) / 1e-2;

      list.push({
        type: 'scatter',
        mode: 'lines',
        name: 'O(h) slope 1',
        x: refH,
        y: refH.map((hVal) => Math.max(MIN_PLOT_ERR, c1 * hVal)),
        line: {
          color: tokens.textMuted,
          width: 1.5,
          dash: 'dash',
        },
        hoverinfo: 'name',
      });

      list.push({
        type: 'scatter',
        mode: 'lines',
        name: 'O(h²) slope 2',
        x: refH,
        y: refH.map((hVal) => Math.max(MIN_PLOT_ERR, c2 * hVal * hVal)),
        line: {
          color: tokens.textSecondary,
          width: 1.5,
          dash: 'dot',
        },
        hoverinfo: 'name',
      });
    }

    return {
      traces: list,
      recommended:
        bestH !== null && bestMethod !== null
          ? { h: bestH, absError: bestErr, method: bestMethod }
          : null,
      hasData: validData,
      rawSeriesByMethod: seriesMap,
    };
  }, [fn, x, methods, theme, tokens]);

  const layout = useMemo(() => {
    /** @type {Record<string, unknown>[]} */
    const shapes = [];
    /** @type {Record<string, unknown>[]} */
    const annotations = [];

    if (recommended) {
      shapes.push({
        type: 'line',
        x0: recommended.h,
        x1: recommended.h,
        y0: 0,
        y1: 1,
        xref: 'x',
        yref: 'paper',
        line: {
          color: tokens.accentPrimary,
          width: 1.75,
          dash: 'dash',
        },
      });

      annotations.push({
        x: Math.log10(recommended.h),
        y: 1,
        xref: 'x',
        yref: 'paper',
        text: `Recommended h* ≈ ${recommended.h.toExponential(1)}`,
        showarrow: false,
        yanchor: 'bottom',
        font: {
          size: 11,
          color: tokens.accentPrimary,
        },
        bgcolor: tokens.plotBg,
      });
    }

    return {
      autosize: true,
      height: 340,
      margin: { l: 64, r: 20, t: 32, b: 52 },
      paper_bgcolor: tokens.plotBg,
      plot_bgcolor: tokens.plotBg,
      font: {
        color: tokens.textSecondary,
        size: 12,
      },
      xaxis: {
        title: { text: 'Step size h (log)' },
        type: 'log',
        gridcolor: tokens.plotGrid,
        linecolor: tokens.plotAxis,
        exponentformat: 'e',
      },
      yaxis: {
        title: { text: 'Absolute error |err| (log)' },
        type: 'log',
        gridcolor: tokens.plotGrid,
        linecolor: tokens.plotAxis,
        exponentformat: 'e',
      },
      legend: {
        orientation: 'h',
        y: -0.24,
        x: 0,
      },
      shapes,
      annotations,
      hovermode: 'closest',
    };
  }, [recommended, tokens]);

  const handleExportCsv = () => {
    const headers = ['method', 'h', 'absError'];
    /** @type {Array<Array<unknown>>} */
    const rows = [];
    for (const [methodId, pts] of Object.entries(rawSeriesByMethod)) {
      for (const pt of pts) {
        rows.push([methodId, pt.h, pt.absError]);
      }
    }
    downloadCsv(headers, rows, 'error-series.csv');
  };

  const handleExportJson = () => {
    downloadJson(
      { fn, x, recommended, series: rawSeriesByMethod },
      'error-series.json'
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted">
          Log-log convergence from <span className="font-mono">h = 1e-1</span>{' '}
          to <span className="font-mono">1e-14</span> (truncation vs. round-off
          V-curve).
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {recommended && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-accent/30 bg-accent/10 px-2.5 py-1 font-mono text-xs font-medium text-accent">
              Recommended h*: {recommended.h.toExponential(2)} (
              {METHOD_MAP[recommended.method].shortName})
            </span>
          )}

          <button
            type="button"
            disabled={!hasData}
            onClick={() =>
              downloadPlotlyImage(graphDivRef.current, 'png', 'error-plot')
            }
            aria-label="Export error plot as PNG"
            className="rounded-md border border-border-strong bg-surface px-2 py-1 text-xs font-medium text-primary hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            PNG
          </button>

          <button
            type="button"
            disabled={!hasData}
            onClick={() =>
              downloadPlotlyImage(graphDivRef.current, 'svg', 'error-plot')
            }
            aria-label="Export error plot as SVG"
            className="rounded-md border border-border-strong bg-surface px-2 py-1 text-xs font-medium text-primary hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            SVG
          </button>

          <button
            type="button"
            disabled={!hasData}
            onClick={handleExportCsv}
            aria-label="Export error series as CSV"
            className="rounded-md border border-border-strong bg-surface px-2 py-1 text-xs font-medium text-primary hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            CSV
          </button>

          <button
            type="button"
            disabled={!hasData}
            onClick={handleExportJson}
            aria-label="Export error series as JSON"
            className="rounded-md border border-border-strong bg-surface px-2 py-1 text-xs font-medium text-primary hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            JSON
          </button>
        </div>
      </div>

      {!hasData ? (
        <div className="flex h-[340px] items-center justify-center rounded-lg border border-border-subtle bg-elevated/50 p-6 text-center text-sm text-muted">
          {methods.length === 0
            ? 'Select at least one method to view the error convergence plot.'
            : 'Exact symbolic derivative is unavailable or function is invalid, so error series cannot be plotted.'}
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border-subtle">
          <PlotlyChart
            data={traces}
            layout={layout}
            config={{
              responsive: true,
              displaylogo: false,
              modeBarButtonsToRemove: ['lasso2d', 'select2d'],
            }}
            useResizeHandler
            style={{ width: '100%', height: '340px' }}
            onInitialized={(_, gd) => {
              graphDivRef.current = gd;
            }}
            onUpdate={(_, gd) => {
              graphDivRef.current = gd;
            }}
          />
        </div>
      )}
    </div>
  );
}
