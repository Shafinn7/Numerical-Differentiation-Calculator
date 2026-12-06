import { describe, it, expect } from "vitest";
import {
  EPS,
  PLOT_FLOOR,
  clampForLog,
  expectedOrder,
  truncationBound,
  roundoffBound,
  optimalStep,
  empiricalOptimalStep,
  observedOrder,
  analyzeSeries,
} from "../numerical/errorAnalysis.js";

// ---- self-contained test fixtures (no dependency on compute.js) ----------
const fns = {
  sin: {
    f: Math.sin,
    d1: Math.cos,
    d2: (t) => -Math.sin(t),
    d3: (t) => -Math.cos(t),
  },
  exp: { f: Math.exp, d1: Math.exp, d2: Math.exp, d3: Math.exp },
  sq: { f: (t) => t * t, d1: (t) => 2 * t, d2: () => 2, d3: () => 0 },
};

function estimate(f, x, h, method) {
  if (method === "forward") return (f(x + h) - f(x)) / h;
  if (method === "backward") return (f(x) - f(x - h)) / h;
  return (f(x + h) - f(x - h)) / (2 * h);
}

function makeSeries(fn, x, method, count = 53) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const h = Math.pow(10, -1 - (13 * i) / (count - 1));
    const raw = Math.abs(estimate(fn.f, x, h, method) - fn.d1(x));
    out.push({ h, absError: clampForLog(raw), rawError: raw });
  }
  return out;
}

const provider = (fn) => ({ f: fn.f, d2: fn.d2, d3: fn.d3 });

describe("helpers", () => {
  it("clamps exact zeros for log plots", () => {
    expect(clampForLog(0)).toBe(PLOT_FLOOR);
    expect(clampForLog(3e-9)).toBe(3e-9);
    expect(Number.isNaN(clampForLog(NaN))).toBe(true);
  });
  it("expected orders", () => {
    expect(expectedOrder("forward")).toBe(1);
    expect(expectedOrder("backward")).toBe(1);
    expect(expectedOrder("central")).toBe(2);
  });
});

describe("theoretical optimal h", () => {
  it("forward ~ sqrt(eps) scale", () => {
    const h = optimalStep("forward", 1, provider(fns.sin)).h;
    expect(h).toBeGreaterThan(5e-9);
    expect(h).toBeLessThan(1e-7);
  });
  it("central ~ eps^(1/3) scale", () => {
    const h = optimalStep("central", 1, provider(fns.sin)).h;
    expect(h).toBeGreaterThan(2e-6);
    expect(h).toBeLessThan(5e-5);
  });
  it("falls back to the rule of thumb scaled by |x|", () => {
    const r = optimalStep("forward", 100, null);
    expect(r.source).toBe("rule-of-thumb");
    expect(r.h).toBeCloseTo(Math.sqrt(EPS) * 100, 12);
  });
});

describe("bounds", () => {
  it("truncation bound dominates the measured error at large h", () => {
    const h = 0.1;
    const x = 1;
    const measured = Math.abs(
      estimate(Math.sin, x, h, "forward") - Math.cos(x),
    );
    expect(
      truncationBound("forward", h, x, provider(fns.sin)),
    ).toBeGreaterThanOrEqual(measured);
  });
  it("round-off bound grows like 1/h", () => {
    const a = roundoffBound("central", 1e-8, 1, provider(fns.sin));
    const b = roundoffBound("central", 1e-10, 1, provider(fns.sin));
    expect(b / a).toBeCloseTo(100, 0);
  });
  it("returns null without a provider / derivative", () => {
    expect(truncationBound("forward", 0.1, 1, null)).toBeNull();
    expect(
      truncationBound("central", 0.1, 1, { f: Math.sin, d2: null, d3: null }),
    ).toBeNull();
  });
});

describe("observed order of convergence", () => {
  for (const [name, fn, x] of [
    ["sin", fns.sin, 1],
    ["exp", fns.exp, 0],
  ]) {
    it(`forward ~ 1 and backward ~ 1 for ${name}`, () => {
      for (const m of ["forward", "backward"]) {
        const s = makeSeries(fn, x, m);
        const hRef = optimalStep(m, x, provider(fn)).h;
        const o = observedOrder(s, m, { hRef });
        expect(o.slope).toBeGreaterThan(0.9);
        expect(o.slope).toBeLessThan(1.1);
      }
    });
    it(`central ~ 2 for ${name}`, () => {
      const s = makeSeries(fn, x, "central");
      const hRef = optimalStep("central", x, provider(fn)).h;
      const o = observedOrder(s, "central", { hRef });
      expect(o.slope).toBeGreaterThan(1.9);
      expect(o.slope).toBeLessThan(2.1);
      expect(o.ok).toBe(true);
    });
  }
});

describe("V shape", () => {
  it("measured error has an interior minimum", () => {
    const s = makeSeries(fns.sin, 1, "forward");
    const e = empiricalOptimalStep(s);
    expect(e.h).toBeLessThan(1e-4);
    expect(e.h).toBeGreaterThan(1e-12);
  });
  it("empirical h* within 1.5 decades of theoretical h*", () => {
    for (const m of ["forward", "central"]) {
      const s = makeSeries(fns.sin, 1, m);
      const th = optimalStep(m, 1, provider(fns.sin)).h;
      const em = empiricalOptimalStep(s).robustH;
      expect(Math.abs(Math.log10(em / th))).toBeLessThan(1.5);
    }
  });
});

describe("edge cases", () => {
  it("central difference of x^2 is exact: zeros are handled, no crash", () => {
    const s = makeSeries(fns.sq, 2, "central");
    const r = analyzeSeries(s, "central", 2, provider(fns.sq));
    expect(s.every((p) => p.absError >= PLOT_FLOOR)).toBe(true);
    expect(r.warnings.length).toBeGreaterThan(0);
    expect(r.order.slope).toBeNull();
  });
  it("empty series gives a warning, not an exception", () => {
    const r = analyzeSeries([], "forward", 1, null);
    expect(r.points).toEqual([]);
    expect(r.warnings.length).toBeGreaterThan(0);
  });
  it("works without a derivative provider", () => {
    const s = makeSeries(fns.sin, 1, "forward");
    const r = analyzeSeries(s, "forward", 1, null);
    expect(r.points[0].bound).toBeNull();
    expect(r.hOptTheory.source).toBe("rule-of-thumb");
    expect(r.order.slope).toBeGreaterThan(0.9);
  });
});
