'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { derivative, parse } from 'mathjs';
import PlotlyChart from './PlotlyChart';
import AnimationControls from './AnimationControls';
import { METHOD_MAP } from '@/lib/contracts';
import { compute } from '@/lib/engine';
import { getMethodColor, getThemeTokens, METHOD_STYLES } from '@/lib/theme';
import { downloadPlotlyImage } from '@/lib/exportUtils';
import { useCalcStore } from '@/store/useCalcStore';

const SAMPLE_COUNT = 600;
const PARABOLA_SAMPLES = 45;

/**
 * Map Plotly dash names to SVG stroke-dasharray values for the interactive legend.
 * @type {Record<string, string | undefined>}
 */
const DASH_ARRAY_MAP = {
  solid: undefined,
  dash: '6,3',
  dot: '2,3',
  dashdot: '6,2,2,2',
  longdash: '10,3',
};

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
 * Format the live HUD text showing current step size h and error.
 * @param {number} stepH
 * @param {import('@/lib/contracts').DiffResult[]} results
 * @returns {string}
 */
function formatHudText(stepH, results) {
  const hLabel = stepH >= 1e-4 ? stepH.toPrecision(4) : stepH.toExponential(2);
  const firstWithErr = results.find(
    (r) => typeof r.absError === 'number' && Number.isFinite(r.absError)
  );
  if (firstWithErr && typeof firstWithErr.absError === 'number') {
    const meta = METHOD_MAP[firstWithErr.method];
    return `h = ${hLabel} | ${meta.shortName} |err| = ${firstWithErr.absError.toExponential(2)}`;
  }
  return `h = ${hLabel}`;
}

/**
 * Build the complete Plotly traces array for f(x), exact tangent, secant/parabola
 * overlays, and stencil sample markers.
 *
 * @param {{
 *   curveData: {
 *     xs: number[],
 *     ys: (number | null)[],
 *     y0: number | null,
 *     exactSlope: number | null,
 *     parseError: string | null,
 *   },
 *   fn: string,
 *   methodResults: import('@/lib/contracts').DiffResult[],
 *   theme: 'light' | 'dark',
 *   tokens: import('@/lib/theme').ThemeTokens,
 *   lineWidth: number,
 *   activeRange: [number, number],
 *   stepH: number,
 *   x: number,
 *   showComparisonOverlay: boolean,
 *   showSampleMarkers: boolean,
 *   hiddenOverlayMethods: import('@/lib/contracts').MethodId[],
 * }} params
 * @returns {Record<string, unknown>[]}
 */
