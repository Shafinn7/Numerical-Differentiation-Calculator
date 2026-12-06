/**
 * @fileoverview Error / convergence / step-size analysis (pure functions).
 *
 * Total error of a finite-difference estimate D(h) is modelled as
 *
 *     E(h) ≈ truncation(h) + round-off(h)
 *          = c · M · h^p     + ε · |f| / h
 *
 *   method            p   c      M (derivative bound)
 *   forward/backward  1   1/2    |f''(ξ)|
 *   div1              1   1/2    |f''(ξ)|
 *   central           2   1/6    |f'''(ξ)|
 *   div2 (*)          2   1/3    |f'''(ξ)|
 *
 *   (*) c = 1/3 assumes P'(x0) is evaluated at the first node of x0, x0+h,
 *       x0+2h  (error = f'''/6 · (x0-x1)(x0-x2) = h²/3 · f'''). If your
 *       compute.js evaluates P' at the middle node, change c to 1/6.
 *
 * Nothing in this file imports anything, so it can be unit-tested alone.
 * The function f and its derivatives are supplied through a "provider":
 *     { f(t), d2(t), d3(t) }   (d2 / d3 may be null when unavailable)
 */

export const EPS = Number.EPSILON; // 2.220446049250313e-16
export const PLOT_FLOOR = 1e-17;

const FIRST_ORDER = ["forward", "backward", "div1"];

/** Theoretical convergence order of a method. */
export function expectedOrder(method) {
  return FIRST_ORDER.includes(method) ? 1 : 2;
}

/**
 * Clamp an error to a tiny positive floor so it can be drawn on a log axis.
 * Exact zeros (e.g. central difference of x² ) become `floor`.
 * Non-finite values return NaN so the caller can drop them.
 */
export function clampForLog(value, floor = PLOT_FLOOR) {
  if (typeof value !== "number" || !Number.isFinite(value)) return NaN;
  return Math.max(Math.abs(value), floor);
}

/** Truncation-error model constants for a method. */
export function truncationModel(method) {
  switch (method) {
    case "forward":
    case "backward":
    case "div1":
      return { c: 1 / 2, p: 1, derivativeOrder: 2 };
    case "central":
      return { c: 1 / 6, p: 2, derivativeOrder: 3 };
    case "div2":
      return { c: 1 / 3, p: 2, derivativeOrder: 3 };
    default:
      return null;
  }
}

/** Interval [a, b] that contains every stencil point (and so every ξ). */
export function stencilRange(method, x, h) {
  switch (method) {
    case "backward":
      return [x - h, x];
    case "central":
      return [x - h, x + h];
    case "div2":
      return [x, x + 2 * h];
    default: // forward, div1
      return [x, x + h];
  }
}

/** max |fn(t)| over n sample points in [a, b]; null if no finite value. */
export function localSup(fn, a, b, n = 5) {
  if (typeof fn !== "function") return null;
  let best = null;
  for (let i = 0; i < n; i++) {
    const t = a + ((b - a) * i) / (n - 1);
    let v;
    try {
      v = fn(t);
    } catch {
      continue;
    }
    if (typeof v === "number" && Number.isFinite(v)) {
      const m = Math.abs(v);
      if (best === null || m > best) best = m;
    }
  }
  return best;
}

/**
 * Theoretical truncation bound
 *   forward/backward: |h/2 · f''(ξ)|,  central: |h²/6 · f'''(ξ)|
 * ξ is unknown, so |f^(k)| is maximised over the stencil interval.
 * Returns null when the needed derivative is not available.
 */
export function truncationBound(method, h, x, provider) {
  const model = truncationModel(method);
  if (!model || !provider) return null;
  const dFn = model.derivativeOrder === 2 ? provider.d2 : provider.d3;
  const [a, b] = stencilRange(method, x, h);
  const M = localSup(dFn, a, b);
  if (M === null) return null;
  return model.c * Math.pow(h, model.p) * M;
}

/** Round-off model ε · |f| / h  (|f| = largest |f| over the stencil). */
export function roundoffBound(method, h, x, provider) {
  if (!provider) return null;
  const [a, b] = stencilRange(method, x, h);
  const F = localSup(provider.f, a, b, 3);
  if (F === null) return null;
  return (EPS * F) / h;
}

/**
 * Optimal step size from minimising  c·M·h^p + ε|f|/h :
 *     h* = ( ε|f| / (p·c·M) )^(1/(p+1))
 *   forward/backward:  sqrt(2 ε |f| / |f''|)   ~ √ε   ≈ 1e-8
 *   central:           cbrt(3 ε |f| / |f'''|)  ~ ε^⅓ ≈ 6e-6
 * When f, f'' or f''' are unusable (zero / NaN / missing) the textbook
 * rule  √ε·max(1,|x|)  or  ε^⅓·max(1,|x|)  is returned instead.
 */
