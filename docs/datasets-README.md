# Part 2 — Numerical Differentiation Datasets

## Included files
- `datasets.js`: five dataset fixtures plus validation, sorting, spacing classification, and a deterministic noisy-data generator.
- `uniform_quadratic.csv`: equally spaced samples of y=x².
- `unequal_quadratic.csv`: irregularly spaced samples of y=x².
- `noisy_sine_seed42.csv`: noisy sine samples, reproducible with LCG seed 42.
- `noisy_sine_noise_audit.csv`: clean value, injected noise, and observed value for audit.
- `position_time_uniform.csv`: position-time practical example with uniform sampling.
- `position_time_unequal.csv`: same practical example with irregular sampling.

## Expected checks

| Dataset | Evaluation x | Expected value | Required handling |
|---|---:|---:|---|
| DS-01 Uniform quadratic | 0 | 0 | Uniform centered stencil |
| DS-02 Unequal quadratic | 1 | 2 | Newton divided differences with actual nodes |
| DS-03 Noisy sine | 0 | Clean-signal reference = 1 | Do not call this the exact derivative of noisy data |
| DS-04 Position/time uniform | 2 | 7 m/s | Derivative is velocity |
| DS-05 Position/time unequal | 1 | 5 m/s | Use actual irregular nodes |

## Import and validation rules
1. Parse CSV cells into finite numbers and map columns to `{ x, y }`.
2. Report blank, non-numeric, and non-finite cells with row numbers.
3. Sort points by x before selecting neighboring nodes.
4. Reject duplicate x values; do not silently overwrite or average them.
5. Detect equal versus unequal spacing.
6. Never use an equal-spacing central formula for unequal data.
7. At endpoints, use a valid one-sided stencil or report insufficient nodes.
8. Dataset-only estimates must not be given fabricated true-error values.
9. DS-03's value 1 is only a reference to the derivative of the clean underlying sin(x) signal.
10. DS-04 and DS-05 derivative units are metres/second.

## Noisy sine generation
The generator uses `state = (1664525*state + 1013904223) mod 2^32`,
starting from seed 42. Noise is `(2*random()-1)*0.02`.
The CSV rounds observed y to 12 decimal places; the JS generator returns
full double-precision values.

## Team handoff
- Mahrajul: use DS-01, DS-02, DS-04, DS-05 to test data-based derivative logic.
- Tarik: use DS-03 to demonstrate noise sensitivity; distinguish clean-signal reference from true error of the noisy table.
- Tasif: use the CSV files for import, validation, editing, and plotting tests.
- Shafin: maintain reference datasets and explain DS-04/DS-05 as the practical velocity application.

## Acceptance checklist
- [ ] CSV import preserves all valid rows.
- [ ] Unsorted rows are sorted by x.
- [ ] Duplicate x is rejected with a clear message.
- [ ] Missing/non-numeric values are reported with row numbers.
- [ ] Unequal spacing is detected and routed to an unequal-node method.
- [ ] Endpoint calculations use one-sided stencils or report insufficient nodes.
- [ ] Noisy-data results are not presented as exact ground truth.
- [ ] Units are shown for the velocity examples.

## Scope note
These are complete test fixtures and reference expectations, not proof that
the current repository already implements arbitrary dataset support. Integration
still requires the team's dataset engine and UI to consume these fixtures.

## Validation fixtures

Additional files:
- `dataset_validation_cases.js`: six deterministic validation cases.
- `duplicate_x_invalid.csv`: must be rejected because x=1 occurs twice.
- `missing_value_invalid.csv`: must be rejected because row 3 has a blank y cell (header is row 1).

The validator must report invalid x and y fields independently when both are bad.
It must not silently skip a bad row and continue with a partial dataset.
