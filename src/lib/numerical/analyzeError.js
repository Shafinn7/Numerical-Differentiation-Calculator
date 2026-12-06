/**
 * @fileoverview Glue: error series + derivative provider + analysis.
 * This is what the UI calls for the V-shape decomposition, the
 * "recommended h" panel and the observed-order readout.
 */

import { errorSeries } from "./errorSeries.js";
import { createDerivativeProvider } from "./derivatives.js";
import { analyzeSeries } from "./errorAnalysis.js";

/**
 * @param {string} fnString
 * @param {number} x
 * @param {string} method
 * @param {object} [opts]  count, seriesFn, provider (null = no bounds), factor, minPoints
 */
export function analyzeError(fnString, x, method, opts = {}) {
  const seriesFn = opts.seriesFn ?? errorSeries;
  const series = seriesFn(fnString, x, method, opts.count);
  const provider =
    opts.provider !== undefined
      ? opts.provider
      : createDerivativeProvider(fnString);
  return analyzeSeries(series, method, x, provider, opts);
}

/**
 * Small result for the "Recommended h" card.
 * @returns {{theoretical:number, empirical:number|null, robustEmpirical:number|null,
 *            source:string, observedOrder:number|null}}
 */
export function recommendH(fnString, x, method, opts = {}) {
  const r = analyzeError(fnString, x, method, opts);
  return {
    theoretical: r.hOptTheory.h,
    empirical: r.hOptEmpirical ? r.hOptEmpirical.h : null,
    robustEmpirical: r.hOptEmpirical ? r.hOptEmpirical.robustH : null,
    source: r.hOptTheory.source,
    observedOrder: r.order.slope,
  };
}
