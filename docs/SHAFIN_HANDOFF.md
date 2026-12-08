# Shafin — Documentation and Practical Example Handoff

## Primary responsibilities
- Maintain mathematical reference examples, datasets, and independent reference values.
- Provide verified expected values and integration tests against the app's numerical engine.
- Prepare practical application examples and end-user documentation.

## Status checklist
- [x] Place Part 1, Part 2, and Part 3 data/docs into `src/data/`, `public/datasets/`, `docs/`, and `src/lib/tests/`.
- [x] Exclude `_incoming/` in `.git/info/exclude` without modifying `.gitignore` or root `README.md`.
- [x] Verify `APP-01`, `APP-02`, and `APP-03` worked values in `src/data/applications.js` and `docs/PRACTICAL_APPLICATIONS.md` against independent script output and `EX-03`.
- [x] Compute and add `div1` and `div2` (`P2'(x0)` convention) reference values to `src/data/reference/reference-values.js` and `reference-values.json`.
- [x] Add `suggestedMethods` and `lesson` fields to `src/data/examples.js`, document method conventions in `docs/math/MATHEMATICAL_REFERENCE.md`, and extend `src/lib/tests/reference-check.test.js`.
- [x] Add `src/lib/tests/reference-integration.test.js` testing `src/lib/numerical/compute.js` against all examples (`EX-11` `central` singularity gap reported to team).
- [x] Rewrite `docs/USER_GUIDE.md` to match the live application (5 methods, live updates, log-scale `h` slider, plot zoom/pan/click-to-set-$x_0$/Reset view, comparison overlay & style controls, convergence animation, Results table with precision/`Best`/confidence, Error plot tab, PNG/SVG/CSV/JSON/LaTeX exports, Copy link permalinks, theme toggle, Tutorial/Examples pages, real error messages, and separate **Planned** section for CSV/dataset mode and `/examples` integration).

## Suggested commit
`docs: align user guide with implemented app and add verified reference data`

## Suggested branch
`docs/shafin-reference-and-guide`
