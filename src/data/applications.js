/**
 * Practical applications for the Numerical Differentiation Calculator.
 * All reference derivatives below are analytical checks, not values produced
 * by the numerical engine.
 */
export const applications = [
  {
    id: "APP-01",
    title: "Instantaneous Velocity from Position",
    field: "Physics",
    independentVariable: "time (s)",
    dependentVariable: "position (m)",
    derivativeMeaning: "velocity (m/s)",
    function: "s(t) = t^2 + 3t",
    derivative: "v(t) = 2t + 3",
    evaluationPoint: 2,
    exactDerivative: 7,
    workedValues: {
      h: 0.1,
      forward: 7.1,
      backward: 6.9,
      central: 7.0
    },
    interpretation: "At t = 2 seconds, the object's instantaneous velocity is 7 metres per second.",
    limitation: "Numerical differentiation amplifies measurement noise in sampled position data."
  },
  {
    id: "APP-02",
    title: "Temperature Change Rate",
    field: "Thermal Engineering",
    independentVariable: "time (min)",
    dependentVariable: "temperature (°C)",
    derivativeMeaning: "temperature change rate (°C/min)",
    function: "T(t) = 20 + 5t - 0.2t^2",
    derivative: "T'(t) = 5 - 0.4t",
    evaluationPoint: 5,
    exactDerivative: 3,
    workedValues: {
      h: 0.1,
      forward: 2.98,
      backward: 3.02,
      central: 3.0
    },
    interpretation: "At 5 minutes, temperature is increasing at 3 degrees Celsius per minute.",
    limitation: "Real sensor readings may contain noise, delays, and irregular sampling intervals."
  },
  {
    id: "APP-03",
    title: "Signal Slope at a Point",
    field: "Signal Processing",
    independentVariable: "time (s)",
    dependentVariable: "signal amplitude",
    derivativeMeaning: "amplitude change per second",
    function: "A(t) = sin(t)",
    derivative: "A'(t) = cos(t)",
    evaluationPoint: 1,
    exactDerivative: 0.5403023058681398,
    workedValues: {
      h: 0.01,
      forward: 0.536085981012,
      backward: 0.544500620738,
      central: 0.540293300875
    },
    interpretation: "The derivative indicates how quickly the signal amplitude is changing at t = 1 second.",
    limitation: "High-frequency noise can make a raw numerical derivative unstable; filtering must be justified and documented."
  }
];

/**
 * Generic forward/backward/central difference formulas for a numeric function.
 * These are teaching/reference helpers, not a replacement for the team's engine.
 */
export function calculateBasicDifferences(fn, x, h) {
  if (typeof fn !== "function") throw new TypeError("fn must be a function");
  if (!Number.isFinite(x) || !Number.isFinite(h) || h <= 0) {
    throw new RangeError("x must be finite and h must be finite and > 0");
  }
  const fx = fn(x);
  const fPlus = fn(x + h);
  const fMinus = fn(x - h);
  if (![fx, fPlus, fMinus].every(Number.isFinite)) {
    throw new RangeError("Function returned a non-finite value at a required sample point");
  }
  return {
    forward: (fPlus - fx) / h,
    backward: (fx - fMinus) / h,
    central: (fPlus - fMinus) / (2 * h)
  };
}