export function optimalStep(method, x, provider) {
  const model = truncationModel(method);
  const scale = Math.max(1, Math.abs(x));
  const rule =
    (model && model.p === 1 ? Math.sqrt(EPS) : Math.cbrt(EPS)) * scale;
  const fallback = {
    h: rule,
    rule,
    source: "rule-of-thumb",
    note: "Derivatives unavailable or zero at x; used √ε / ε^(1/3) scaled by max(1,|x|).",
  };
  if (!model || !provider) return fallback;

  const dFn = model.derivativeOrder === 2 ? provider.d2 : provider.d3;
  let F, M;
  try {
    F = Math.abs(provider.f(x));
    M = typeof dFn === "function" ? Math.abs(dFn(x)) : NaN;
  } catch {
    return fallback;
  }
  if (!(F > 0) || !(M > 0) || !Number.isFinite(F) || !Number.isFinite(M))
    return fallback;

  const h = Math.pow((EPS * F) / (model.p * model.c * M), 1 / (model.p + 1));
  return {
    h,
    rule,
    source: "analytic",
    note: "h* from minimising truncation + round-off.",
  };
}

const rawErr = (p) =>
  typeof p.rawError === "number" ? p.rawError : p.absError;

/**
 * Empirical optimal h = the h with the smallest measured error.
 * Ties (e.g. many exact zeros) resolve to the LARGEST h, because a larger h
 * with the same error is always the better recommendation.
 * `robust` is the same search on a 3-point median-filtered log-error, which
 * ignores a single lucky cancellation; the raw minimum is still reported.
 */
export function empiricalOptimalStep(series) {
  const pts = series.filter(
    (p) => Number.isFinite(rawErr(p)) && rawErr(p) >= 0,
  );
  if (pts.length === 0) return null;

  let best = pts[0];
  for (const p of pts) {
    const e = rawErr(p);
    const b = rawErr(best);
    if (e < b || (e === b && p.h > best.h)) best = p;
  }

  // Robust variant: median of 3 neighbours on the clamped error.
  const logs = pts.map((p) => Math.log10(clampForLog(rawErr(p))));
  let robust = null;
  let robustVal = Infinity;
  for (let i = 1; i < pts.length - 1; i++) {
    const m = [logs[i - 1], logs[i], logs[i + 1]].sort((a, b) => a - b)[1];
    if (m < robustVal) {
      robustVal = m;
      robust = pts[i];
    }
  }

  return {
    h: best.h,
    absError: rawErr(best),
    exact: rawErr(best) === 0,
    robustH: robust ? robust.h : best.h,
  };
}

/** Least-squares line y = a + b·x. */
function linearFit(xs, ys) {
  const n = xs.length;
  const mx = xs.reduce((s, v) => s + v, 0) / n;
  const my = ys.reduce((s, v) => s + v, 0) / n;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (xs[i] - mx) ** 2;
    sxy += (xs[i] - mx) * (ys[i] - my);
    syy += (ys[i] - my) ** 2;
  }
  const slope = sxy / sxx;
  return {
    slope,
    intercept: my - slope * mx,
    r2: syy === 0 ? 1 : (sxy * sxy) / (sxx * syy),
  };
}

/**
 * Observed order of convergence: slope of log10(error) vs log10(h) over the
 * truncation-dominated region (h ≥ factor · hRef, error above round-off).
 * Expect ≈1 for forward/backward/div1 and ≈2 for central/div2.
 */
export function observedOrder(series, method, opts = {}) {
  const {
    hRef = null,
    factor = 10,
    minPoints = 4,
    minError = 1e-13,
    hMax = 1,
    accept = null, // optional predicate (point) => boolean
  } = opts;
  const expected = expectedOrder(method);

  const pts = series.filter((p) => {
    const e = rawErr(p);
    return (
      Number.isFinite(e) &&
      e > minError &&
      p.h > 0 &&
      p.h <= hMax &&
      (hRef === null || p.h >= factor * hRef) &&
      (accept === null || accept(p))
    );
  });

  if (pts.length < minPoints) {
    return {
      slope: null,
      expected,
      count: pts.length,
      ok: false,
      reason:
        "Not enough truncation-dominated points (error is exactly 0 or already at round-off level).",
    };
  }

  const xs = pts.map((p) => Math.log10(p.h));
  const ys = pts.map((p) => Math.log10(rawErr(p)));
  const fit = linearFit(xs, ys);
  const hs = pts.map((p) => p.h);

  return {
    slope: fit.slope,
    intercept: fit.intercept,
    r2: fit.r2,
    count: pts.length,
    hRange: [Math.min(...hs), Math.max(...hs)],
    expected,
    deviation: Math.abs(fit.slope - expected),
    ok: Math.abs(fit.slope - expected) < 0.25,
  };
}

