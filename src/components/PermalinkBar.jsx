'use client';

import { useEffect, useState } from 'react';
import { METHOD_MAP } from '@/lib/contracts';
import { useCalcStore } from '@/store/useCalcStore';

/** @typedef {import('@/lib/contracts').MethodId} MethodId */

/**
 * Build a URLSearchParams instance representing the core calculator state.
 * @param {{ fn: string, x: number, h: number, methods: MethodId[] }} state
 * @returns {URLSearchParams}
 */
function buildSearchParams({ fn, x, h, methods }) {
  const params = new URLSearchParams();
  params.set('fn', fn);
  params.set('x', String(x));
  params.set('h', String(h));
  params.set('methods', methods.join(','));
  return params;
}

/**
 * Synchronizes calculator state (fn, x, h, methods) with URL query parameters
 * and provides a "Copy link" button for sharing permalinks.
 * @returns {import('react').JSX.Element}
 */
export default function PermalinkBar() {
  const [copied, setCopied] = useState(false);

  // Restore state from URL query string on initial mount, then keep URL synced.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    /** @type {Partial<{ fn: string, x: number, h: number, methods: MethodId[] }>} */
    const patch = {};

    const urlFn = params.get('fn');
    if (urlFn !== null && urlFn.trim().length > 0) {
      patch.fn = urlFn;
    }

    const urlX = params.get('x');
    if (urlX !== null && urlX.trim() !== '') {
      const parsedX = Number(urlX);
      if (Number.isFinite(parsedX)) {
        patch.x = parsedX;
      }
    }

    const urlH = params.get('h');
    if (urlH !== null && urlH.trim() !== '') {
      const parsedH = Number(urlH);
      if (Number.isFinite(parsedH) && parsedH > 0) {
        patch.h = Math.min(1, Math.max(1e-8, parsedH));
      }
    }

    const urlMethods = params.get('methods');
    if (urlMethods !== null) {
      const valid = /** @type {MethodId[]} */ (
        urlMethods
          .split(',')
          .map((m) => m.trim())
          .filter((m) => Object.prototype.hasOwnProperty.call(METHOD_MAP, m))
      );
      if (valid.length > 0) {
        patch.methods = Array.from(new Set(valid));
      }
    }

    if (Object.keys(patch).length > 0) {
      useCalcStore.setState(patch);
    }

    const unsubscribe = useCalcStore.subscribe((state, prevState) => {
      if (
        state.fn === prevState.fn &&
        state.x === prevState.x &&
        state.h === prevState.h &&
        state.methods === prevState.methods
      ) {
        return;
      }
      const nextParams = buildSearchParams(state);
      const nextUrl = `${window.location.pathname}?${nextParams.toString()}`;
      window.history.replaceState(null, '', nextUrl);
    });

    return () => unsubscribe();
  }, []);

  const handleCopyLink = async () => {
    const state = useCalcStore.getState();
    const params = buildSearchParams(state);
    const shareUrl = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}?${params.toString()}`
    );

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback if clipboard API is unavailable
      window.prompt('Copy this permalink:', shareUrl);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopyLink}
      aria-label="Copy shareable permalink to clipboard"
      className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-elevated px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-muted-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <svg
        aria-hidden="true"
        className="h-3.5 w-3.5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      </svg>
      <span>{copied ? 'Copied!' : 'Copy link'}</span>
    </button>
  );
}
