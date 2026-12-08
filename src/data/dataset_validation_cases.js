/**
 * Deliberately invalid/edge-case fixtures for testing dataset import validation.
 * These are NOT valid scientific datasets and must not be passed to a derivative
 * calculator unless the test is specifically checking rejection behavior.
 */
export const datasetValidationCases = [
  {
    id: "VAL-01",
    title: "Unsorted rows should be sorted",
    input: [{x:2,y:4},{x:0,y:0},{x:1,y:1}],
    expectedValid: true,
    expectedSortedX: [0,1,2]
  },
  {
    id: "VAL-02",
    title: "Duplicate x must be rejected",
    input: [{x:0,y:0},{x:1,y:1},{x:1,y:5}],
    expectedValid: false,
    expectedErrorIncludes: "Duplicate x value: 1."
  },
  {
    id: "VAL-03",
    title: "Missing y must be rejected",
    input: [{x:0,y:0},{x:1,y:null},{x:2,y:4}],
    expectedValid: false,
    expectedErrorIncludes: "Row 2: y must be a finite number."
  },
  {
    id: "VAL-04",
    title: "Non-numeric x must be rejected",
    input: [{x:0,y:0},{x:"one",y:1},{x:2,y:4}],
    expectedValid: false,
    expectedErrorIncludes: "Row 2: x must be a finite number."
  },
  {
    id: "VAL-05",
    title: "Non-finite y must be rejected",
    input: [{x:0,y:0},{x:1,y:Infinity},{x:2,y:4}],
    expectedValid: false,
    expectedErrorIncludes: "Row 2: y must be a finite number."
  },
  {
    id: "VAL-06",
    title: "Insufficient number of points",
    input: [{x:0,y:0}],
    expectedValid: false,
    expectedErrorIncludes: "Dataset must contain at least two points."
  }
];