/** Local order between consecutive points: log(E1/E2)/log(h1/h2). */
export function pairwiseOrders(series) {
  const out = [];
  for (let i = 1; i < series.length; i++) {
    const e1 = rawErr(series[i - 1]);
    const e2 = rawErr(series[i]);
    const h1 = series[i - 1].h;
    const h2 = series[i].h;
    if (e1 > 0 && e2 > 0 && h1 !== h2) {
      out.push({ h: h2, order: Math.log(e1 / e2) / Math.log(h1 / h2) });
    }
  }
  return out;
}

/**
 * Full analysis of one error series.
 * @returns {{
 *   method:string, expectedOrder:number,
 *   points:{h:number, measured:number, rawError:number,
 *           truncation:number|null, roundoff:number|null, bound:number|null}[],
 *   hOptTheory:object, hOptEmpirical:object|null, order:object,
 *   pairwise:object[], warnings:string[]
 * }}
 */
export function analyzeSeries(series, method, x, provider, opts = {}) {
  const warnings = [];

  if (!Array.isArray(series) || series.length === 0) {
    return {
      method,
      expectedOrder: expectedOrder(method),
      points: [],
      hOptTheory: optimalStep(method, x, provider),
      hOptEmpirical: null,
      order: {
        slope: null,
        expected: expectedOrder(method),
        ok: false,
        reason: "Empty series.",
      },
      pairwise: [],
      warnings: [
        "No valid error points (invalid input, or every stencil was unusable).",
      ],
    };
  }

  if (!provider) {
    warnings.push(
      "Derivative provider unavailable: theoretical bounds are skipped; h* uses the rule of thumb.",
    );
  } else {
    const model = truncationModel(method);
    const dFn = model.derivativeOrder === 2 ? provider.d2 : provider.d3;
    if (typeof dFn !== "function") {
      warnings.push(
        `f^(${model.derivativeOrder}) is not available: truncation bound skipped.`,
      );
    }
  }

  const points = series.map((p) => {
    const trunc = provider ? truncationBound(method, p.h, x, provider) : null;
    const round = provider ? roundoffBound(method, p.h, x, provider) : null;
    return {
      h: p.h,
      measured: p.absError,
      rawError: rawErr(p),
      truncation: trunc,
      roundoff: round,
      bound: trunc !== null && round !== null ? trunc + round : null,
    };
  });

  const hOptTheory = optimalStep(method, x, provider);
  const hOptEmpirical = empiricalOptimalStep(series);
  // With derivatives available, fit only where the truncation term clearly
  // dominates round-off (a zero error constant, e.g. central difference of x²,
  // then yields "no points" instead of a slope fitted to pure round-off noise).
  const dominant = new Set(
    points
      .filter(
        (q) =>
          q.truncation !== null &&
          q.roundoff !== null &&
          q.truncation > 10 * q.roundoff,
      )
      .map((q) => q.h),
  );
  const order = observedOrder(series, method, {
    hRef: hOptTheory.h,
    accept: provider ? (p) => dominant.has(p.h) : null,
    ...opts,
  });

  if (provider && order.slope === null) {
    warnings.push(
      "No truncation-dominated region: the error constant is 0 at this x (method exact for f) or the data are at round-off level. Order fit skipped.",
    );
  }
  if (hOptEmpirical && hOptEmpirical.exact) {
    warnings.push(
      "The measured error is exactly 0 for some h (the method is exact for this f, e.g. central difference of x²). Zeros are clamped to 1e-17 for the log plot; the order fit is not meaningful.",
    );
  }
  if (order.slope !== null && !order.ok) {
    warnings.push(
      `Observed order ${order.slope.toFixed(2)} differs from the theoretical ${order.expected}: f may not be smooth at x, or the derivative vanishes there (error constant is 0).`,
    );
  }
  if (hOptEmpirical && hOptTheory.h > 0) {
    const ratio = hOptEmpirical.h / hOptTheory.h;
    if (ratio > 100 || ratio < 0.01) {
      warnings.push(
        "Empirical and theoretical h* differ by more than two decades; check robustH and the plot.",
      );
    }
  }

  return {
    method,
    expectedOrder: expectedOrder(method),
    points,
    hOptTheory,
    hOptEmpirical,
    order,
    pairwise: pairwiseOrders(series),
    warnings,
  };
}
