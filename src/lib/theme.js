/**
 * @fileoverview Design tokens and colorblind-safe method styling for light and dark themes.
 * Uses the Okabe-Ito colorblind-safe palette paired with distinct line dash patterns
 * so plots remain distinguishable without relying on color alone.
 */

/** @typedef {import('./contracts').MethodId} MethodId */

/**
 * Visual style configuration for a numerical differentiation method.
 * @typedef {Object} MethodVisualStyle
 * @property {string} color - Colorblind-safe hex color for light mode.
 * @property {string} darkColor - High-contrast hex color for dark mode.
 * @property {'solid' | 'dash' | 'dot' | 'dashdot' | 'longdash'} dash - Plotly line dash style.
 * @property {string} markerSymbol - Plotly marker symbol for sample points.
 */

/**
 * Colorblind-safe (Okabe-Ito) color + line-dash map per method.
 * @type {Record<MethodId, MethodVisualStyle>}
 */
export const METHOD_STYLES = Object.freeze({
  forward: {
    color: '#0072B2',
    darkColor: '#56B4E9',
    dash: 'solid',
    markerSymbol: 'circle',
  },
  backward: {
    color: '#D55E00',
    darkColor: '#F07C24',
    dash: 'dash',
    markerSymbol: 'square',
  },
  central: {
    color: '#009E73',
    darkColor: '#2ED3A6',
    dash: 'dot',
    markerSymbol: 'diamond',
  },
  div1: {
    color: '#CC79A7',
    darkColor: '#E397C3',
    dash: 'dashdot',
    markerSymbol: 'triangle-up',
  },
  div2: {
    color: '#B87A00',
    darkColor: '#E69F00',
    dash: 'longdash',
    markerSymbol: 'star',
  },
});

/**
 * Theme design tokens for JS consumers (e.g., Plotly layouts).
 * Values mirror CSS custom properties in src/app/globals.css.
 * @typedef {Object} ThemeTokens
 * @property {string} bgCanvas
 * @property {string} bgSurface
 * @property {string} bgElevated
 * @property {string} bgMuted
 * @property {string} textPrimary
 * @property {string} textSecondary
 * @property {string} textMuted
 * @property {string} borderSubtle
 * @property {string} borderStrong
 * @property {string} accentPrimary
 * @property {string} accentHover
 * @property {string} plotBg
 * @property {string} plotGrid
 * @property {string} plotAxis
 * @property {string} plotZero
 */

/** @type {ThemeTokens} */
export const LIGHT_TOKENS = Object.freeze({
  bgCanvas: '#f8fafc',
  bgSurface: '#ffffff',
  bgElevated: '#f1f5f9',
  bgMuted: '#e2e8f0',
  textPrimary: '#0f172a',
  textSecondary: '#334155',
  textMuted: '#64748b',
  borderSubtle: '#e2e8f0',
  borderStrong: '#cbd5e1',
  accentPrimary: '#0072B2',
  accentHover: '#005a8d',
  plotBg: '#ffffff',
  plotGrid: '#e2e8f0',
  plotAxis: '#475569',
  plotZero: '#94a3b8',
});

/** @type {ThemeTokens} */
export const DARK_TOKENS = Object.freeze({
  bgCanvas: '#0b1120',
  bgSurface: '#111827',
  bgElevated: '#1e293b',
  bgMuted: '#334155',
  textPrimary: '#f1f5f9',
  textSecondary: '#cbd5e1',
  textMuted: '#94a3b8',
  borderSubtle: '#1e293b',
  borderStrong: '#334155',
  accentPrimary: '#56B4E9',
  accentHover: '#7cc6ef',
  plotBg: '#111827',
  plotGrid: '#1e293b',
  plotAxis: '#cbd5e1',
  plotZero: '#475569',
});

/**
 * Returns the design tokens for the given theme mode.
 * @param {'light' | 'dark'} theme
 * @returns {ThemeTokens}
 */
export function getThemeTokens(theme) {
  return theme === 'dark' ? DARK_TOKENS : LIGHT_TOKENS;
}

/**
 * Returns the method color appropriate for the given theme mode.
 * @param {MethodId} method
 * @param {'light' | 'dark'} theme
 * @returns {string}
 */
export function getMethodColor(method, theme) {
  const style = METHOD_STYLES[method];
  return theme === 'dark' ? style.darkColor : style.color;
}
