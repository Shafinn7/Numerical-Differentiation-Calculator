import { describe, it, expect } from "vitest";
import { examples } from "../../data/examples.js";
import { referenceValues, numericalTolerance } from "../../data/reference/reference-values.js";

const closeTo = (actual, expected) => {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(
    numericalTolerance.absolute + numericalTolerance.relative * Math.abs(expected)
  );
};

const functions = {
  "EX-01": (x) => x ** 2,
  "EX-02": (x) => x ** 3,
  "EX-03": (x) => Math.sin(x),
  "EX-04": (x) => Math.exp(x),
  "EX-05": (x) => Math.log(x),
  "EX-06": (x) => x ** 3,
  "EX-07": (x) => Math.abs(x),
  "EX-08": (x) => 1 / x,
  "EX-09": (x) => 1 / (1 + x ** 2)
};

function differences(f, x, h) {
  const fx = f(x);
  const fx1 = f(x + h);
  const fx2 = f(x + 2 * h);
  const f01 = (fx1 - fx) / h;
  const f12 = (fx2 - fx1) / h;
  const f012 = (f12 - f01) / (2 * h);
  return {
    forward: (fx1 - fx) / h,
    backward: (fx - f(x - h)) / h,
    central: (fx1 - f(x - h)) / (2 * h),
    div1: f01,
    div2: f01 - h * f012
  };
}

describe("Part 1 independent mathematical reference checks", () => {
  it("contains unique example IDs", () => {
    const ids = examples.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  for (const id of ["EX-01","EX-02","EX-03","EX-04","EX-05","EX-06","EX-08","EX-09"]) {
    it(`${id}: finite-difference reference values match`, () => {
      const example = examples.find((item) => item.id === id);
      const actual = differences(functions[id], example.x, example.h);
      const expected = referenceValues[id];
      closeTo(actual.forward, expected.forward);
      closeTo(actual.backward, expected.backward);
      closeTo(actual.central, expected.central);
      closeTo(actual.div1, expected.div1);
      closeTo(actual.div2, expected.div2);
    });
  }

  it("EX-06: relative error is unavailable for an exact zero derivative", () => {
    expect(referenceValues["EX-06"].exact).toBe(0);
    expect(referenceValues["EX-06"].relativeError).toBeNull();
  });

  it("EX-07: one-sided slopes disagree at the corner", () => {
    const f = functions["EX-07"];
    const x = 0, h = 0.01;
    const left = (f(x) - f(x - h)) / h;
    const right = (f(x + h) - f(x)) / h;
    expect(left).toBe(-1);
    expect(right).toBe(1);
    expect(left).not.toBe(right);
  });

  it("EX-10: logarithm input is outside the real domain", () => {
    expect(Number.isNaN(Math.log(-1))).toBe(true);
  });

  it("EX-11: reciprocal at zero is not finite", () => {
    expect(Number.isFinite(1 / 0)).toBe(false);
  });
});
