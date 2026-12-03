import { create } from 'zustand';

/** @typedef {import('@/lib/contracts').MethodId} MethodId */

/**
 * @typedef {Object} CalcState
 * @property {string} fn - Mathematical expression f(x) as a string.
 * @property {number} x - Evaluation point x0.
 * @property {number} h - Step size h.
 * @property {MethodId[]} methods - Selected numerical differentiation methods.
 * @property {boolean} showComparisonOverlay - Whether secant/tangent overlays are shown.
 * @property {boolean} showSampleMarkers - Whether stencil sample point markers are shown.
 * @property {boolean} showGrid - Whether plot grid lines are visible.
 * @property {number} lineWidth - Base stroke width for overlay lines.
 * @property {MethodId[]} hiddenOverlayMethods - Methods temporarily toggled off in the plot legend.
 * @property {(fn: string) => void} setFn - Update the function expression.
 * @property {(x: number) => void} setX - Update the evaluation point x0.
 * @property {(h: number) => void} setH - Update the step size h.
 * @property {(method: MethodId) => void} toggleMethod - Toggle a method in the active selection.
 * @property {(show: boolean) => void} setShowComparisonOverlay - Toggle comparison overlays.
 * @property {(show: boolean) => void} setShowSampleMarkers - Toggle stencil markers.
 * @property {(show: boolean) => void} setShowGrid - Toggle plot grid.
 * @property {(width: number) => void} setLineWidth - Set overlay line width.
 * @property {(method: MethodId) => void} toggleOverlayMethod - Toggle visibility of one method in the plot legend.
 */

/**
 * Global Zustand store for calculator inputs, active methods, and plot style options.
 */
export const useCalcStore = create((set) => ({
  fn: 'sin(x)',
  x: 1,
  h: 0.1,
  methods: /** @type {MethodId[]} */ (['forward', 'central']),
  showComparisonOverlay: true,
  showSampleMarkers: true,
  showGrid: true,
  lineWidth: 2,
  hiddenOverlayMethods: /** @type {MethodId[]} */ ([]),

  /** @param {string} fn */
  setFn: (fn) => set({ fn }),

  /** @param {number} x */
  setX: (x) => set({ x }),

  /** @param {number} h */
  setH: (h) => set({ h }),

  /** @param {MethodId} method */
  toggleMethod: (method) =>
    set((state) => {
      const exists = state.methods.includes(method);
      return {
        methods: exists
          ? state.methods.filter((m) => m !== method)
          : [...state.methods, method],
      };
    }),

  /** @param {boolean} showComparisonOverlay */
  setShowComparisonOverlay: (showComparisonOverlay) =>
    set({ showComparisonOverlay }),

  /** @param {boolean} showSampleMarkers */
  setShowSampleMarkers: (showSampleMarkers) => set({ showSampleMarkers }),

  /** @param {boolean} showGrid */
  setShowGrid: (showGrid) => set({ showGrid }),

  /** @param {number} lineWidth */
  setLineWidth: (lineWidth) => set({ lineWidth }),

  /** @param {MethodId} method */
  toggleOverlayMethod: (method) =>
    set((state) => {
      const hidden = state.hiddenOverlayMethods.includes(method);
      return {
        hiddenOverlayMethods: hidden
          ? state.hiddenOverlayMethods.filter((m) => m !== method)
          : [...state.hiddenOverlayMethods, method],
      };
    }),
}));
