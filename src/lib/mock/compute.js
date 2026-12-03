/**
 * @fileoverview Mock numerical differentiation solver behind the DiffResult contract.
 * Uses math.js for expression parsing and symbolic exact derivative comparison.
 * Real team implementations will replace this module later.
 */

import { derivative, parse } from 'mathjs';

/** @typedef {import('@/lib/contracts').MethodId} MethodId */
/** @typedef {import('@/lib/contracts').SamplePoint} SamplePoint */
/** @typedef {import('@/lib/contracts').DiffResult} DiffResult */

/**
 * Evaluate a compiled math.js expression at xi, returning null if non-finite.
 * @param {{ evaluate: (scope: { x: number }) => unknown }} compiled
 * @param {number} xi
 * @returns {number | null}
 */
function safeEvaluate(compiled, xi) {
  try {
    const raw = compiled.evaluate({ x: xi });
    const num = typeof raw === 'number' ? raw : Number(raw);
    return Number.isFinite(num) ? num : null;
  } catch {
    return null;
  }
}

/**
 * Compute the exact analytical derivative f'(x) via math.js if possible.
 * @param {import('mathjs').MathNode} node
 * @param {number} x
 * @returns {number | undefined}
 */
function safeExactDerivative(node, x) {
  try {
    const derivNode = derivative(node, 'x');
    const raw = derivNode.evaluate({ x });
    const num = typeof raw === 'number' ? raw : Number(raw);
    return Number.isFinite(num) ? num : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Compute a numerical derivative approximation for f(x) at x with step size h.
 *
 * @param {string} fnString - Mathematical expression in x (e.g. "sin(x)").
 * @param {number} x - Evaluation point x0.
 * @param {number} h - Step size h > 0.
 * @param {MethodId} method - Numerical differentiation method.
 * @returns {DiffResult}
 */
export function compute(fnString, x, h, method) {
  if (!fnString || !fnString.trim()) {
    return {
      method,
      x,
      h,
      value: NaN,
      samplePoints: [],
      error: 'Function expression is empty.',
    };
  }

  if (!Number.isFinite(x)) {
    return {
      method,
      x,
      h,
      value: NaN,
      samplePoints: [],
      error: 'Evaluation point x must be a finite number.',
    };
  }

  if (!Number.isFinite(h) || h <= 0) {
    return {
      method,
      x,
      h,
      value: NaN,
      samplePoints: [],
      error: 'Step size h must be a positive finite number.',
    };
  }

  let node;
  let compiled;
  try {
    node = parse(fnString.trim());
    compiled = node.compile();
  } catch (err) {
    return {
      method,
      x,
      h,
      value: NaN,
      samplePoints: [],
      error: err instanceof Error ? err.message : 'Failed to parse function.',
    };
  }

  const exact = safeExactDerivative(node, x);

  /** @type {SamplePoint[]} */
  let samplePoints = [];
  let value = NaN;

  if (method === 'forward' || method === 'div1') {
    const x0 = x;
    const x1 = x + h;
    const y0 = safeEvaluate(compiled, x0);
    const y1 = safeEvaluate(compiled, x1);

    if (y0 !== null) {
      samplePoints.push({ x: x0, y: y0, label: 'x0' });
    }
    if (y1 !== null) {
      samplePoints.push({
        x: x1,
        y: y1,
        label: method === 'div1' ? 'x1 = x0 + h' : 'x0 + h',
      });
    }

    if (y0 === null || y1 === null) {
      return {
        method,
        x,
        h,
        value: NaN,
        samplePoints,
        exact,
        error: 'Function is undefined or non-finite at one or more stencil points.',
      };
    }

    value = (y1 - y0) / h;
  } else if (method === 'backward') {
    const xm = x - h;
    const x0 = x;
    const ym = safeEvaluate(compiled, xm);
    const y0 = safeEvaluate(compiled, x0);

    if (ym !== null) samplePoints.push({ x: xm, y: ym, label: 'x0 - h' });
    if (y0 !== null) samplePoints.push({ x: x0, y: y0, label: 'x0' });

    if (ym === null || y0 === null) {
      return {
        method,
        x,
        h,
        value: NaN,
        samplePoints,
        exact,
        error: 'Function is undefined or non-finite at one or more stencil points.',
      };
    }

    value = (y0 - ym) / h;
  } else if (method === 'central') {
    const xm = x - h;
    const xp = x + h;
    const ym = safeEvaluate(compiled, xm);
    const yp = safeEvaluate(compiled, xp);

    if (ym !== null) samplePoints.push({ x: xm, y: ym, label: 'x0 - h' });
    if (yp !== null) samplePoints.push({ x: xp, y: yp, label: 'x0 + h' });

    if (ym === null || yp === null) {
      return {
        method,
        x,
        h,
        value: NaN,
        samplePoints,
        exact,
        error: 'Function is undefined or non-finite at one or more stencil points.',
      };
    }

    value = (yp - ym) / (2 * h);
  } else if (method === 'div2') {
    const x0 = x;
    const x1 = x + h;
    const x2 = x + 2 * h;
    const y0 = safeEvaluate(compiled, x0);
    const y1 = safeEvaluate(compiled, x1);
    const y2 = safeEvaluate(compiled, x2);

    if (y0 !== null) samplePoints.push({ x: x0, y: y0, label: 'x0' });
    if (y1 !== null) samplePoints.push({ x: x1, y: y1, label: 'x1 = x0 + h' });
    if (y2 !== null) samplePoints.push({ x: x2, y: y2, label: 'x2 = x0 + 2h' });

    if (y0 === null || y1 === null || y2 === null) {
      return {
        method,
        x,
        h,
        value: NaN,
        samplePoints,
        exact,
        error: 'Function is undefined or non-finite at one or more stencil points.',
      };
    }

    const d01 = (y1 - y0) / h;
    const d12 = (y2 - y1) / h;
    const d012 = (d12 - d01) / (2 * h);
    // Newton 2nd-order interpolating polynomial derivative evaluated at x0:
    // P2'(x0) = f[x0, x1] + f[x0, x1, x2] * (x0 - x1)
    value = d01 + d012 * (x0 - x1);
  } else {
    return {
      method,
      x,
      h,
      value: NaN,
      samplePoints: [],
      error: `Unsupported method: ${String(method)}`,
    };
  }

  if (!Number.isFinite(value)) {
    return {
      method,
      x,
      h,
      value: NaN,
      samplePoints,
      exact,
      error: 'Computed derivative overflowed or resulted in NaN.',
    };
  }

  const absError = exact !== undefined ? Math.abs(value - exact) : undefined;
  const relError =
    absError !== undefined && exact !== undefined && exact !== 0
      ? absError / Math.abs(exact)
      : undefined;

  return {
    method,
    x,
    h,
    value,
    samplePoints,
    exact,
    absError,
    relError,
  };
}
