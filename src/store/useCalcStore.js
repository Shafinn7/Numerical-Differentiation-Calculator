import { create } from 'zustand';

/** @typedef {import('@/lib/contracts').MethodId} MethodId */

/**
 * @typedef {Object} CalcState
 * @property {string} fn - Mathematical expression f(x) as a string.
 * @property {number} x - Evaluation point x0.
 * @property {number} h - Step size h.
 * @property {MethodId[]} methods - Selected numerical differentiation methods.
 * @property {(fn: string) => void} setFn - Update the function expression.
 * @property {(x: number) => void} setX - Update the evaluation point x0.
 * @property {(h: number) => void} setH - Update the step size h.
 * @property {(method: MethodId) => void} toggleMethod - Toggle a method in the active selection.
 */

/**
 * Global Zustand store for calculator inputs and active differentiation methods.
 */
export const useCalcStore = create((set) => ({
  fn: 'sin(x)',
  x: 1,
  h: 0.1,
  methods: /** @type {MethodId[]} */ (['forward', 'central']),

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
}));
