'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import { parse } from 'mathjs';
import PlotlyChart from './PlotlyChart';
import { METHOD_MAP } from '@/lib/contracts';
import { compute } from '@/lib/mock/compute';
import { getMethodColor, getThemeTokens, METHOD_STYLES } from '@/lib/theme';
import { useCalcStore } from '@/store/useCalcStore';

const SAMPLE_COUNT = 600;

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

/**
 * @returns {'light' | 'dark'}
 */
function getThemeSnapshot() {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

/**
 * @returns {'light' | 'dark'}
 */
function getServerThemeSnapshot() {
  return 'light';
}

/**
 * Interactive Plotly visualization of f(x), the selected evaluation point x0,
 * and the stencil sample points for each active differentiation method.
 * @returns {import('react').JSX.Element}
 */
export default function FunctionPlot() {
  const fn = useCalcStore((s) => s.fn);
  const x = useCalcStore((s) => s.x);
  const h = useCalcStore((s) => s.h);
  const methods = useCalcStore((s) => s.methods);
  const setX = useCalcStore((s) => s.setX);

  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );
  const tokens = getThemeTokens(theme);

  // Null means follow default range centered on x; tuple means user zoomed/panned.
  const [customRange, setCustomRange] = useState(
    /** @type {[number, number] | null} */ (null)
  );

  const defaultSpan = Math.max(5, 4 * h);
  const activeRange = useMemo(
    () => customRange ?? [x - defaultSpan, x + defaultSpan],
    [customRange, x, defaultSpan]
  );

  // Sample f(x) at ~600 points over the visible x-range
  const curveData = useMemo(() => {
    const trimmed = fn.trim();
    if (!trimmed) {
      return {
        xs: /** @type {number[]} */ ([]),
        ys: /** @type {(number | null)[]} */ ([]),
        invalidCount: 0,
        parseError: 'Enter a function f(x) to plot.',
      };
    }

    let compiled;
    try {
      compiled = parse(trimmed).compile();
    } catch (err) {
      return {
        xs: /** @type {number[]} */ ([]),
        ys: /** @type {(number | null)[]} */ ([]),
        invalidCount: 0,
        parseError:
          err instanceof Error ? err.message : 'Invalid function expression.',
      };
    }

    const [xMin, xMax] = activeRange;
    const step = (xMax - xMin) / (SAMPLE_COUNT - 1);
    /** @type {number[]} */
    const xs = [];
    /** @type {(number | null)[]} */
    const ys = [];
    let invalidCount = 0;

    for (let i = 0; i < SAMPLE_COUNT; i += 1) {
      const xi = xMin + i * step;
      xs.push(xi);
      try {
        const raw = compiled.evaluate({ x: xi });
        const num = typeof raw === 'number' ? raw : Number(raw);
        if (Number.isFinite(num)) {
          ys.push(num);
        } else {
          ys.push(null);
          invalidCount += 1;
        }
      } catch {
        ys.push(null);
        invalidCount += 1;
      }
    }

    return { xs, ys, invalidCount, parseError: null };
  }, [fn, activeRange]);

  // Compute stencil sample points for each selected method
  const methodResults = useMemo(() => {
    if (curveData.parseError) return [];
    return methods.map((methodId) => compute(fn, x, h, methodId));
  }, [fn, x, h, methods, curveData.parseError]);

  const traces = useMemo(() => {
    /** @type {Record<string, unknown>[]} */
    const list = [];

    if (!curveData.parseError && curveData.xs.length > 0) {
      list.push({
        type: 'scatter',
        mode: 'lines',
        name: `f(x) = ${fn.trim()}`,
        x: curveData.xs,
        y: curveData.ys,
        connectgaps: false,
        line: {
          color: tokens.textPrimary,
          width: 2,
        },
        hovertemplate: 'x = %{x:.5g}<br>f(x) = %{y:.5g}<extra>f(x)</extra>',
      });
    }

    for (const res of methodResults) {
      if (res.samplePoints.length === 0) continue;
      const meta = METHOD_MAP[res.method];
      const style = METHOD_STYLES[res.method];
      const color = getMethodColor(res.method, theme);

      list.push({
        type: 'scatter',
        mode: 'markers',
        name: `${meta.shortName} stencil`,
        x: res.samplePoints.map((pt) => pt.x),
        y: res.samplePoints.map((pt) => pt.y),
        text: res.samplePoints.map((pt) =>
          pt.label ? `${meta.shortName}: ${pt.label}` : meta.shortName
        ),
        marker: {
          color,
          size: 9,
          symbol: style.markerSymbol,
          line: {
            width: 1.5,
            color: tokens.bgSurface,
          },
        },
        hovertemplate:
          '%{text}<br>x = %{x:.6g}<br>f(x) = %{y:.6g}<extra></extra>',
      });
    }

    return list;
  }, [curveData, fn, methodResults, theme, tokens]);

  const layout = useMemo(
    () => ({
      autosize: true,
      height: 380,
      margin: { l: 54, r: 20, t: 24, b: 46 },
      paper_bgcolor: tokens.plotBg,
      plot_bgcolor: tokens.plotBg,
      font: {
        color: tokens.textSecondary,
        size: 12,
      },
      xaxis: {
        title: { text: 'x' },
        range: activeRange,
        gridcolor: tokens.plotGrid,
        zerolinecolor: tokens.plotZero,
        linecolor: tokens.plotAxis,
      },
      yaxis: {
        title: { text: 'f(x)' },
        gridcolor: tokens.plotGrid,
        zerolinecolor: tokens.plotZero,
        linecolor: tokens.plotAxis,
      },
      shapes: [
        {
          type: 'line',
          x0: x,
          x1: x,
          y0: 0,
          y1: 1,
          xref: 'x',
          yref: 'paper',
          line: {
            color: tokens.textMuted,
            width: 1.5,
            dash: 'dot',
          },
        },
      ],
      legend: {
        orientation: 'h',
        y: -0.2,
        x: 0,
      },
      hovermode: 'closest',
    }),
    [activeRange, tokens, x]
  );

  /**
   * Resample f(x) when the user zooms, pans, or resets the plot axes.
   * @param {Record<string, unknown>} eventData
   */
  const handleRelayout = (eventData) => {
    if (!eventData) return;

    if (eventData['xaxis.autorange'] === true) {
      setCustomRange(null);
      return;
    }

    const r0 = eventData['xaxis.range[0]'];
    const r1 = eventData['xaxis.range[1]'];
    if (typeof r0 === 'number' && typeof r1 === 'number' && r1 > r0) {
      setCustomRange([r0, r1]);
      return;
    }

    const rangeArr = eventData['xaxis.range'];
    if (
      Array.isArray(rangeArr) &&
      rangeArr.length === 2 &&
      typeof rangeArr[0] === 'number' &&
      typeof rangeArr[1] === 'number' &&
      rangeArr[1] > rangeArr[0]
    ) {
      setCustomRange([rangeArr[0], rangeArr[1]]);
    }
  };

  /**
   * Set evaluation point x0 when clicking on the plot.
   * @param {{ points?: Array<{ x?: unknown }> }} eventData
   */
  const handleClick = (eventData) => {
    const clickedX = eventData?.points?.[0]?.x;
    if (typeof clickedX === 'number' && Number.isFinite(clickedX)) {
      setX(Number(clickedX.toPrecision(5)));
    }
  };

  const methodErrors = methodResults.filter((r) => r.error);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-base font-semibold text-primary">
            Function &amp; Stencil Plot
          </h1>
          <p className="text-xs text-muted">
            Click anywhere on the curve to move x<sub>0</sub>, or drag to zoom
            and pan.
          </p>
        </div>

        {customRange !== null && (
          <button
            type="button"
            onClick={() => setCustomRange(null)}
            className="rounded-md border border-border-strong bg-elevated px-2.5 py-1 text-xs font-medium text-primary hover:bg-muted-bg"
          >
            Reset view
          </button>
        )}
      </div>

      {curveData.parseError ? (
        <div className="flex h-[380px] items-center justify-center rounded-lg border border-red-500/30 bg-red-500/5 p-6 text-center text-sm text-red-600 dark:text-red-400">
          {curveData.parseError}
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
            style={{ width: '100%', height: '380px' }}
            onRelayout={handleRelayout}
            onClick={handleClick}
          />
        </div>
      )}

      {!curveData.parseError && curveData.invalidCount > 0 && (
        <p
          role="status"
          className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300"
        >
          Warning: f(x) produced undefined or non-finite values at{' '}
          {curveData.invalidCount} of {SAMPLE_COUNT} sampled points in this
          range (shown as gaps).
        </p>
      )}

      {methodErrors.length > 0 && (
        <p
          role="status"
          className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300"
        >
          Stencil warning:{' '}
          {methodErrors
            .map((r) => `${METHOD_MAP[r.method].shortName}: ${r.error}`)
            .join(' | ')}
        </p>
      )}
    </div>
  );
}
