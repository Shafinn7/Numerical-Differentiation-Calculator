/**
 * Verified datasets for the Numerical Differentiation Calculator.
 * Convert imported CSV rows into numeric { x, y } points before calculation.
 * Sort by x, reject duplicate x values, and never apply equal-spacing formulas
 * to irregularly spaced data.
 */
export const datasets = {
  uniformQuadratic: {
    id: "DS-01", title: "Uniformly Spaced Quadratic", spacing: "uniform",
    points: [{x:-2,y:4},{x:-1,y:1},{x:0,y:0},{x:1,y:1},{x:2,y:4}],
    knownFunction: "x^2", recommendedEvaluation: 0,
    expectedDerivative: 0,
    exactDerivativeAt: {"-2":-4,"-1":-2,"0":0,"1":2,"2":4},
    notes: "Equal spacing h=1. Centered difference at x=0 gives exactly 0."
  },
  unequalQuadratic: {
    id: "DS-02", title: "Unequally Spaced Quadratic", spacing: "unequal",
    points: [{x:0,y:0},{x:1,y:1},{x:3,y:9}],
    knownFunction: "x^2", recommendedEvaluation: 1,
    expectedDerivative: 2,
    notes: "Newton quadratic derivative at x=1 is exactly 2. Use actual nodes."
  },
  noisySine: {
    id: "DS-03", title: "Noisy Uniform Sine Samples", spacing: "uniform",
    points: [
      {x:-1,y:-0.851377177817},
      {x:-0.5,y:-0.495900536788},
      {x:0,y:0.003091247929},
      {x:0.5,y:0.468327709244},
      {x:1,y:0.836497392692}
    ],
    generatingFunction: "sin(x) + deterministic noise",
    noiseGenerator: "32-bit LCG, seed 42, amplitude 0.02",
    recommendedEvaluation: 0,
    underlyingCleanSignalDerivative: 1,
    expectedDerivative: null,
    notes: "1 is the derivative of the underlying clean sin(x), not an exact derivative of the noisy table."
  },
  positionTimeUniform: {
    id: "DS-04", title: "Position Versus Time", spacing: "uniform",
    points: [{x:0,y:0},{x:1,y:4},{x:2,y:10},{x:3,y:18},{x:4,y:28}],
    knownFunction: "s(t)=t^2+3t", units: {x:"seconds",y:"metres",derivative:"metres/second"},
    recommendedEvaluation: 2, expectedDerivative: 7,
    notes: "Derivative represents instantaneous velocity."
  },
  positionTimeUnequal: {
    id: "DS-05", title: "Position Versus Time — Unequal Sampling", spacing: "unequal",
    points: [{x:0,y:0},{x:1,y:4},{x:3,y:18},{x:4,y:28}],
    knownFunction: "s(t)=t^2+3t", units: {x:"seconds",y:"metres",derivative:"metres/second"},
    recommendedEvaluation: 1, expectedDerivative: 5,
    notes: "Use actual irregular nodes in Newton divided differences."
  }
};

/**
 * Validate and sort points. Invalid rows are reported; none are silently dropped.
 * @param {Array<{x:number,y:number}>} input
 * @returns {{valid:boolean, points:Array<{x:number,y:number}>, errors:string[]}}
 */
export function validateAndSortDataset(input) {
  if (!Array.isArray(input) || input.length < 2) {
    return {valid:false, points:[], errors:["Dataset must contain at least two points."]};
  }
  const errors = [];
  const points = [];
  input.forEach((p, i) => {
    const xValid = !!p && typeof p.x === "number" && Number.isFinite(p.x);
    const yValid = !!p && typeof p.y === "number" && Number.isFinite(p.y);
    if (!xValid) errors.push(`Row ${i+1}: x must be a finite number.`);
    if (!yValid) errors.push(`Row ${i+1}: y must be a finite number.`);
    if (xValid && yValid) points.push({x:p.x,y:p.y});
  });
  if (errors.length) return {valid:false,points:[],errors};
  points.sort((a,b)=>a.x-b.x);
  for (let i=1;i<points.length;i++) {
    if (points[i].x === points[i-1].x) errors.push(`Duplicate x value: ${points[i].x}.`);
  }
  return {valid:errors.length===0,points:errors.length?[]:points,errors};
}

/** Classify spacing after points have been validated and sorted. */
export function classifySpacing(points) {
  if (!Array.isArray(points) || points.length < 3) {
    return {spacing:"insufficient-points",step:null};
  }
  const steps = points.slice(1).map((p,i)=>p.x-points[i].x);
  const scale = Math.max(1,...steps.map(Math.abs));
  const tolerance = 1e-10 * scale;
  const uniform = steps.every(d=>Math.abs(d-steps[0])<=tolerance);
  return {spacing:uniform?"uniform":"unequal",step:uniform?steps[0]:null};
}

/** Generate repeatable noisy sine samples with a 32-bit LCG. */
export function generateNoisySine({
  start=-1,end=1,count=5,amplitude=0.02,seed=42
}={}) {
  if (!Number.isInteger(count) || count<2) throw new Error("count must be >= 2");
  if (!(end>start) || !Number.isFinite(amplitude) || amplitude<0) {
    throw new Error("Invalid range or noise amplitude");
  }
  let state=seed>>>0;
  const random=()=>{
    state=(Math.imul(1664525,state)+1013904223)>>>0;
    return state/4294967296;
  };
  return Array.from({length:count},(_,i)=>{
    const x=start+(end-start)*i/(count-1);
    const noise=(2*random()-1)*amplitude;
    return {x,y:Math.sin(x)+noise,cleanY:Math.sin(x),noise};
  });
}
