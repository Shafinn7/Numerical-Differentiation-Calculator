/**
 * @fileoverview Provider of f, f'' and f''' for the theoretical error bounds.
 *
 * Uses math.derivative repeatedly (symbolic). If symbolic differentiation
 * fails for a function (e.g. abs, unsupported node) it falls back to a
 * finite-difference estimate; if even f cannot be parsed it returns null and
 * the analysis simply skips the bounds.
 */

import { parse, derivative } from "mathjs";

/** Make the expression digestible by math.js (ln -> log, π -> pi). */
export function normalizeExpression(s) {
  return String(s)
    .replace(/\bln\s*\(/g, "log(")
    .replace(/\u03c0/g, "pi");
}

function toFn(node) {
  const compiled = node.compile();
  return (t) => {
    try {
      const v = compiled.evaluate({ x: t });
      return typeof v === "number" && Number.isFinite(v) ? v : NaN;
    } catch {
      return NaN;
    }
  };
}

/** Central 3-point f''  (error ~ ε/k², k chosen ~ ε^(1/4)). */
function fdSecond(f) {
  return (t) => {
    const k = 1e-3 * Math.max(1, Math.abs(t));
    return (f(t + k) - 2 * f(t) + f(t - k)) / (k * k);
  };
}

/** Central 5-point f'''  (error ~ ε/k³). */
function fdThird(f) {
  return (t) => {
    const k = 1e-2 * Math.max(1, Math.abs(t));
    return (
      (f(t + 2 * k) - 2 * f(t + k) + 2 * f(t - k) - f(t - 2 * k)) /
      (2 * k * k * k)
    );
  };
}

/**
 * @param {string} fnString
 * @param {{parse?:Function, derivative?:Function}} [deps] injectable for tests
 * @returns {{f:Function,d2:Function|null,d3:Function|null,
 *            sources:{d2:string,d3:string}}|null}
 */
export function createDerivativeProvider(
  fnString,
  deps = { parse, derivative },
) {
  let node;
  let f;
  try {
    node = deps.parse(normalizeExpression(fnString));
    f = toFn(node);
  } catch {
    return null;
  }

  let d2 = null;
  let d3 = null;
  const sources = { d2: "unavailable", d3: "unavailable" };

  try {
    const n1 = deps.derivative(node, "x");
    const n2 = deps.derivative(n1, "x");
    d2 = toFn(n2);
    sources.d2 = "symbolic";
    try {
      const n3 = deps.derivative(n2, "x");
      d3 = toFn(n3);
      sources.d3 = "symbolic";
    } catch {
      /* handled below */
    }
  } catch {
    /* handled below */
  }

  if (d2 === null) {
    d2 = fdSecond(f);
    sources.d2 = "finite-difference";
  }
  if (d3 === null) {
    d3 = fdThird(f);
    sources.d3 = "finite-difference";
  }

  return { f, d2, d3, sources };
}
