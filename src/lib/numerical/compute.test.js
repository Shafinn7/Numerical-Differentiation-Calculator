import { describe, expect, it } from 'vitest';
import { compute } from './compute.js';

const ALL_METHODS = /** @type {const} */ ([
  'forward',
  'backward',
  'central',
  'div1',
  'div2',
]);

describe('compute() — known derivatives across all five methods', () => {
  it('approximates sin(x) at x = 1 -> cos(1)', () => {
    const expected = Math.cos(1);
    const h = 1e-4;

    for (const method of ALL_METHODS) {
      const res = compute('sin(x)', 1, h, method);
      expect(res.error).toBeUndefined();
      expect(res.exact).toBeCloseTo(expected, 12);
      expect(res.absError).toBeDefined();
      expect(res.relError).toBeDefined();

      const tolerance = method === 'central' || method === 'div2' ? 1e-8 : 1e-4;
      expect(res.value).toBeCloseTo(expected, method === 'central' || method === 'div2' ? 8 : 4);
      expect(res.absError).toBeLessThan(tolerance);
    }
  });

  it('approximates x^3 at x = 2 -> 12', () => {
    const h = 1e-4;

    for (const method of ALL_METHODS) {
      const res = compute('x^3', 2, h, method);
      expect(res.error).toBeUndefined();
      expect(res.exact).toBeCloseTo(12, 12);
      const tolerance = method === 'central' || method === 'div2' ? 1e-7 : 1e-3;
      expect(res.absError).toBeLessThan(tolerance);
    }
  });

  it('approximates exp(x) at x = 0 -> 1 and x = 1 -> e', () => {
    const h = 1e-4;

    for (const method of ALL_METHODS) {
      const atZero = compute('exp(x)', 0, h, method);
      expect(atZero.error).toBeUndefined();
      expect(atZero.exact).toBeCloseTo(1, 12);
      expect(atZero.value).toBeCloseTo(1, 3);

      const atOne = compute('exp(x)', 1, h, method);
      expect(atOne.error).toBeUndefined();
      expect(atOne.exact).toBeCloseTo(Math.E, 12);
      expect(atOne.value).toBeCloseTo(Math.E, 3);
    }
  });

  it('approximates ln(x) at x = 2 -> 0.5 and x = 1 -> 1', () => {
    const h = 1e-4;

    for (const method of ALL_METHODS) {
      const atTwo = compute('ln(x)', 2, h, method);
      expect(atTwo.error).toBeUndefined();
      expect(atTwo.exact).toBeCloseTo(0.5, 12);
      expect(atTwo.value).toBeCloseTo(0.5, 3);

      const atOne = compute('ln(x)', 1, h, method);
      expect(atOne.error).toBeUndefined();
      expect(atOne.exact).toBeCloseTo(1, 12);
      expect(atOne.value).toBeCloseTo(1, 3);
    }
  });

  it('computes exact quadratic derivative for div2 (Newton P2\'(x0) = f[x0,x1] - h*f[x0,x1,x2])', () => {
    const res = compute('3*x^2 - 5*x + 7', 2, 0.25, 'div2');
    expect(res.error).toBeUndefined();
    expect(res.samplePoints).toHaveLength(3);
    expect(res.exact).toBeCloseTo(7, 12);
    expect(res.value).toBeCloseTo(7, 12);
    expect(res.absError).toBeLessThan(1e-12);
  });

  it('returns the expected stencil samplePoints for each method', () => {
    expect(compute('x^2', 1, 0.5, 'forward').samplePoints.map((p) => p.x)).toEqual([1, 1.5]);
    expect(compute('x^2', 1, 0.5, 'backward').samplePoints.map((p) => p.x)).toEqual([0.5, 1]);
    expect(compute('x^2', 1, 0.5, 'central').samplePoints.map((p) => p.x)).toEqual([0.5, 1.5]);
    expect(compute('x^2', 1, 0.5, 'div1').samplePoints.map((p) => p.x)).toEqual([1, 1.5]);
    expect(compute('x^2', 1, 0.5, 'div2').samplePoints.map((p) => p.x)).toEqual([1, 1.5, 2]);
  });
});

