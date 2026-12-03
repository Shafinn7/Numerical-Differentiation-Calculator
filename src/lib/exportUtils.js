/**
 * @fileoverview Client-side export helpers for Plotly images (PNG/SVG),
 * tabular/series data (CSV/JSON), and substituted LaTeX formulas.
 */

import { parse } from 'mathjs';

/** @typedef {import('./contracts').MethodId} MethodId */
/** @typedef {import('./contracts').DiffResult} DiffResult */

/**
 * Trigger a browser file download from a string payload.
 * @param {string} content
 * @param {string} filename
 * @param {string} mimeType
 */
export function downloadBlob(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

/**
 * Escape a single CSV cell value per RFC 4180.
 * @param {unknown} value
 * @returns {string}
 */
function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Export rows as a CSV file.
 * @param {string[]} headers
 * @param {Array<Array<unknown>>} rows
 * @param {string} filename
 */
export function downloadCsv(headers, rows, filename) {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  downloadBlob(lines.join('\r\n'), filename, 'text/csv;charset=utf-8;');
}

/**
 * Export structured data as a formatted JSON file.
 * @param {unknown} data
 * @param {string} filename
 */
export function downloadJson(data, filename) {
  downloadBlob(
    JSON.stringify(data, null, 2),
    filename,
    'application/json;charset=utf-8;'
  );
}

/**
 * Download a Plotly graphDiv as PNG or SVG using plotly.js-cartesian-dist-min.
 * @param {HTMLElement | null} graphDiv
 * @param {'png' | 'svg'} format
 * @param {string} filename
 * @returns {Promise<void>}
 */
export async function downloadPlotlyImage(graphDiv, format, filename) {
  if (!graphDiv) return;
  const mod = await import('plotly.js-cartesian-dist-min');
  const Plotly = /** @type {{ downloadImage?: Function }} */ (mod.default);
  if (typeof Plotly.downloadImage === 'function') {
    await Plotly.downloadImage(graphDiv, {
      format,
      filename,
      width: 1200,
      height: 700,
      scale: 2,
    });
  }
}

/**
 * Format a numeric value cleanly for LaTeX substitution.
 * @param {number} val
 * @returns {string}
 */
function fmtTexNum(val) {
  if (!Number.isFinite(val)) return String(val);
  if (Math.abs(val) > 0 && (Math.abs(val) < 1e-4 || Math.abs(val) >= 1e6)) {
    return val.toExponential(3);
  }
  return String(Number(val.toPrecision(6)));
}

/**
 * Build a LaTeX aligned block containing f(x) and each selected method's formula
 * with current x and h substituted.
 *
 * @param {string} fnString
 * @param {number} x
 * @param {number} h
 * @param {DiffResult[]} results
 * @returns {string}
 */
export function buildMethodsLatex(fnString, x, h, results) {
  let fnTex = fnString.trim();
  try {
    fnTex = parse(fnString.trim()).toTex({ parenthesis: 'keep' });
  } catch {
    // Fall back to raw expression if unparseable
  }

  const xStr = fmtTexNum(x);
  const hStr = fmtTexNum(h);
  const xPlusH = fmtTexNum(x + h);
  const xPlus2H = fmtTexNum(x + 2 * h);

  const lines = [`f(x) &= ${fnTex} \\\\`];

  for (const res of results) {
    const valStr =
      !res.error && Number.isFinite(res.value) ? fmtTexNum(res.value) : '\\text{undefined}';

    if (res.method === 'forward') {
      lines.push(
        `\\text{Forward: } f'(${xStr}) &\\approx \\frac{f(${xStr} + ${hStr}) - f(${xStr})}{${hStr}} = ${valStr} \\\\`
      );
    } else if (res.method === 'backward') {
      lines.push(
        `\\text{Backward: } f'(${xStr}) &\\approx \\frac{f(${xStr}) - f(${xStr} - ${hStr})}{${hStr}} = ${valStr} \\\\`
      );
    } else if (res.method === 'central') {
      lines.push(
        `\\text{Central: } f'(${xStr}) &\\approx \\frac{f(${xStr} + ${hStr}) - f(${xStr} - ${hStr})}{2 \\cdot ${hStr}} = ${valStr} \\\\`
      );
    } else if (res.method === 'div1') {
      lines.push(
        `\\text{Div. Diff 1: } f[${xStr}, ${xPlusH}] &= \\frac{f(${xPlusH}) - f(${xStr})}{${xPlusH} - ${xStr}} = ${valStr} \\\\`
      );
    } else if (res.method === 'div2') {
      lines.push(
        `\\text{Div. Diff 2: } P_2'(${xStr}) &= f[${xStr}, ${xPlusH}] + f[${xStr}, ${xPlusH}, ${xPlus2H}](${xStr} - ${xPlusH}) = ${valStr} \\\\`
      );
    }
  }

  return `\\begin{aligned}\n${lines.join('\n')}\n\\end{aligned}`;
}
