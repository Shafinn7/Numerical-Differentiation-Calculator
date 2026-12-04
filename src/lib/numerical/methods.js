/**
 * @fileoverview Five numerical differentiation methods and reusable stencil evaluator.
 *
 * Team-documented convention for Second Divided Difference (`div2`):
 * Raw f[x0, x1, x2] approximates f''(x0) / 2 rather than f'(x0). Because this
 * calculator compares O(h) and O(h^2) first-derivative approximations (and
 * plots the 3-point Newton quadratic P2(x)), `div2` returns P2'(x0):
 *
 *   P2'(x0) = f[x0, x1] - h * f[x0, x1, x2]
 *
 * where x1 = x0 + h and x2 = x0 + 2h. This is O(h^2)-accurate for f'(x0) and
 * matches the tangent slope of the Newton quadratic parabola drawn in the UI.
 */

import { evaluateReal } from './parser.js';

/** @typedef {import('@/lib/contracts').MethodId} MethodId */
/** @typedef {import('@/lib/contracts').SamplePoint} SamplePoint */

/**
 * Evaluate all stencil points for a method and collect finite sample points.
 * If any stencil point is undefined, complex, or non-finite, evaluation fails
 * cleanly with the corresponding error message.
 *
 * @param {import('mathjs').EvalFunction} compiled
 * @param {Array<{ x: number, label: string }>} stencil
 * @returns {{ ok: true, samplePoints: SamplePoint[], ys: number[] } | { ok: false, samplePoints: SamplePoint[], error: string }}
 */
function evaluateStencil(compiled, stencil) {
  /** @type {SamplePoint[]} */
  const samplePoints = [];
  /** @type {number[]} */
  const ys = [];
  /** @type {string | null} */
  let firstError = null;

  for (const point of stencil) {
    if (!Number.isFinite(point.x)) {
      if (!firstError) {
        firstError = 'Stencil coordinate overflowed to a non-finite number.';
      }
      continue;
    }

    const evaluated = evaluateReal(compiled, point.x);
    if (evaluated.ok) {
      samplePoints.push({ x: point.x, y: evaluated.value, label: point.label });
      ys.push(evaluated.value);
    } else if (!firstError) {
      firstError = evaluated.error;
    }
  }

  if (firstError) {
    return { ok: false, samplePoints, error: firstError };
  }

  return { ok: true, samplePoints, ys };
}

/**
 * Stencil definitions and derivative formulas for all five supported methods.
 * @type {Record<MethodId, { getStencil: (x: number, h: number) => Array<{ x: number, label: string }>, computeValue: (ys: number[], h: number) => number }>}
 */
const METHOD_SOLVERS = {
  forward: {
    getStencil: (x, h) => [
      { x, label: 'x0' },
      { x: x + h, label: 'x0 + h' },
    ],
    computeValue: ([y0, y1], h) => (y1 - y0) / h,
  },

  backward: {
    getStencil: (x, h) => [
      { x: x - h, label: 'x0 - h' },
      { x, label: 'x0' },
    ],
    computeValue: ([ym, y0], h) => (y0 - ym) / h,
  },

  central: {
    getStencil: (x, h) => [
      { x: x - h, label: 'x0 - h' },
      { x: x + h, label: 'x0 + h' },
    ],
    computeValue: ([ym, yp], h) => (yp - ym) / (2 * h),
  },

  div1: {
    getStencil: (x, h) => [
      { x, label: 'x0' },
      { x: x + h, label: 'x1 = x0 + h' },
    ],
    computeValue: ([y0, y1], h) => (y1 - y0) / h,
  },

  div2: {
    getStencil: (x, h) => [
      { x, label: 'x0' },
      { x: x + h, label: 'x1 = x0 + h' },
      { x: x + 2 * h, label: 'x2 = x0 + 2h' },
    ],
    computeValue: ([y0, y1, y2], h) => {
      const f01 = (y1 - y0) / h;
      const f12 = (y2 - y1) / h;
      const f012 = (f12 - f01) / (2 * h);
      // Derivative of Newton's 2nd-order interpolating polynomial at x0:
      // P2'(x0) = f[x0, x1] - h * f[x0, x1, x2]
      return f01 - h * f012;
    },
  },
};

/**
 * Evaluate a single differentiation method on a compiled expression.
 *
 * @param {import('mathjs').EvalFunction} compiled
 * @param {number} x
 * @param {number} h
 * @param {MethodId} method
 * @returns {{ ok: true, value: number, samplePoints: SamplePoint[] } | { ok: false, samplePoints: SamplePoint[], error: string }}
 */
export function runMethod(compiled, x, h, method) {
  const solver = METHOD_SOLVERS[method];
  if (!solver) {
    return {
      ok: false,
      samplePoints: [],
      error: `Unsupported method: ${String(method)}`,
    };
  }

  const stencilResult = evaluateStencil(compiled, solver.getStencil(x, h));
  if (!stencilResult.ok) {
    return {
      ok: false,
      samplePoints: stencilResult.samplePoints,
      error: stencilResult.error,
    };
  }

  const value = solver.computeValue(stencilResult.ys, h);
  if (!Number.isFinite(value)) {
    return {
      ok: false,
      samplePoints: stencilResult.samplePoints,
      error: 'Computed derivative overflowed or resulted in NaN.',
    };
  }

  return {
    ok: true,
    value,
    samplePoints: stencilResult.samplePoints,
  };
}
