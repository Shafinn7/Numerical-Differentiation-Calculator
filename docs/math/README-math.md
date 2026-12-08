# Part 1 Complete Package

## Files
- `examples.js` — 11 structured examples covering polynomial, trigonometric, exponential, logarithmic, rational, zero-derivative, non-differentiable and invalid-domain cases.
- `reference-values.js` — numerical finite-difference outputs and error notes.
- `reference-values.json` — machine-readable reference table.
- `reference-check.test.js` — independent Vitest checks of the reference calculations.
- `MATHEMATICAL_REFERENCE.md` — formulas, worked values, interpretation, divided-difference note, integration guidance and acceptance checklist.

## What is complete
The mathematical examples and their reference calculations are included. The package is internally consistent as a standalone reference set.

## What is not claimed
This package has not been wired into or run against the team's GitHub application. It does not prove the app's engine is correct. Integration requires checking the repository's actual parser, function signatures, result shape, and test runner.

## Recommended handoff
Give `examples.js`, `reference-values.js`, and `MATHEMATICAL_REFERENCE.md` to the numerical-core teammate. Give the invalid-domain and non-differentiability cases to the validation/testing owner. Use the unequal-node note when coordinating dataset tests.
