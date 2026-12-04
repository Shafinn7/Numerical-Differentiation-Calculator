/**
 * @fileoverview Numerical differentiation entry point `compute(fnString, x, h, method)`.
 * Combines safe math.js parsing, whitelist validation, finite-difference /
 * divided-difference evaluation, symbolic exact derivative comparison, and
 * absolute/relative error calculation.
 */

import { derivative } from 'mathjs';
import { parseAndValidate, toFiniteReal } from './parser.js';
import { runMethod } from './methods.js';

/** @typedef {import('@/lib/contracts').MethodId} MethodId */
/** @typedef {import('@/lib/contracts').DiffResult} DiffResult */

/**
 * Compute the exact analytical derivative f'(x) symbolically via math.derivative.
 * Falls back to `undefined` when symbolic differentiation or real evaluation
 * is not possible (e.g. non-differentiable functions or singularities at x).
 *
 * @param {import('mathjs').MathNode} node
 * @param {number} x
 * @returns {number | undefined}
 */
export function computeExactDerivative(node, x) {
  try {
    const derivNode = derivative(node, 'x');
    const raw = derivNode.evaluate({ x });
    const real = toFiniteReal(raw);
    return real.ok ? real.value : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Compute absolute and relative errors against the exact derivative.
 * Explicitly returns `relError: undefined` when `exact` is undefined or 0
 * to avoid division-by-zero (`Infinity` / `NaN`).
 *
 * @param {number} value
 * @param {number | undefined} exact
 * @returns {{ absError: number | undefined, relError: number | undefined }}
 */
export function computeErrors(value, exact) {
  if (exact === undefined) {
    return { absError: undefined, relError: undefined };
  }

  const absError = Math.abs(value - exact);
  if (exact === 0) {
    return { absError, relError: undefined };
  }

  const relError = absError / Math.abs(exact);
  return {
    absError,
    relError: Number.isFinite(relError) ? relError : undefined,
  };
}

/**
 * Build a standardized failed DiffResult with `value: NaN` and a clean error message.
 *
 * @param {MethodId} method
 * @param {number} x
 * @param {number} h
 * @param {string} error
 * @param {import('@/lib/contracts').SamplePoint[]} [samplePoints]
 * @param {number | undefined} [exact]
 * @returns {DiffResult}
 */
function failureResult(method, x, h, error, samplePoints = [], exact = undefined) {
  return {
    method,
    x,
    h,
    value: NaN,
    samplePoints,
    exact,
    error,
  };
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
  if (typeof x !== 'number' || !Number.isFinite(x)) {
    return failureResult(
      method,
      x,
      h,
      'Evaluation point x must be a finite number.'
    );
  }

  if (typeof h !== 'number' || !Number.isFinite(h) || h <= 0) {
    return failureResult(
      method,
      x,
      h,
      'Step size h must be a positive finite number.'
    );
  }

  const parsed = parseAndValidate(fnString);
  if (!parsed.ok) {
    return failureResult(method, x, h, parsed.error);
  }

  const exact = computeExactDerivative(parsed.node, x);
  const methodResult = runMethod(parsed.compiled, x, h, method);

  if (!methodResult.ok) {
    return failureResult(
      method,
      x,
      h,
      methodResult.error,
      methodResult.samplePoints,
      exact
    );
  }

  const { absError, relError } = computeErrors(methodResult.value, exact);

  return {
    method,
    x,
    h,
    value: methodResult.value,
    samplePoints: methodResult.samplePoints,
    exact,
    absError,
    relError,
  };
}
