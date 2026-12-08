# User Guide — Numerical Differentiation Calculator

## 1. What this software does

The Numerical Differentiation Calculator estimates the first derivative $f'(x_0)$ of a mathematical expression $f(x)$ entered in terms of `x`. It updates live as you type or adjust parameters, allowing you to compare up to five numerical methods side by side, inspect secant/interpolating overlays and sample points on an interactive plot, animate step-size convergence, and analyze truncation vs. round-off error on a log-log plot.

---

## 2. Calculator workspace: step-by-step

The main **Calculator** page (`/`) updates **live**—there is no **Calculate** button and no mode switch.

1. **Enter a function $f(x)$:** Type a math.js expression in the **Function f(x)** input (e.g., `sin(x) + 0.5 * x^2`, `x^3`, `exp(x)`, `ln(x)`). A live KaTeX preview renders below the input, or an inline syntax error appears if the expression is invalid.
2. **Set the evaluation point $x_0$:** Type a number in **Point $x_0$**, or click anywhere on the plotted curve to move $x_0$ to that coordinate.
3. **Adjust the step size $h$:** Use the logarithmic **Step size $h$** slider (`1e-8` to `1`) or type a value directly into the synced numeric field (debounced by `100 ms`).
4. **Select methods:** Check any combination of the **five** supported methods in **Inputs & Methods** (on mobile viewports, open the **Inputs** drawer from the top bar).
5. **Inspect the Function & Stencil Plot:** Zoom and pan directly on the plot, toggle overlays, or run the convergence animation. Click **Reset view** (appears after zooming/panning) to return to the default range.
6. **Review Results & Error Plot:** Switch between the **Results** tab and the **Error plot** tab (shown inline on desktop, or via the bottom **Results & Error Convergence** sheet on tablet/mobile).
7. **Share or export:** Use **Copy link** in the top bar to copy a permalink (`?fn=...&x=...&h=...&methods=...`), or use the export buttons on the plot and results panels.

### Supported expression syntax & validation rules

Per `src/lib/numerical/parser.js` and `src/lib/numerical/compute.js`:
- **Allowed symbols:** `x`, `pi`, and `e` only.
- **Allowed operators:** `+`, `-`, `*`, `/`, `^`.
- **Allowed functions:** Trigonometric (`sin`, `cos`, `tan`, `csc`, `sec`, `cot`, `asin`, `acos`, `atan`, `acsc`, `asec`, `acot`), hyperbolic (`sinh`, `cosh`, `tanh`, `csch`, `sech`, `coth`, `asinh`, `acosh`, `atanh`, `acsch`, `asech`, `acoth`), exponential/logarithmic (`exp`, `log`, `ln` — normalized to `log`, `log10`, `log2`), and algebraic/rounding (`sqrt`, `cbrt`, `abs`, `sign`, `ceil`, `floor`, `round`, `pow`, `nthRoot`, `max`, `min`).
- **Step size $h$:** Must be positive and finite (`1e-8` to `1` in the UI slider/input).
- **Real finite values:** Every required stencil point for a selected method must evaluate to a finite real number (`ln(x)` requires $x > 0$, `1/x` is undefined at $x = 0$, etc.).

---

## 3. The five differentiation methods

All five methods estimate the first derivative $f'(x_0)$:

1. **Forward Difference (`forward`):**
   `[f(x0 + h) - f(x0)] / h` — $O(h)$ truncation error; uses $x_0$ and $x_0 + h$.
2. **Backward Difference (`backward`):**
   `[f(x0) - f(x0 - h)] / h` — $O(h)$ truncation error; uses $x_0 - h$ and $x_0$.
3. **Central Difference (`central`):**
   `[f(x0 + h) - f(x0 - h)] / (2h)` — $O(h^2)$ truncation error for smooth functions; uses $x_0 - h$ and $x_0 + h$.
4. **1st Divided Difference (`div1`):**
   `f[x0, x1] = (f(x1) - f(x0)) / (x1 - x0)` with $x_1 = x_0 + h$ — $O(h)$ first-order Newton divided difference across $[x_0, x_1]$.
