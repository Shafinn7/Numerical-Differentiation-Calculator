# Part 1 — Mathematical Examples and Verified Reference Values

## Purpose
This package supplies known-answer examples for the Numerical Differentiation Calculator. It gives the team a common mathematical reference for checking its numerical engine.

## Formulae
For a function f and step size h:

- Forward: `D+ = (f(x+h) - f(x))/h` — truncation error O(h).
- Backward: `D- = (f(x) - f(x-h))/h` — truncation error O(h).
- Central: `D0 = (f(x+h) - f(x-h))/(2h)` — truncation error O(h^2) for sufficiently smooth functions.
- Absolute error: `|D_numeric - D_exact|`.
- Relative error: `absolute error / |D_exact|`; it is undefined when `D_exact = 0`.

## Worked results

| ID | Function | x | h | Exact derivative | Forward | Backward | Central |
|---|---|---:|---:|---:|---:|---:|---:|
| EX-01 | x² | 2 | 0.1 | 4 | 4.1 | 3.9 | 4.0 |
| EX-02 | x³ | 2 | 0.1 | 12 | 12.61 | 11.41 | 12.01 |
| EX-03 | sin(x) | 1 | 0.01 | 0.5403023058681398 | 0.536085981011869 | 0.544500620737598 | 0.540293300874733 |
| EX-04 | exp(x) | 0 | 0.01 | 1 | 1.00501670841679 | 0.995016625083189 | 1.00001666674999 |
| EX-05 | ln(x) | 0.1 | 0.001 | 10 | 9.95033085316788 | 10.0503358535016 | 10.0003333533347 |
| EX-06 | x³ | 0 | 0.01 | 0 | 0.0001 | 0.0001 | 0.0001 |
| EX-07 | abs(x) | 0 | 0.01 | Does not exist | 1 | -1 | 0 |
| EX-08 | 1/x | 0.1 | 0.001 | -100 | -99.0099009900991 | -101.0101010101 | -100.0100010001 |
| EX-09 | 1/(1+x²) | 1 | 0.01 | -0.5 | -0.49750012375625596 | -0.5024998737437558 | -0.4999999987500059 |

Values are rounded for display. The JSON and JavaScript files preserve more digits.

## Important interpretation and traps

### EX-01: quadratic
The central difference is exactly 4 in exact arithmetic for a quadratic function. The tiny floating-point difference from 4 may appear in actual JavaScript output.

### EX-06: exact derivative is zero
The relative error must not be calculated because it divides by zero. Report it as `null`, `N/A`, or a clearly worded unavailable state. The absolute error remains meaningful.

### EX-07: abs(x) at zero
The forward slope is +1 and backward slope is -1. The central quotient is 0, but the derivative does not exist because the one-sided derivatives disagree. A central result alone must not be treated as proof of differentiability.

### EX-10 and EX-11: invalid domains
- `ln(-1)` is not real-valued.
- `1/0` is undefined.
The application should return a clear validation error/status, not a misleading finite derivative.

## Divided-difference reference note
For nodes x0, x1, x2, the Newton quadratic is:

`P2(x) = f(x0) + f[x0,x1](x-x0) + f[x0,x1,x2](x-x0)(x-x1)`

Its derivative at x0 is:

`P2'(x0) = f[x0,x1] + f[x0,x1,x2](x0-x1)`

This formula matters because the second divided difference is a coefficient of the interpolation polynomial; it is not itself the first derivative.

For the unequal nodes (0,0), (1,1), (3,9), the data lie on y=x². The Newton quadratic is x² and its derivative at x=1 is 2. This is a useful dataset test, but it is not a function-input finite-difference test.

## Method conventions
For uniform step size `h` with `x1 = x0 + h` and `x2 = x0 + 2h`:

- **`div1` (First Divided Difference):** `f[x0, x1] = (f(x1) - f(x0)) / h`, which is `O(h)`-accurate for `f'(x0)` and equals the forward difference.
- **`div2` (Second Divided Difference convention):** `P2'(x0) = f[x0, x1] - h * f[x0, x1, x2]`, where `f[x0, x1, x2] = (f[x1, x2] - f[x0, x1]) / (2h)`.

Raw `f[x0, x1, x2]` is **not** a first-derivative approximation—by Taylor expansion it approximates `f''(x0) / 2`. Because this calculator compares first-derivative approximations (`O(h)` vs `O(h^2)`) and plots the 3-point Newton quadratic `P2(x)`, `div2` evaluates `P2'(x0)`, which is `O(h^2)`-accurate for `f'(x0)` and matches the tangent slope of `P2(x)` at `x0`.

## Integration contract
This package deliberately uses its own example object shape:
`{ id, expression, x, h, exactDerivative, expectedStatus, ... }`

Do not assume this is the repository's existing API. Map these fields to the project's agreed `DiffResult` / compute signature in an adapter, or adjust the object keys after checking the actual source code. Do not change the agreed shared `DiffResult` contract merely to fit this file.

## Running the independent reference tests
These tests use JavaScript built-ins and Vitest. They verify the reference table itself, not the project's numerical engine.

If Vitest is already installed:
`npx vitest run reference-check.test.js`

If Vitest is not installed, do not add dependencies blindly; ask the team to use its existing test setup or run the formulas manually.

## Acceptance checklist
- [ ] Every example ID is unique.
- [ ] Every valid example's evaluation point and required stencil points are in-domain.
- [ ] Numerical engine output is compared with the analytical derivative using a tolerance.
- [ ] Relative error is unavailable when exact derivative is zero.
- [ ] Non-differentiability is not confused with a zero central quotient.
- [ ] Invalid-domain inputs produce a clear error/status.
- [ ] Unequal-spaced dataset testing uses actual nodes, not an equal-spacing formula.
- [ ] The project team has checked field names against its actual source code.
