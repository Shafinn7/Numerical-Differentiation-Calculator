import { describe, it, expect } from "vitest";
import { compute } from "../numerical/compute.js";
import { examples, getExampleById } from "../../data/examples.js";
import { referenceValues, numericalTolerance } from "../../data/reference/reference-values.js";

const METHODS = ["forward", "backward", "central", "div1", "div2"];

function expectCloseTo(actual, expected, label) {
  const limit = numericalTolerance.absolute + numericalTolerance.relative * Math.abs(expected);
  const diff = Math.abs(actual - expected);
  expect(
    diff,
    `${label}: expected ${expected}, got ${actual} (diff ${diff} > limit ${limit})`
  ).toBeLessThanOrEqual(limit);
}

describe("Reference integration tests against app numerical engine", () => {
  for (const example of examples) {
    if (example.expectedStatus === "valid") {
      describe(`${example.id}: ${example.title} (${example.expression})`, () => {
        for (const method of METHODS) {
          it(`matches reference value for ${method}`, () => {
            const result = compute(example.expression, example.x, example.h, method);
            expect(result.error, `${example.id} (${method}) returned error: ${result.error}`).toBeFalsy();

            const expectedValue = referenceValues[example.id][method];
            expectCloseTo(result.value, expectedValue, `${example.id} ${method} value`);

            if (example.exactDerivative !== null) {
              expectCloseTo(result.exact, example.exactDerivative, `${example.id} ${method} exact`);
            }
          });
        }
      });
    } else if (example.expectedStatus === "invalid-domain") {
      describe(`${example.id}: ${example.title} (invalid-domain)`, () => {
        for (const method of METHODS) {
          it(`returns an error for ${method}`, () => {
            const result = compute(example.expression, example.x, example.h, method);
            expect(result.error).toBeTruthy();
          });
        }
      });
    } else if (example.expectedStatus === "not-differentiable") {
      describe(`${example.id}: ${example.title} (not-differentiable)`, () => {
        for (const method of METHODS) {
          it(`returns undefined exact derivative without crashing for ${method}`, () => {
            const result = compute(example.expression, example.x, example.h, method);
            expect(result.exact).toBeUndefined();
          });
        }
      });
    }
  }

  it("EX-06: relError is undefined when exact derivative is 0", () => {
    const ex06 = getExampleById("EX-06");
    for (const method of METHODS) {
      const result = compute(ex06.expression, ex06.x, ex06.h, method);
      expect(result.exact).toBe(0);
      expect(result.relError).toBeUndefined();
    }
  });
});