function buildTraces({
  curveData,
  fn,
  methodResults,
  theme,
  tokens,
  lineWidth,
  activeRange,
  stepH,
  x,
  showComparisonOverlay,
  showSampleMarkers,
  hiddenOverlayMethods,
}) {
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
        width: lineWidth,
      },
      hovertemplate: 'x = %{x:.5g}<br>f(x) = %{y:.5g}<extra>f(x)</extra>',
    });
  }

  const halfSpan = Math.max(
    stepH * 1.5,
    (activeRange[1] - activeRange[0]) * 0.22
  );

  // True tangent line (thick neutral line) when comparison overlay is active
  if (
    showComparisonOverlay &&
    curveData.y0 !== null &&
    curveData.exactSlope !== null
  ) {
    const xLeft = x - halfSpan;
    const xRight = x + halfSpan;
    const yLeft = curveData.y0 + curveData.exactSlope * (xLeft - x);
    const yRight = curveData.y0 + curveData.exactSlope * (xRight - x);

    list.push({
      type: 'scatter',
      mode: 'lines',
      name: 'Exact tangent',
      x: [xLeft, xRight],
      y: [yLeft, yRight],
      line: {
        color: tokens.textSecondary,
        width: lineWidth + 1.5,
        dash: 'solid',
      },
      hovertemplate: `Exact tangent (slope = ${curveData.exactSlope.toPrecision(
        6
      )})<br>x = %{x:.5g}<br>y = %{y:.5g}<extra></extra>`,
    });
  }

  for (const res of methodResults) {
    if (hiddenOverlayMethods.includes(res.method)) continue;

    const meta = METHOD_MAP[res.method];
    const style = METHOD_STYLES[res.method];
    const color = getMethodColor(res.method, theme);

    if (showComparisonOverlay && !res.error && Number.isFinite(res.value)) {
      if (res.method === 'div2' && res.samplePoints.length === 3) {
        const [p0, p1, p2] = res.samplePoints;
        const d01 = (p1.y - p0.y) / (p1.x - p0.x);
        const d12 = (p2.y - p1.y) / (p2.x - p1.x);
        const d012 = (d12 - d01) / (p2.x - p0.x);

        const pMin = p0.x - 0.3 * stepH;
        const pMax = p2.x + 0.3 * stepH;
        const pStep = (pMax - pMin) / (PARABOLA_SAMPLES - 1);
        const px = [];
        const py = [];
        for (let i = 0; i < PARABOLA_SAMPLES; i += 1) {
          const t = pMin + i * pStep;
          px.push(t);
          py.push(p0.y + d01 * (t - p0.x) + d012 * (t - p0.x) * (t - p1.x));
        }

        list.push({
          type: 'scatter',
          mode: 'lines',
          name: `${meta.shortName} P2(x) parabola`,
          x: px,
          y: py,
          line: {
            color,
            width: lineWidth,
            dash: style.dash,
          },
          hovertemplate: `${meta.shortName} P2(x) (slope at x0 = ${res.value.toPrecision(
            6
          )})<br>x = %{x:.5g}<br>P2(x) = %{y:.5g}<extra></extra>`,
        });
      } else if (curveData.y0 !== null) {
        const xLeft = x - halfSpan;
        const xRight = x + halfSpan;
        const yLeft = curveData.y0 + res.value * (xLeft - x);
        const yRight = curveData.y0 + res.value * (xRight - x);

        list.push({
          type: 'scatter',
          mode: 'lines',
          name: `${meta.shortName} line`,
          x: [xLeft, xRight],
          y: [yLeft, yRight],
          line: {
            color,
            width: lineWidth,
            dash: style.dash,
          },
          hovertemplate: `${meta.shortName} (slope = ${res.value.toPrecision(
            6
          )})<br>x = %{x:.5g}<br>y = %{y:.5g}<extra></extra>`,
        });
      }
    }

    if (showSampleMarkers && res.samplePoints.length > 0) {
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
  }

  return list;
}

/**
 * Interactive Plotly visualization of f(x), the selected evaluation point x0,
 * secant/derivative overlays, exact tangent, 3-point div2 parabola, and
 * rAF-driven convergence animation.
 *
 * When `demoConfig` is provided, the component runs with isolated local state
 * (used in Tutorial walkthrough steps) instead of reading/mutating the global store.
 *
 * @param {{
 *   demoConfig?: {
 *     fn: string,
 *     x: number,
 *     h: number,
 *     methods: import('@/lib/contracts').MethodId[],
 *     height?: number,
 *   }
 * }} [props]
 * @returns {import('react').JSX.Element}
 */
