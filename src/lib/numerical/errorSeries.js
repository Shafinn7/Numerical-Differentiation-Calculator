/**
 * Error vs Step Size Analysis
 * Generates real numerical error data for all methods.
 *
 * Each point is { h, absError, rawError }:
 *   absError - clamped to PLOT_FLOOR (1e-17) so it is safe on a log axis
 *   rawError - the true |D - f'| exactly as measured (may be 0)
 * The UI keeps using { h, absError }; the analysis uses rawError.
 */

import { compute } from "./compute.js";
import { clampForLog } from "./errorAnalysis.js";

const DEFAULT_COUNT = 53; // 53 points -> h = 10^(-k/4), k = 4..56

const VALID_METHODS = ["forward", "backward", "central", "div1", "div2"];

/**
 * Check whether the required stencil points
 * are distinguishable in floating-point arithmetic.
 */
function hasValidStencil(x, h, method) {
  const xp = x + h;
  const xm = x - h;

  if (method === "forward" || method === "div1") {
    return Number.isFinite(xp) && xp !== x;
  }

  if (method === "backward") {
    return Number.isFinite(xm) && xm !== x;
  }

  if (method === "central") {
    return Number.isFinite(xp) && Number.isFinite(xm) && xp !== x && xm !== x;
  }

  if (method === "div2") {
    const x2 = x + 2 * h;

    return Number.isFinite(xp) && Number.isFinite(x2) && xp !== x && x2 !== xp;
  }

  return false;
}

/**
 * Generate error data from h = 1e-1 to h = 1e-14 (largest h first).
 *
 * @param {string} fnString
 * @param {number} x
 * @param {string} method
 * @param {number} count
 * @returns {{h: number, absError: number, rawError: number}[]}
 */
export function errorSeries(fnString, x, method, count = DEFAULT_COUNT) {
  if (
    typeof fnString !== "string" ||
    !fnString.trim() ||
    typeof x !== "number" ||
    !Number.isFinite(x) ||
    !VALID_METHODS.includes(method)
  ) {
    return [];
  }

  if (!Number.isInteger(count) || count < 2) {
    count = DEFAULT_COUNT;
  }

  const series = [];

  for (let i = 0; i < count; i++) {
    // Geometrically spaced: exponent -1 ... -14 in equal steps.
    const exponent = -1 - (13 * i) / (count - 1);

    const h = Math.pow(10, exponent);

    // Skip unusable floating-point stencil points.
    if (!hasValidStencil(x, h, method)) {
      continue;
    }

    const result = compute(fnString, x, h, method);

    if (
      !result.error &&
      typeof result.absError === "number" &&
      Number.isFinite(result.absError) &&
      result.absError >= 0
    ) {
      series.push({
        h,
        // Exact zeros would vanish on a log axis -> clamp (display only).
        absError: clampForLog(result.absError),
        rawError: result.absError,
      });
    }
  }

  return series;
}
