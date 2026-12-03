'use client';

import { useMemo, useRef, useState } from 'react';
import { parse } from 'mathjs';
import katex from 'katex';
import { METHODS } from '@/lib/contracts';
import { METHOD_STYLES } from '@/lib/theme';
import { useCalcStore } from '@/store/useCalcStore';

const MIN_H = 1e-8;
const MAX_H = 1;
const MIN_LOG_H = -8;
const MAX_LOG_H = 0;
const DEBOUNCE_MS = 100;

/**
 * Map Plotly dash names to SVG stroke-dasharray values for method legend swatches.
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
 * Clamp step size h to [MIN_H, MAX_H].
 * @param {number} value
 * @returns {number}
 */
function clampH(value) {
  return Math.min(MAX_H, Math.max(MIN_H, value));
}

/**
 * Format h cleanly for display in the numeric field.
 * @param {number} value
 * @returns {string}
 */
function formatH(value) {
  if (value >= 1e-4) {
    return String(Number(value.toPrecision(4)));
  }
  return value.toExponential(2);
}

/**
 * Left-sidebar input controls for f(x), evaluation point x, log-scale step size h,
 * and colorblind-safe method selection checkboxes.
 * @returns {import('react').JSX.Element}
 */
export default function InputPanel() {
  const fn = useCalcStore((s) => s.fn);
  const x = useCalcStore((s) => s.x);
  const h = useCalcStore((s) => s.h);
  const methods = useCalcStore((s) => s.methods);
  const setFn = useCalcStore((s) => s.setFn);
  const setX = useCalcStore((s) => s.setX);
  const setH = useCalcStore((s) => s.setH);
  const toggleMethod = useCalcStore((s) => s.toggleMethod);

  const [xDraft, setXDraft] = useState(/** @type {string | null} */ (null));
  const [hDraft, setHDraft] = useState(/** @type {string | null} */ (null));
  const debounceRef = useRef(/** @type {ReturnType<typeof setTimeout> | null} */ (null));

  // Live math.js syntax & symbol validation + KaTeX rendering
  const fnValidation = useMemo(() => {
    const trimmed = fn.trim();
    if (!trimmed) {
      return {
        valid: false,
        error: 'Enter an expression in terms of x (for example: sin(x) or x^3 - 2*x).',
        texHtml: '',
      };
    }

    try {
      const node = parse(trimmed);
      // Probe evaluation at x = 1 to catch undefined symbols (e.g. "y + 1")
      const compiled = node.compile();
      compiled.evaluate({ x: 1 });
      const tex = node.toTex({ parenthesis: 'keep' });
      const texHtml = katex.renderToString(`f(x) = ${tex}`, {
        throwOnError: false,
        displayMode: false,
      });
      return { valid: true, error: null, texHtml };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Invalid mathematical expression.';
      return {
        valid: false,
        error: `Syntax error: ${message}`,
        texHtml: '',
      };
    }
  }, [fn]);

  const scheduleHUpdate = (nextH) => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      setH(clampH(nextH));
    }, DEBOUNCE_MS);
  };

  const parsedHDraft = hDraft !== null ? Number(hDraft) : NaN;
  const activeH =
    hDraft !== null && hDraft.trim() !== '' && Number.isFinite(parsedHDraft) && parsedHDraft > 0
      ? clampH(parsedHDraft)
      : clampH(h);

  const sliderLogValue = Math.min(
    MAX_LOG_H,
    Math.max(MIN_LOG_H, Math.log10(activeH))
  );

  const hOutOfRange =
    hDraft !== null &&
    hDraft.trim() !== '' &&
    (!Number.isFinite(parsedHDraft) || parsedHDraft < MIN_H || parsedHDraft > MAX_H);

  return (
    <div className="space-y-5">
      {/* Function f(x) input + KaTeX preview */}
      <div className="space-y-2">
        <label
          htmlFor="calc-fn-input"
          className="block text-xs font-semibold uppercase tracking-wider text-muted"
        >
          Function f(x)
        </label>
        <input
          id="calc-fn-input"
          type="text"
          value={fn}
          onChange={(e) => setFn(e.target.value)}
          placeholder="e.g. sin(x) + 0.5 * x^2"
          spellCheck={false}
          autoComplete="off"
          aria-invalid={!fnValidation.valid}
          aria-describedby="calc-fn-feedback"
          className={`w-full rounded-lg border bg-elevated px-3 py-2 font-mono text-sm text-primary placeholder:text-muted focus:outline-none focus:ring-2 ${
            fnValidation.valid
              ? 'border-border-strong focus:ring-accent'
              : 'border-red-500 focus:ring-red-500'
          }`}
        />

        <div id="calc-fn-feedback" aria-live="polite">
          {fnValidation.valid ? (
            <div
              className="overflow-x-auto rounded-lg border border-border-subtle bg-canvas px-3 py-2 text-sm text-primary"
              dangerouslySetInnerHTML={{ __html: fnValidation.texHtml }}
            />
          ) : (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
              {fnValidation.error}
            </p>
          )}
        </div>
      </div>

      {/* Evaluation point x */}
      <div className="space-y-2">
        <label
          htmlFor="calc-x-input"
          className="block text-xs font-semibold uppercase tracking-wider text-muted"
        >
          Point x<sub>0</sub>
        </label>
        <input
          id="calc-x-input"
          type="number"
          step="any"
          value={xDraft !== null ? xDraft : String(x)}
          onFocus={() => setXDraft(String(x))}
          onChange={(e) => {
            const raw = e.target.value;
            setXDraft(raw);
            const parsed = Number(raw);
            if (raw.trim() !== '' && Number.isFinite(parsed)) {
              setX(parsed);
            }
          }}
          onBlur={() => setXDraft(null)}
          className="w-full rounded-lg border border-border-strong bg-elevated px-3 py-2 font-mono text-sm text-primary focus:outline-none focus:ring-2 focus:ring-accent"
        />
      </div>

      {/* Step size h (log-scale slider + synced numeric field, debounced 100ms) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="calc-h-input"
            className="text-xs font-semibold uppercase tracking-wider text-muted"
          >
            Step Size h
          </label>
          <span className="font-mono text-xs text-muted">
            10<sup>-8</sup> to 1
          </span>
        </div>

        <input
          id="calc-h-input"
          type="text"
          inputMode="decimal"
          value={hDraft !== null ? hDraft : formatH(h)}
          onFocus={() => setHDraft(formatH(h))}
          onChange={(e) => {
            const raw = e.target.value;
            setHDraft(raw);
            const parsed = Number(raw);
            if (raw.trim() !== '' && Number.isFinite(parsed) && parsed > 0) {
              scheduleHUpdate(parsed);
            }
          }}
          onBlur={() => setHDraft(null)}
          aria-invalid={hOutOfRange}
          className={`w-full rounded-lg border bg-elevated px-3 py-2 font-mono text-sm text-primary focus:outline-none focus:ring-2 ${
            hOutOfRange
              ? 'border-amber-500 focus:ring-amber-500'
              : 'border-border-strong focus:ring-accent'
          }`}
        />

        <input
          type="range"
          aria-label="Step size h on logarithmic scale"
          min={MIN_LOG_H}
          max={MAX_LOG_H}
          step={0.01}
          value={sliderLogValue}
          onChange={(e) => {
            const exp = Number(e.target.value);
            const nextH = clampH(Number(Math.pow(10, exp).toPrecision(3)));
            setHDraft(formatH(nextH));
            scheduleHUpdate(nextH);
          }}
          className="w-full cursor-pointer accent-[var(--accent-primary)]"
        />

        <div className="flex justify-between font-mono text-[11px] text-muted">
          <span>1e-8</span>
          <span>1e-4</span>
          <span>1</span>
        </div>

        {hOutOfRange && (
          <p className="text-xs text-amber-600 dark:text-amber-400">
            Step size h is clamped to [1e-8, 1].
          </p>
        )}
      </div>

      {/* Method selection checkboxes */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">
            Methods
          </span>
          <span className="text-xs text-muted">
            {methods.length} selected
          </span>
        </div>

        <div className="space-y-2">
          {METHODS.map((method) => {
            const checked = methods.includes(method.id);
            const style = METHOD_STYLES[method.id];
            const dashArray = DASH_ARRAY_MAP[style.dash];

            return (
              <label
                key={method.id}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 transition-colors ${
                  checked
                    ? 'border-border-strong bg-elevated'
                    : 'border-border-subtle bg-surface opacity-75 hover:opacity-100'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleMethod(method.id)}
                    style={{ accentColor: style.color }}
                    className="h-4 w-4 shrink-0 cursor-pointer rounded"
                  />
                  <svg
                    aria-hidden="true"
                    width="22"
                    height="8"
                    viewBox="0 0 22 8"
                    className="shrink-0"
                  >
                    <line
                      x1="1"
                      y1="4"
                      x2="21"
                      y2="4"
                      stroke={style.color}
                      strokeWidth="2.5"
                      strokeDasharray={dashArray}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="truncate text-sm font-medium text-primary">
                    {method.shortName}
                  </span>
                </div>

                <span className="shrink-0 rounded bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-muted">
                  {method.order}
                </span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
