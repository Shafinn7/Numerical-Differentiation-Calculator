/**
 * @fileoverview Safe math.js expression parsing, AST whitelist validation,
 * and real-valued evaluation helpers for the numerical differentiation core.
 */

import { FunctionNode, isComplex, parse } from 'mathjs';

/**
 * Symbols allowed inside user-entered f(x) expressions.
 * Only the independent variable `x` and the constants `pi` and `e` are permitted.
 * @type {ReadonlySet<string>}
 */
export const ALLOWED_SYMBOLS = new Set(['x', 'pi', 'e']);

/**
 * Standard mathematical operators permitted in expressions.
 * @type {ReadonlySet<string>}
 */
export const ALLOWED_OPERATORS = new Set(['+', '-', '*', '/', '^']);

/**
 * Whitelisted standard math functions supported by math.js.
 * `ln` is accepted as an alias for natural logarithm (`log`).
 * @type {ReadonlySet<string>}
 */
export const ALLOWED_FUNCTIONS = new Set([
  // Trigonometric and inverse trigonometric
  'sin',
  'cos',
  'tan',
  'csc',
  'sec',
  'cot',
  'asin',
  'acos',
  'atan',
  'acsc',
  'asec',
  'acot',
  // Hyperbolic and inverse hyperbolic
  'sinh',
  'cosh',
  'tanh',
  'csch',
  'sech',
  'coth',
  'asinh',
  'acosh',
  'atanh',
  'acsch',
  'asech',
  'acoth',
  // Exponential and logarithmic
  'exp',
  'log',
  'ln',
  'log10',
  'log2',
  // Algebraic, powers, roots, and rounding
  'sqrt',
  'cbrt',
  'abs',
  'sign',
  'ceil',
  'floor',
  'round',
  'pow',
  'nthRoot',
  'max',
  'min',
]);

/**
 * Recursively validate a math.js AST node against the symbol, function,
 * operator, and syntax whitelist. Returns an error message or null if valid.
 *
 * @param {import('mathjs').MathNode} node
 * @returns {string | null}
 */
function validateAstNode(node) {
  switch (node.type) {
    case 'ParenthesisNode': {
      const paren = /** @type {import('mathjs').ParenthesisNode} */ (node);
      return validateAstNode(paren.content);
    }

    case 'ConstantNode': {
      const constant = /** @type {import('mathjs').ConstantNode} */ (node);
      if (typeof constant.value !== 'number' || !Number.isFinite(constant.value)) {
        return 'Only finite numeric constants are allowed in expressions.';
      }
      return null;
    }

    case 'SymbolNode': {
      const sym = /** @type {import('mathjs').SymbolNode} */ (node);
      if (!ALLOWED_SYMBOLS.has(sym.name)) {
        return `Unsupported symbol "${sym.name}". Only x, pi, and e are allowed.`;
      }
      return null;
    }

    case 'OperatorNode': {
      const opNode = /** @type {import('mathjs').OperatorNode} */ (node);
      if (!ALLOWED_OPERATORS.has(opNode.op)) {
        return `Unsupported operator "${opNode.op}".`;
      }
      for (const arg of opNode.args) {
        const err = validateAstNode(arg);
        if (err) return err;
      }
      return null;
    }

    case 'FunctionNode': {
      const fnNode = /** @type {import('mathjs').FunctionNode} */ (node);
      const fnName =
        fnNode.fn && fnNode.fn.type === 'SymbolNode' ? fnNode.fn.name : '';
      if (!fnName || !ALLOWED_FUNCTIONS.has(fnName)) {
        return `Unsupported function "${fnName || 'unknown'}".`;
      }
      if (fnNode.args.length === 0) {
        return `Function "${fnName}" requires at least one argument.`;
      }
      for (const arg of fnNode.args) {
        const err = validateAstNode(arg);
        if (err) return err;
      }
      return null;
    }

    default:
      return `Unsupported expression syntax (${node.type}).`;
  }
}

/**
 * Recursively replace `ln(...)` calls with `log(...)` (math.js natural log)
 * so both numerical evaluation and symbolic differentiation handle `ln(x)`.
 *
 * @param {import('mathjs').MathNode} node
 * @returns {import('mathjs').MathNode}
 */
function normalizeLnCalls(node) {
  const mapped = node.map((child) => normalizeLnCalls(child));
  if (
    mapped.type === 'FunctionNode' &&
    mapped.fn &&
    mapped.fn.type === 'SymbolNode' &&
    mapped.fn.name === 'ln'
  ) {
    return new FunctionNode('log', mapped.args);
  }
  return mapped;
}

/**
 * Parse, whitelist-validate, and compile a function expression in `x`.
 * Never uses `eval`.
 *
 * @param {string} fnString
 * @returns {{ ok: true, node: import('mathjs').MathNode, compiled: import('mathjs').EvalFunction } | { ok: false, error: string }}
 */
export function parseAndValidate(fnString) {
  if (typeof fnString !== 'string' || !fnString.trim()) {
    return { ok: false, error: 'Function expression is empty.' };
  }

  let parsedNode;
  try {
    parsedNode = parse(fnString.trim());
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to parse function.',
    };
  }

  const validationError = validateAstNode(parsedNode);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  try {
    const normalizedNode = normalizeLnCalls(parsedNode);
    const compiled = normalizedNode.compile();
    return { ok: true, node: normalizedNode, compiled };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to compile function.',
    };
  }
}

/**
 * Coerce a math.js evaluation result to a finite real number, or return a
 * descriptive error for complex numbers, NaN, Infinity, or runtime errors.
 *
 * @param {unknown} raw
 * @returns {{ ok: true, value: number } | { ok: false, error: string }}
 */
export function toFiniteReal(raw) {
  if (isComplex(raw)) {
    if (raw.im !== 0) {
      return {
        ok: false,
        error: 'Function evaluated to a complex number at one or more sample points.',
      };
    }
    return Number.isFinite(raw.re)
      ? { ok: true, value: raw.re }
      : {
          ok: false,
          error: 'Function is undefined or non-finite at one or more sample points.',
        };
  }

  if (typeof raw === 'number') {
    return Number.isFinite(raw)
      ? { ok: true, value: raw }
      : {
          ok: false,
          error: 'Function is undefined or non-finite at one or more sample points.',
        };
  }

  return {
    ok: false,
    error: 'Function did not evaluate to a real number.',
  };
}

/**
 * Safely evaluate a compiled math.js expression at `xVal`, ensuring the result
 * is a finite real number.
 *
 * @param {import('mathjs').EvalFunction} compiled
 * @param {number} xVal
 * @returns {{ ok: true, value: number } | { ok: false, error: string }}
 */
export function evaluateReal(compiled, xVal) {
  try {
    const raw = compiled.evaluate({ x: xVal });
    return toFiniteReal(raw);
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Failed to evaluate function at sample point.',
    };
  }
}