5. **2nd Divided Difference (`div2`):**
   `P2'(x0) = f[x0, x1] - h * f[x0, x1, x2]` with $x_1 = x_0 + h$ and $x_2 = x_0 + 2h$ — $O(h^2)$ derivative of the 3-point Newton quadratic $P_2(x)$ at the first node $x_0$ (team convention: raw $f[x_0, x_1, x_2]$ approximates $f''(x_0)/2$, not $f'(x_0)$).

---

## 4. Plot controls, animation, results, and exports

### Function & Stencil Plot
- **Interactive navigation:** Drag to zoom and pan; click on the curve to set $x_0$; click **Reset view** to restore the automatic range.
- **Comparison overlay & style controls:** Toggle **Comparison overlay** (exact tangent line plus method secants / $P_2(x)$ parabola), **Markers** (stencil sample points), **Grid**, and **Width** (`1.5px`, `2px`, `3px`, `4px`).
- **Convergence animation:** Play/pause and speed controls shrink $h$ geometrically down to the current target $h$ (respecting `prefers-reduced-motion`).
- **Plot export:** Export the current graph as **PNG** or **SVG**.

### Results tab
- **Comparison table:** Displays each selected method's approximation, the symbolic exact derivative (via `math.js` `derivative`), absolute error, relative error, and a **Confidence** badge (`High` for rel. error $< 10^{-4}$, `Moderate` for $< 10^{-1}$, `Low` otherwise, `N/A` when undefined, `Error` on failure).
- **Best badge:** Highlights the valid method with the lowest absolute error.
- **Precision selector:** Switch between `4`, `6`, `8`, or `12` digits.
- **Exports:** Download **CSV** (`differentiation-results.csv`) or **JSON** (`differentiation-results.json`), or click **Copy LaTeX** to copy substituted LaTeX formulas.

### Error plot tab
- **Log-log convergence plot:** Plots absolute error vs. step size $h$ (from $10^{-1}$ down to $10^{-14}$), along with $O(h)$ and $O(h^2)$ reference slopes and the **Recommended $h^*$** marker where error is minimized before floating-point round-off dominates.
- **Exports:** Download **PNG**, **SVG**, **CSV** (`error-series.csv`), or **JSON** (`error-series.json`).

### Navigation, theme, and sharing
- **Pages:** **Calculator** (`/`), **Tutorial** (`/tutorial` — interactive walkthrough with live embedded plots for each method), and **Examples** (`/examples` — currently a placeholder route).
- **Theme:** Light/dark mode toggle in the header.
- **Permalinks:** **Copy link** syncs `fn`, `x`, `h`, and `methods` to the URL query string.

---

## 5. Troubleshooting

| Problem | Actual error message / symptom | What to do |
| :--- | :--- | :--- |
| Empty expression | `"Function expression is empty."` (compute) / `"Enter an expression in terms of x..."` (input) | Enter a valid expression in `x` (e.g., `sin(x)` or `x^2`). |
| Syntax error | `"Syntax error: ..."` | Fix mismatched parentheses, missing operators (use `2*x` if needed), or typos. |
| Unsupported symbol | `'Unsupported symbol "<name>". Only x, pi, and e are allowed.'` | Use `x` as the variable; only `pi` and `e` are allowed as constants. |
| Unsupported function / operator | `'Unsupported function "<name>".'` or `'Unsupported operator "<op>".'` | Use only whitelisted math.js functions and `+`, `-`, `*`, `/`, `^`. |
| Invalid $x_0$ or $h$ | `"Evaluation point x must be a finite number."` / `"Step size h must be a positive finite number."` | Enter finite numbers with $h > 0$ (UI slider range `1e-8` to `1`). |
| Domain / complex / singularity error | `"Function evaluated to a complex number at one or more sample points."` or `"Function is undefined or non-finite at one or more sample points."` | Adjust $x_0$ or $h$ so all stencil points stay in the real domain (e.g., $x > 0$ for `ln(x)`, avoid $x = 0$ for `1/x`). |
| Non-differentiable corner (e.g., `abs(x)` at $x=0$) | Exact derivative is `—` (`undefined`); one-sided slopes disagree (`+1` vs `-1`) while central gives `0`. | Do not treat a zero central difference as proof that $f'(x_0)$ exists. |
| Relative error shows `—` / `N/A` | Exact derivative is `0` or `undefined` (division by zero avoided). | Use **Abs. Error** when an exact derivative is known, or inspect convergence on the **Error plot**. |

---

## 6. Planned features (not yet implemented)

The following items are **Planned** and not currently available in the running application:
- **Dataset / CSV Upload Mode:** Uploading CSV files, manual $(x, y)$ table input, column mapping, duplicate-$x$ / missing-value row validation, and unequal-spacing divided-difference evaluation (datasets in `public/datasets/` and `src/data/datasets.js` are prepared for future integration).
- **Curated Examples & Applications Page:** Wiring `src/data/examples.js` and `src/data/applications.js` into `/examples` (currently a placeholder page).
