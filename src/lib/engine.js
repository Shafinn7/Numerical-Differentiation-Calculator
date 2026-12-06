/**
 * @fileoverview Single numerical engine adapter for the UI and visualization layer.
 * Teammates implementing the real numerical core and error analysis only need to
 * replace the imports in this file.
 */

import { compute as numericalCompute } from "./numerical/compute";
import { errorSeries as numericalErrorSeries } from "./numerical/errorSeries.js";
import {
  analyzeError as numericalAnalyzeError,
  recommendH as numericalRecommendH,
} from "./numerical/analyzeError.js";

/** @typedef {import('./contracts').MethodId} MethodId */
/** @typedef {import('./contracts').DiffResult} DiffResult */
/** @typedef {import('./contracts').ErrorSeriesPoint} ErrorSeriesPoint */

/**
 * Compute a numerical derivative approximation for f(x) at x with step size h.
 * @param {string} fnString - Mathematical expression in x.
 * @param {number} x - Evaluation point x0.
 * @param {number} h - Step size h > 0.
 * @param {MethodId} method - Numerical differentiation method.
 * @returns {DiffResult}
 */
export function compute(fnString, x, h, method) {
  return numericalCompute(fnString, x, h, method);
}

/**
 * Generate an error-vs-step-size convergence series from h = 1e-1 down to 1e-14.
 * @param {string} fnString - Mathematical expression in x.
 * @param {number} x - Evaluation point x0.
 * @param {MethodId} method - Numerical differentiation method.
 * @param {number} [count] - Optional sample count.
 * @returns {ErrorSeriesPoint[]}
 */
export function errorSeries(fnString, x, method, count) {
  return numericalErrorSeries(fnString, x, method, count);
}

/**
 * Full error analysis: per-h truncation / round-off / total bound, theoretical
 * and empirical optimal h, observed convergence order, warnings.
 * @param {string} fnString
 * @param {number} x
 * @param {MethodId} method
 */
export function analyzeError(fnString, x, method) {
  return numericalAnalyzeError(fnString, x, method);
}

/**
 * "Recommended h" card: { theoretical, empirical, robustEmpirical, source, observedOrder }.
 * @param {string} fnString
 * @param {number} x
 * @param {MethodId} method
 */
export function recommendH(fnString, x, method) {
  return numericalRecommendH(fnString, x, method);
}
