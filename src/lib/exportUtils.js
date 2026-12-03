/**
 * @fileoverview Client-side export helpers for Plotly images (PNG/SVG) and
 * tabular/series data (CSV/JSON).
 */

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
