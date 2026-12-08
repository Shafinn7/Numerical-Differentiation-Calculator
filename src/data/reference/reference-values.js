/**
 * Independently calculated reference values for the examples.
 * Finite-difference values below use JavaScript Number (IEEE-754 double precision).
 * Tiny last-digit differences across runtimes are normal; compare with a tolerance.
 */
export const referenceValues = {
  "EX-01": {
    forward: 4.1,
    backward: 3.9,
    central: 4.0,
    div1: 4.100000000000001,
    div2: 3.999999999999999,
    exact: 4,
    absoluteErrors: {
      forward: 0.1,
      backward: 0.1,
      central: 0,
      div1: 0.10000000000000142,
      div2: 8.881784197001252e-16
    }
  },
  "EX-02": {
    forward: 12.61,
    backward: 11.41,
    central: 12.01,
    div1: 12.61000000000001,
    div2: 11.980000000000004,
    exact: 12,
    absoluteErrors: {
      forward: 0.61,
      backward: 0.59,
      central: 0.01,
      div1: 0.6100000000000101,
      div2: 0.01999999999999602
    }
  },
  "EX-03": {
    forward: 0.536085981011869,
    backward: 0.544500620737598,
    central: 0.540293300874733,
    div1: 0.536085981011869,
    div2: 0.5403201049504147,
    exact: 0.5403023058681398,
    absoluteErrors: {
      forward: 0.00421632485627077,
      backward: 0.004198314869458208,
      central: 0.000009004993406280803,
      div1: 0.00421632485627077,
      div2: 0.00001779908227494964
    }
  },
  "EX-04": {
    forward: 1.00501670841679,
    backward: 0.995016625083189,
    central: 1.00001666674999,
    div1: 1.005016708416795,
    div2: 0.999966415495801,
    exact: 1,
    absoluteErrors: {
      forward: 0.005016708416794913,
      backward: 0.004983374916810668,
      central: 0.000016666749992127,
      div1: 0.005016708416794913,
      div2: 0.00003358450419899128
    }
  },
  "EX-05": {
    forward: 9.95033085316788,
    backward: 10.0503358535016,
    central: 10.0003333533347,
    div1: 9.950330853167877,
    div2: 9.999348058246094,
    exact: 10,
    absoluteErrors: {
      forward: 0.04966914683212309,
      backward: 0.05033585350156855,
      central: 0.0003333533347227302,
      div1: 0.04966914683212309,
      div2: 0.000651941753906371
    }
  },
  "EX-06": {
    forward: 0.0001,
    backward: 0.0001,
    central: 0.0001,
    div1: 0.00010000000000000002,
    div2: -0.0002,
    exact: 0,
    absoluteErrors: {
      forward: 0.0001,
      backward: 0.0001,
      central: 0.0001,
      div1: 0.00010000000000000002,
      div2: 0.0002
    },
    relativeError: null,
    relativeErrorNote: "Undefined because the exact derivative is zero."
  },
  "EX-07": {
    forward: 1,
    backward: -1,
    central: 0,
    exact: null,
    note: "The central quotient is 0, but the two one-sided derivatives differ. The derivative does not exist."
  },
  "EX-08": {
    forward: -99.0099009900991,
    backward: -101.0101010101,
    central: -100.0100010001,
    div1: -99.0099009900991,
    div2: -99.98058629392315,
    exact: -100,
    absoluteErrors: {
      forward: 0.9900990099009022,
      backward: 1.0101010101003283,
      central: 0.010001000099705948,
      div1: 0.9900990099009022,
      div2: 0.019413706076846893
    }
  },
  "EX-09": {
    forward: -0.49750012375625596,
    backward: -0.5024998737437558,
    central: -0.4999999987500059,
    div1: -0.49750012375625596,
    div2: -0.49999926731255084,
    exact: -0.5,
    absoluteErrors: {
      div1: 0.002499876243744037,
      div2: 7.326874491564439e-7
    }
  },
  "EX-10": {
    exact: null,
    expectedStatus: "invalid-domain",
    note: "ln(-1) is not real-valued."
  },
  "EX-11": {
    exact: null,
    expectedStatus: "invalid-domain",
    note: "1/0 is undefined."
  }
};

export const numericalTolerance = {
  absolute: 1e-10,
  relative: 1e-8
};
