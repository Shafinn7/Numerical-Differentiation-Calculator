/**
 * Part 1 — verified mathematical examples for the Numerical Differentiation project.
 *
 * IMPORTANT:
 * - `exactDerivative` is the analytical reference value at `x`.
 * - `h` is selected so the listed forward/backward/central samples are in-domain.
 * - `expectedStatus: "not-differentiable"` is a validation/behavior case, not a
 *   normal numerical-error test.
 * - `expression` uses common math.js-style syntax. Confirm the exact parser syntax
 *   used by your application before wiring these objects into its UI.
 */
export const examples = [
  {
    id: "EX-01",
    title: "Quadratic polynomial",
    category: "polynomial",
    expression: "x^2",
    x: 2,
    h: 0.1,
    exactDerivative: 4,
    derivativeFormula: "f'(x) = 2x",
    expectedStatus: "valid",
    purpose: "Basic known-answer test; central difference is exact for a quadratic in exact arithmetic.",
    domainNotes: "All real x.",
    suggestedMethods: ["central", "div2", "forward", "backward"],
    lesson: "Both the central difference and div2 recover the exact derivative of a quadratic in exact arithmetic."
  },
  {
    id: "EX-02",
    title: "Cubic polynomial",
    category: "polynomial",
    expression: "x^3",
    x: 2,
    h: 0.1,
    exactDerivative: 12,
    derivativeFormula: "f'(x) = 3x^2",
    expectedStatus: "valid",
    purpose: "Compare first-order one-sided methods with the second-order central method.",
    domainNotes: "All real x.",
    suggestedMethods: ["forward", "backward", "central", "div1", "div2"],
    lesson: "Second-order central and div2 approximations are much closer to 12 than first-order forward, backward, or div1."
  },
  {
    id: "EX-03",
    title: "Trigonometric function",
    category: "trigonometric",
    expression: "sin(x)",
    x: 1,
    h: 0.01,
    exactDerivative: 0.5403023058681398,
    derivativeFormula: "f'(x) = cos(x)",
    expectedStatus: "valid",
    purpose: "Smooth nonlinear function; tests trigonometric parsing and approximation accuracy.",
    domainNotes: "All real x; angles are in radians.",
    suggestedMethods: ["central", "div2", "forward"],
    lesson: "With x in radians, second-order central and div2 achieve far smaller errors than first-order forward or div1."
  },
  {
    id: "EX-04",
    title: "Exponential function",
    category: "exponential",
    expression: "exp(x)",
    x: 0,
    h: 0.01,
    exactDerivative: 1,
    derivativeFormula: "f'(x) = exp(x)",
    expectedStatus: "valid",
    purpose: "Tests exponential evaluation and step-size behavior.",
    domainNotes: "All real x.",
    suggestedMethods: ["central", "div2", "forward", "backward"],
    lesson: "At x = 0, exp(x) and its derivative equal 1, making O(h) vs O(h^2) truncation errors easy to compare."
  },
  {
    id: "EX-05",
    title: "Logarithmic function",
    category: "logarithmic",
    expression: "ln(x)",
    x: 0.1,
    h: 0.001,
    exactDerivative: 10,
    derivativeFormula: "f'(x) = 1/x",
    expectedStatus: "valid",
    purpose: "Tests domain-aware evaluation close to the logarithm boundary.",
    domainNotes: "For this central stencil, x-h must remain positive; here 0.1-0.001 > 0.",
    suggestedMethods: ["central", "forward", "div2"],
    lesson: "Near x = 0, step size h must keep x - h positive so all stencil points stay inside the real domain of ln(x)."
  },
  {
    id: "EX-06",
    title: "Zero exact derivative",
    category: "special-case",
    expression: "x^3",
    x: 0,
    h: 0.01,
    exactDerivative: 0,
    derivativeFormula: "f'(x) = 3x^2",
    expectedStatus: "valid",
    purpose: "Checks zero derivative handling. Relative error must be reported as unavailable/undefined.",
    domainNotes: "All real x.",
    suggestedMethods: ["central", "forward", "backward", "div2"],
    lesson: "When the exact derivative is 0, absolute error is still valid while relative error is undefined due to division by zero."
  },
  {
    id: "EX-07",
    title: "Non-differentiable point",
    category: "special-case",
    expression: "abs(x)",
    x: 0,
    h: 0.01,
    exactDerivative: null,
    derivativeFormula: "Left derivative = -1; right derivative = +1",
    expectedStatus: "not-differentiable",
    purpose: "Checks that a symmetric difference of zero is not incorrectly presented as proof that the derivative exists.",
    domainNotes: "The function is defined at x=0, but its derivative does not exist there.",
    suggestedMethods: ["forward", "backward", "central"],
    lesson: "The app should show that forward (+1) and backward (-1) slopes disagree, so a central value of 0 does not mean the derivative exists."
  },
  {
    id: "EX-08",
    title: "Rational function",
    category: "rational",
    expression: "1/x",
    x: 0.1,
    h: 0.001,
    exactDerivative: -100,
    derivativeFormula: "f'(x) = -1/x^2",
    expectedStatus: "valid",
    purpose: "Tests rational evaluation near (but not at) a singularity.",
    domainNotes: "x must not be zero; the selected stencil points stay positive.",
    suggestedMethods: ["central", "div2", "forward"],
    lesson: "Near the singularity at x = 0, the derivative changes rapidly, so small h and O(h^2) methods are needed for accuracy."
  },
  {
    id: "EX-09",
    title: "Rational function with smooth denominator",
    category: "rational",
    expression: "1/(1+x^2)",
    x: 1,
    h: 0.01,
    exactDerivative: -0.5,
    derivativeFormula: "f'(x) = -2x/(1+x^2)^2",
    expectedStatus: "valid",
    purpose: "Additional rational-function test without a real singularity.",
    domainNotes: "All real x.",
    suggestedMethods: ["central", "div2", "forward", "backward"],
    lesson: "Smooth rational functions with no real singularities achieve high accuracy with central and div2."
  },
  {
    id: "EX-10",
    title: "Invalid logarithm domain",
    category: "validation",
    expression: "ln(x)",
    x: -1,
    h: 0.01,
    exactDerivative: null,
    derivativeFormula: "Not applicable: ln(x) is not real-valued for x <= 0",
    expectedStatus: "invalid-domain",
    purpose: "Checks that invalid-domain inputs are rejected cleanly, not converted into misleading numbers.",
    domainNotes: "The evaluation point and required stencil values are outside the real domain.",
    suggestedMethods: ["forward", "backward", "central"],
    lesson: "Because ln(-1) is not real-valued, the app should show a domain validation error instead of a numeric derivative."
  },
  {
    id: "EX-11",
    title: "Singularity at evaluation point",
    category: "validation",
    expression: "1/x",
    x: 0,
    h: 0.01,
    exactDerivative: null,
    derivativeFormula: "Not applicable: f(0) is undefined",
    expectedStatus: "invalid-domain",
    purpose: "Checks division-by-zero/singularity handling.",
    domainNotes: "The function itself is undefined at x=0.",
    suggestedMethods: ["forward", "backward", "central"],
    lesson: "Because 1/0 is undefined at x = 0, the app should show a domain/evaluation error instead of a numeric derivative."
  }
];

export function getExampleById(id) {
  return examples.find((example) => example.id === id) ?? null;
}
