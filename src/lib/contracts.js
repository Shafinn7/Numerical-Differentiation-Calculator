/**
 * @fileoverview Shared data contracts and method metadata for the
 * Numerical Differentiation Calculator (team DHCP Next).
 */

/**
 * Supported numerical differentiation method identifiers.
 * @typedef {'forward' | 'backward' | 'central' | 'div1' | 'div2'} MethodId
 */

/**
 * A single sample point evaluated on f(x) and used by a differentiation stencil.
 * @typedef {Object} SamplePoint
 * @property {number} x - Sample x-coordinate.
 * @property {number} y - Function value f(x) at the sample coordinate.
 * @property {string} [label] - Optional stencil label (e.g. "x0", "x0 + h").
 */

/**
 * Result returned by a numerical differentiation solver for one method.
 * @typedef {Object} DiffResult
 * @property {MethodId} method - Method identifier.
 * @property {number} x - Evaluation point x0.
 * @property {number} h - Step size h > 0.
 * @property {number} value - Approximated first derivative f'(x0).
 * @property {SamplePoint[]} samplePoints - Stencil points used in the formula.
 * @property {number} [exact] - Exact analytical derivative f'(x0), if known.
 * @property {number} [absError] - Absolute error |value - exact|.
 * @property {number} [relError] - Relative error |value - exact| / |exact|.
 * @property {string} [error] - Human-readable error message if computation failed.
 */

/**
 * Single data point in an error-vs-step-size convergence series.
 * @typedef {Object} ErrorSeriesPoint
 * @property {number} h - Step size.
 * @property {number} absError - Absolute error at step size h.
 */

/**
 * Metadata describing a differentiation method for UI and documentation.
 * @typedef {Object} MethodDescriptor
 * @property {MethodId} id - Unique method identifier.
 * @property {string} name - Full display name.
 * @property {string} shortName - Compact label for badges and legends.
 * @property {string} order - Truncation error order (e.g. "O(h)").
 * @property {string} formula - KaTeX-compatible LaTeX formula string.
 * @property {string} description - Brief explanation of the stencil.
 */

/**
 * Ordered list of all supported numerical differentiation methods.
 * @type {readonly MethodDescriptor[]}
 */
export const METHODS = Object.freeze([
  {
    id: 'forward',
    name: 'Forward Difference',
    shortName: 'Forward',
    order: 'O(h)',
    formula: "\\frac{f(x_0 + h) - f(x_0)}{h}",
    description: 'Two-point stencil using x0 and x0 + h.',
  },
  {
    id: 'backward',
    name: 'Backward Difference',
    shortName: 'Backward',
    order: 'O(h)',
    formula: "\\frac{f(x_0) - f(x_0 - h)}{h}",
    description: 'Two-point stencil using x0 - h and x0.',
  },
  {
    id: 'central',
    name: 'Central Difference',
    shortName: 'Central',
    order: 'O(h^2)',
    formula: "\\frac{f(x_0 + h) - f(x_0 - h)}{2h}",
    description: 'Symmetric two-point stencil using x0 - h and x0 + h.',
  },
  {
    id: 'div1',
    name: '1st Divided Difference',
    shortName: 'Div. Diff 1',
    order: 'O(h)',
    formula: "f[x_0, x_1] = \\frac{f(x_1) - f(x_0)}{x_1 - x_0}",
    description: 'First-order Newton divided difference across [x0, x1].',
  },
  {
    id: 'div2',
    name: '2nd Divided Difference',
    shortName: 'Div. Diff 2',
    order: 'O(h^2)',
    formula: "f[x_0, x_1] + f[x_0, x_1, x_2](x - x_1)",
    description: 'Second-order Newton interpolating derivative using three nodes.',
  },
]);

/**
 * Lookup map from MethodId to its descriptor.
 * @type {Record<MethodId, MethodDescriptor>}
 */
export const METHOD_MAP = /** @type {Record<MethodId, MethodDescriptor>} */ (
  Object.freeze(Object.fromEntries(METHODS.map((m) => [m.id, m])))
);
