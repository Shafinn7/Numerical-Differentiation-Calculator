/**
 * @fileoverview Mock error-vs-step-size series generator for log-log convergence plots.
 * Uses math.js finite differences + exact symbolic derivative so floating-point
 * round-off naturally produces the classic V-shaped error curve.
 */

import { compute } from './compute';

/** @typedef {import('@/lib/contracts').MethodId} MethodId */
/** @typedef {import('@/lib/contracts').ErrorSeriesPoint} ErrorSeriesPoint */

const DEFAULT_POINT_COUNT = 48;
const MIN_EXP = -14;
const MAX_EXP = -1;

/**
 * Generate a log-spaced error series for h from 1e-1 down to 1e-14.
 *
 * @param {string} fnString - Mathematical expression in x.
 * @param {number} x - Evaluation point x0.
 * @param {MethodId} method - Numerical differentiation method.
 * @param {number} [count=48] - Number of log-spaced h samples.
 * @returns {ErrorSeriesPoint[]}
 */
export function errorSeries(fnString, x, method, count = DEFAULT_POINT_COUNT) {
  /** @type {ErrorSeriesPoint[]} */
  const series = [];
  const total = Math.max(2, count);

  for (let i = 0; i < total; i += 1) {
    const t = i / (total - 1);
    const exp = MAX_EXP + t * (MIN_EXP - MAX_EXP);
    const h = Math.pow(10, exp);
    const result = compute(fnString, x, h, method);

    if (
      !result.error &&
      typeof result.absError === 'number' &&
      Number.isFinite(result.absError)
    ) {
      series.push({
        h,
        absError: result.absError,
      });
    }
  }

  return series;
}