describe('compute() — exact derivative fallback and error metrics', () => {
  it('sets relError to undefined instead of Infinity when exact derivative is 0', () => {
    const res = compute('x^2', 0, 0.1, 'forward');
    expect(res.error).toBeUndefined();
    expect(res.exact).toBe(0);
    expect(res.value).toBeCloseTo(0.1, 12);
    expect(res.absError).toBeCloseTo(0.1, 12);
    expect(res.relError).toBeUndefined();
  });

  it('falls back to exact = undefined when symbolic differentiation is not possible', () => {
    const res = compute('floor(x)', 1.5, 0.1, 'central');
    expect(res.error).toBeUndefined();
    expect(res.value).toBe(0);
    expect(res.exact).toBeUndefined();
    expect(res.absError).toBeUndefined();
    expect(res.relError).toBeUndefined();
  });

  it('falls back to exact = undefined at a corner like abs(x) at x = 0', () => {
    const res = compute('abs(x)', 0, 0.1, 'forward');
    expect(res.error).toBeUndefined();
    expect(res.value).toBeCloseTo(1, 12);
    expect(res.exact).toBeUndefined();
    expect(res.absError).toBeUndefined();
    expect(res.relError).toBeUndefined();
  });
});

describe('compute() — discontinuities, complex values, and non-finite results', () => {
  it('returns an error for 1/x at x = 0 instead of Infinity or a number', () => {
    const res = compute('1/x', 0, 0.1, 'forward');
    expect(res.error).toBeTruthy();
    expect(Number.isNaN(res.value)).toBe(true);
  });

  it('returns an error when a stencil point hits a singularity', () => {
    const res = compute('1 / (x - 0.1)', 0, 0.1, 'forward');
    expect(res.error).toBeTruthy();
    expect(Number.isNaN(res.value)).toBe(true);
  });

  it('returns a clean error string when math.js produces a complex number (e.g. sqrt(-1))', () => {
    const resConst = compute('sqrt(-1)', 1, 0.1, 'forward');
    expect(resConst.error).toMatch(/complex/i);
    expect(Number.isNaN(resConst.value)).toBe(true);

    const resDomain = compute('sqrt(x)', -1, 0.1, 'central');
    expect(resDomain.error).toMatch(/complex/i);
    expect(Number.isNaN(resDomain.value)).toBe(true);

    const resLnNeg = compute('ln(x)', -2, 0.1, 'forward');
    expect(resLnNeg.error).toMatch(/complex/i);
    expect(Number.isNaN(resLnNeg.value)).toBe(true);
  });
});

describe('compute() — input validation and symbol/function whitelist', () => {
  it('allows pi and e constants alongside x', () => {
    const piRes = compute('sin(pi * x)', 0.5, 1e-4, 'central');
    expect(piRes.error).toBeUndefined();
    expect(piRes.exact).toBeCloseTo(0, 12);
    expect(piRes.value).toBeCloseTo(0, 8);

    const eRes = compute('e^x', 1, 1e-4, 'central');
    expect(eRes.error).toBeUndefined();
    expect(eRes.exact).toBeCloseTo(Math.E, 10);
    expect(eRes.value).toBeCloseTo(Math.E, 7);
  });

  it('rejects empty expressions and invalid x or h inputs', () => {
    expect(compute('   ', 1, 0.1, 'forward').error).toBeTruthy();
    expect(compute('sin(x)', NaN, 0.1, 'forward').error).toBeTruthy();
    expect(compute('sin(x)', Infinity, 0.1, 'forward').error).toBeTruthy();
    expect(compute('sin(x)', 1, 0, 'forward').error).toBeTruthy();
    expect(compute('sin(x)', 1, -0.1, 'forward').error).toBeTruthy();
    expect(compute('sin(x)', 1, NaN, 'forward').error).toBeTruthy();
    expect(compute('sin(x)', 1, 0.1, /** @type {any} */ ('unknown')).error).toBeTruthy();
  });

  it('rejects unsupported symbols, disallowed functions, and unsafe syntax', () => {
    expect(compute('y + 1', 1, 0.1, 'forward').error).toMatch(/Unsupported symbol/i);
    expect(compute('evaluate(1)', 1, 0.1, 'forward').error).toMatch(/Unsupported function/i);
    expect(compute('import(1)', 1, 0.1, 'forward').error).toMatch(/Unsupported function/i);
    expect(compute('x = 5', 1, 0.1, 'forward').error).toMatch(/Unsupported expression syntax/i);
    expect(compute('1; 2', 1, 0.1, 'forward').error).toMatch(/Unsupported expression syntax/i);
    expect(compute('[1, 2]', 1, 0.1, 'forward').error).toMatch(/Unsupported expression syntax/i);
  });
});