export default function FunctionPlot({ demoConfig } = {}) {
  const isDemo = Boolean(demoConfig);
  const plotHeight = demoConfig?.height ?? 380;

  const storeFn = useCalcStore((s) => s.fn);
  const storeX = useCalcStore((s) => s.x);
  const storeH = useCalcStore((s) => s.h);
  const storeMethods = useCalcStore((s) => s.methods);
  const storeSetX = useCalcStore((s) => s.setX);

  const [demoX, setDemoX] = useState(demoConfig?.x ?? 1);
  const [demoH, setDemoH] = useState(demoConfig?.h ?? 0.5);

  const fn = demoConfig ? demoConfig.fn : storeFn;
  const x = demoConfig ? demoX : storeX;
  const h = demoConfig ? demoH : storeH;
  const methods = demoConfig ? demoConfig.methods : storeMethods;
  const setX = demoConfig ? setDemoX : storeSetX;

  const storeShowOverlay = useCalcStore((s) => s.showComparisonOverlay);
  const storeShowMarkers = useCalcStore((s) => s.showSampleMarkers);
  const storeShowGrid = useCalcStore((s) => s.showGrid);
  const storeLineWidth = useCalcStore((s) => s.lineWidth);
  const storeHiddenMethods = useCalcStore((s) => s.hiddenOverlayMethods);

  const showComparisonOverlay = isDemo ? true : storeShowOverlay;
  const showSampleMarkers = isDemo ? true : storeShowMarkers;
  const showGrid = isDemo ? true : storeShowGrid;
  const lineWidth = isDemo ? 2 : storeLineWidth;
  const hiddenOverlayMethods = useMemo(
    () => (isDemo ? [] : storeHiddenMethods),
    [isDemo, storeHiddenMethods]
  );

  const setShowComparisonOverlay = useCalcStore(
    (s) => s.setShowComparisonOverlay
  );
  const setShowSampleMarkers = useCalcStore((s) => s.setShowSampleMarkers);
  const setShowGrid = useCalcStore((s) => s.setShowGrid);
  const setLineWidth = useCalcStore((s) => s.setLineWidth);
  const toggleOverlayMethod = useCalcStore((s) => s.toggleOverlayMethod);

  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );
  const tokens = getThemeTokens(theme);

  const [customRange, setCustomRange] = useState(
    /** @type {[number, number] | null} */ (null)
  );

  // Refs for imperative 60fps Plotly.react updates without React re-renders
  const graphDivRef = useRef(/** @type {HTMLElement | null} */ (null));
  const plotlyRef = useRef(/** @type {{ react: Function } | null} */ (null));
  const hudRef = useRef(/** @type {HTMLDivElement | null} */ (null));

  useEffect(() => {
    let active = true;
    import('plotly.js-cartesian-dist-min').then((mod) => {
      if (active) {
        plotlyRef.current = /** @type {{ react: Function }} */ (mod.default);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const defaultSpan = Math.max(5, 4 * h);
  const activeRange = useMemo(
    () => customRange ?? [x - defaultSpan, x + defaultSpan],
    [customRange, x, defaultSpan]
  );

  const curveData = useMemo(() => {
    const trimmed = fn.trim();
    if (!trimmed) {
      return {
        xs: /** @type {number[]} */ ([]),
        ys: /** @type {(number | null)[]} */ ([]),
        y0: /** @type {number | null} */ (null),
        exactSlope: /** @type {number | null} */ (null),
        invalidCount: 0,
        parseError: 'Enter a function f(x) to plot.',
      };
    }

    let node;
    let compiled;
    try {
      node = parse(trimmed);
      compiled = node.compile();
    } catch (err) {
      return {
        xs: /** @type {number[]} */ ([]),
        ys: /** @type {(number | null)[]} */ ([]),
        y0: /** @type {number | null} */ (null),
        exactSlope: /** @type {number | null} */ (null),
        invalidCount: 0,
        parseError:
          err instanceof Error ? err.message : 'Invalid function expression.',
      };
    }

    let y0 = /** @type {number | null} */ (null);
    try {
      const rawY0 = compiled.evaluate({ x });
      const numY0 = typeof rawY0 === 'number' ? rawY0 : Number(rawY0);
      if (Number.isFinite(numY0)) y0 = numY0;
    } catch {
      y0 = null;
    }

    let exactSlope = /** @type {number | null} */ (null);
    try {
      const derivNode = derivative(node, 'x');
      const rawSlope = derivNode.evaluate({ x });
      const numSlope =
        typeof rawSlope === 'number' ? rawSlope : Number(rawSlope);
      if (Number.isFinite(numSlope)) exactSlope = numSlope;
    } catch {
      exactSlope = null;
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

    return { xs, ys, y0, exactSlope, invalidCount, parseError: null };
  }, [fn, x, activeRange]);

  const methodResults = useMemo(() => {
    if (curveData.parseError) return [];
    return methods.map((methodId) => compute(fn, x, h, methodId));
  }, [fn, x, h, methods, curveData.parseError]);

  const traces = useMemo(
    () =>
      buildTraces({
        curveData,
        fn,
        methodResults,
        theme,
        tokens,
        lineWidth,
        activeRange,
        stepH: h,
        x,
        showComparisonOverlay,
        showSampleMarkers,
        hiddenOverlayMethods,
      }),
    [
      curveData,
      fn,
      methodResults,
      theme,
      tokens,
      lineWidth,
      activeRange,
      h,
      x,
      showComparisonOverlay,
      showSampleMarkers,
      hiddenOverlayMethods,
    ]
  );

  const layout = useMemo(
    () => ({
      autosize: true,
      height: plotHeight,
      margin: { l: 54, r: 20, t: 20, b: 44 },
      paper_bgcolor: tokens.plotBg,
      plot_bgcolor: tokens.plotBg,
      font: {
        color: tokens.textSecondary,
        size: 12,
      },
      showlegend: false,
      xaxis: {
        title: { text: 'x' },
        range: activeRange,
        showgrid: showGrid,
        gridcolor: tokens.plotGrid,
        zerolinecolor: tokens.plotZero,
        linecolor: tokens.plotAxis,
      },
      yaxis: {
        title: { text: 'f(x)' },
        showgrid: showGrid,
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
      hovermode: 'closest',
    }),
    [activeRange, plotHeight, showGrid, tokens, x]
  );

  // Imperative frame update for 60fps convergence animation without React re-renders
  const handleAnimFrame = useCallback(
    (animatedH) => {
      if (curveData.parseError) return;
      const frameResults = methods.map((methodId) =>
        compute(fn, x, animatedH, methodId)
      );

      if (hudRef.current) {
        hudRef.current.textContent = formatHudText(animatedH, frameResults);
      }

      if (graphDivRef.current && plotlyRef.current) {
        const nextTraces = buildTraces({
          curveData,
          fn,
          methodResults: frameResults,
          theme,
          tokens,
          lineWidth,
          activeRange,
          stepH: animatedH,
          x,
          showComparisonOverlay,
          showSampleMarkers,
          hiddenOverlayMethods,
        });
        plotlyRef.current.react(graphDivRef.current, nextTraces, layout);
      }
    },
    [
      curveData,
      methods,
      fn,
      x,
      theme,
      tokens,
      lineWidth,
      activeRange,
      showComparisonOverlay,
      showSampleMarkers,
      hiddenOverlayMethods,
      layout,
    ]
  );

  const handleAnimReset = useCallback(() => {
    if (hudRef.current) {
      hudRef.current.textContent = formatHudText(h, methodResults);
    }
    if (graphDivRef.current && plotlyRef.current) {
      plotlyRef.current.react(graphDivRef.current, traces, layout);
    }
  }, [h, methodResults, traces, layout]);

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
  const showDiv2Note =
    showComparisonOverlay &&
    methods.includes('div2') &&
    !hiddenOverlayMethods.includes('div2');

  return (
    <div className="space-y-3">
      {/* Header & Style Controls (or compact local h slider in demo mode) */}
      {isDemo ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-elevated/60 px-3 py-2">
          <div className="flex items-center gap-2 text-xs text-secondary">
            <span className="font-mono font-medium text-primary">
              f(x) = {fn}
            </span>
            <span>&middot;</span>
            <span className="font-mono">x0 = {x}</span>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="demo-h-slider"
              className="text-xs font-medium text-muted"
            >
              Step h
            </label>
            <input
              id="demo-h-slider"
              type="range"
              min={0.05}
              max={1.2}
              step={0.05}
              value={h}
              onChange={(e) => setDemoH(Number(e.target.value))}
              className="w-28 cursor-pointer accent-[var(--accent-primary)]"
            />
            <span className="w-12 text-right font-mono text-xs text-primary">
              {h.toFixed(2)}
            </span>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-semibold text-primary">
              Function &amp; Stencil Plot
            </h1>
            <p className="text-xs text-muted">
              Click anywhere on the curve to move x<sub>0</sub>, or drag to zoom
              and pan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border-subtle bg-elevated px-2.5 py-1 text-xs font-medium text-primary">
              <input
                type="checkbox"
                checked={showComparisonOverlay}
                onChange={(e) => setShowComparisonOverlay(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-[var(--accent-primary)]"
              />
              Comparison overlay
            </label>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border-subtle bg-elevated px-2.5 py-1 text-xs font-medium text-primary">
              <input
                type="checkbox"
                checked={showSampleMarkers}
                onChange={(e) => setShowSampleMarkers(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-[var(--accent-primary)]"
              />
              Markers
            </label>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border-subtle bg-elevated px-2.5 py-1 text-xs font-medium text-primary">
              <input
                type="checkbox"
                checked={showGrid}
                onChange={(e) => setShowGrid(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-[var(--accent-primary)]"
              />
              Grid
            </label>

            <div className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-elevated px-2.5 py-1 text-xs text-primary">
              <label htmlFor="plot-line-width" className="text-muted">
                Width
              </label>
              <select
                id="plot-line-width"
                value={lineWidth}
                onChange={(e) => setLineWidth(Number(e.target.value))}
                className="bg-transparent font-mono text-xs font-medium text-primary focus:outline-none"
              >
                <option value={1.5}>1.5px</option>
                <option value={2}>2px</option>
                <option value={3}>3px</option>
                <option value={4}>4px</option>
              </select>
            </div>

            {customRange !== null && (
              <button
                type="button"
                onClick={() => setCustomRange(null)}
                className="rounded-md border border-border-strong bg-elevated px-2.5 py-1 text-xs font-medium text-primary hover:bg-muted-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                Reset view
              </button>
            )}

            <button
              type="button"
              disabled={Boolean(curveData.parseError)}
              onClick={() =>
                downloadPlotlyImage(graphDivRef.current, 'png', 'function-plot')
              }
              aria-label="Export function plot as PNG"
              className="rounded-md border border-border-strong bg-surface px-2 py-1 text-xs font-medium text-primary hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              PNG
            </button>

            <button
              type="button"
              disabled={Boolean(curveData.parseError)}
              onClick={() =>
                downloadPlotlyImage(graphDivRef.current, 'svg', 'function-plot')
              }
              aria-label="Export function plot as SVG"
              className="rounded-md border border-border-strong bg-surface px-2 py-1 text-xs font-medium text-primary hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              SVG
            </button>
          </div>
        </div>
      )}

      {/* Main Plotly Canvas + Live HUD Overlay */}
      {curveData.parseError ? (
        <div
          style={{ height: `${plotHeight}px` }}
          className="flex items-center justify-center rounded-lg border border-red-500/30 bg-red-500/5 p-6 text-center text-sm text-red-600 dark:text-red-400"
        >
          {curveData.parseError}
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-lg border border-border-subtle">
          <div
            ref={hudRef}
            aria-live="off"
            className="pointer-events-none absolute top-2.5 left-14 z-10 rounded-md border border-border-subtle bg-surface/90 px-2.5 py-1 font-mono text-xs text-primary shadow-xs backdrop-blur-xs"
          >
            {formatHudText(h, methodResults)}
          </div>

          <PlotlyChart
            data={traces}
            layout={layout}
            config={{
              responsive: true,
              displaylogo: false,
              modeBarButtonsToRemove: ['lasso2d', 'select2d'],
            }}
            useResizeHandler
            style={{ width: '100%', height: `${plotHeight}px` }}
            onInitialized={(_, gd) => {
              graphDivRef.current = gd;
            }}
            onUpdate={(_, gd) => {
              graphDivRef.current = gd;
            }}
            onRelayout={handleRelayout}
            onClick={handleClick}
          />
        </div>
      )}

      {/* Convergence Animation Controller (main calculator only) */}
      {!isDemo && (
        <AnimationControls
          targetH={h}
          disabled={Boolean(curveData.parseError)}
          onFrame={handleAnimFrame}
          onReset={handleAnimReset}
        />
      )}

      {/* Interactive Legend (toggle on/off per method + exact tangent indicator) */}
      <div
        aria-label="Plot legend"
        className="flex flex-wrap items-center gap-2 rounded-lg border border-border-subtle bg-elevated/60 px-3 py-2"
      >
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
          Legend:
        </span>

        {showComparisonOverlay && curveData.exactSlope !== null && (
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-surface px-2 py-1 text-xs text-secondary">
            <span
              className="inline-block h-1 w-5 rounded-full"
              style={{ backgroundColor: tokens.textSecondary }}
              aria-hidden="true"
            />
            Exact tangent
          </span>
        )}

        {methods.length === 0 ? (
          <span className="text-xs text-muted">No methods selected.</span>
        ) : (
          methods.map((methodId) => {
            const meta = METHOD_MAP[methodId];
            const style = METHOD_STYLES[methodId];
            const color = getMethodColor(methodId, theme);
            const isHidden = hiddenOverlayMethods.includes(methodId);

            return (
              <button
                key={methodId}
                type="button"
                onClick={() => toggleOverlayMethod(methodId)}
                aria-pressed={!isHidden}
                title={
                  isHidden
                    ? `Show ${meta.name} on plot`
                    : `Hide ${meta.name} on plot`
                }
                className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium transition-opacity ${
                  isHidden
                    ? 'border-border-subtle bg-surface/50 text-muted opacity-50'
                    : 'border-border-strong bg-surface text-primary hover:bg-elevated'
                }`}
              >
                <svg
                  aria-hidden="true"
                  width="20"
                  height="8"
                  viewBox="0 0 20 8"
                >
                  <line
                    x1="1"
                    y1="4"
                    x2="19"
                    y2="4"
                    stroke={color}
                    strokeWidth="2.5"
                    strokeDasharray={DASH_ARRAY_MAP[style.dash]}
                    strokeLinecap="round"
                  />
                </svg>
                <span>{meta.shortName}</span>
              </button>
            );
          })
        )}
      </div>

      {/* Three-point div2 curvature note */}
      {showDiv2Note && (
        <p className="rounded-lg border border-border-subtle bg-elevated px-3 py-2 text-xs text-secondary">
          <strong className="font-semibold text-primary">
            Div. Diff 2 (3-point curvature):
          </strong>{' '}
          Draws the Newton quadratic interpolating parabola{' '}
          <span className="font-mono">
            P<sub>2</sub>(x)
          </span>{' '}
          passing through{' '}
          <span className="font-mono">
            x<sub>0</sub>, x<sub>0</sub>+h, x<sub>0</sub>+2h
          </span>{' '}
          and evaluates{' '}
          <span className="font-mono">
            P<sub>2</sub>&prime;(x<sub>0</sub>)
          </span>
          .
        </p>
      )}

      {!curveData.parseError && curveData.y0 === null && (
        <p
          role="status"
          className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300"
        >
          Point warning: f({x}) is undefined or singular (possible division by
          zero or out-of-domain input). Try choosing a nearby x<sub>0</sub>.
        </p>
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
