# Numerical Differentiation Calculator — Numerical Core

This branch contains my part of the Numerical Differentiation Calculator project: expression parsing, input validation, numerical differentiation methods, exact derivative error calculation, and unit tests.

## Files

- `src/lib/numerical/parser.js` — parses the function string using `mathjs` (`parse` and `compile`, no `eval`), checks the AST against a whitelist of allowed symbols (`x`, `pi`, `e`), operators, and standard math functions, maps `ln(...)` to `log(...)`, and catches complex/NaN/Infinity results.
- `src/lib/numerical/methods.js` — implements the five methods (`forward`, `backward`, `central`, `div1`, `div2`) using a shared stencil evaluation helper.
- `src/lib/numerical/compute.js` — validates `x` and `h`, computes the symbolic exact derivative with `math.derivative` (returns `undefined` if it cannot be differentiated or evaluated), calculates `absError` and `relError`, and returns a `DiffResult`.
- `src/lib/engine.js` — connects the UI to `compute()` in `src/lib/numerical/compute.js`.
- `src/lib/numerical/compute.test.js` — Vitest unit tests for known derivatives (`sin(x)`, `x^3`, `exp(x)`, `ln(x)`), error edge cases, singularities, complex outputs, and parser whitelist checks.

## Notes on the Implementation

- **Second divided difference (`div2`):** Since `f[x0, x1, x2]` by itself approximates `f''(x0) / 2` instead of `f'(x0)`, `div2` returns the derivative of the 3-point Newton quadratic at `x0`: `f[x0, x1] - h * f[x0, x1, x2]`. This is `O(h^2)` accurate and matches the quadratic curve shown on the plot.
- **Relative error:** When `exact === 0`, `relError` is returned as `undefined` instead of dividing by zero.
- **Discontinuities and complex values:** Every stencil point is checked to make sure `f(x)` is a finite real number. Cases like `1/x` at `0` or `sqrt(-1)` return an error message instead of crashing or returning `Infinity`.

## Running

```bash
npm install
npm test
npm run dev
```

Open `http://localhost:3000` in your browser after running `npm run dev`.
