'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

const BASE_DURATION_MS = 4000;

/**
 * Subscribe to OS `prefers-reduced-motion: reduce` changes.
 * @param {() => void} callback
 * @returns {() => void}
 */
function subscribeReducedMotion(callback) {
  const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
  mql.addEventListener('change', callback);
  return () => mql.removeEventListener('change', callback);
}

/**
 * @returns {boolean}
 */
function getReducedMotionSnapshot() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * @returns {boolean}
 */
function getServerReducedMotionSnapshot() {
  return false;
}

/**
 * Compute geometrically interpolated step size h(t) from hStart down to targetH.
 * @param {number} hStart
 * @param {number} targetH
 * @param {number} progress - Normalized progress in [0, 1].
 * @returns {number}
 */
function geometricH(hStart, targetH, progress) {
  const clamped = Math.min(1, Math.max(0, progress));
  return hStart * Math.pow(targetH / hStart, clamped);
}

/**
 * Animation controller for shrinking h geometrically from a large step size
 * down to the store's target h using requestAnimationFrame.
 *
 * @param {{
 *   targetH: number,
 *   disabled?: boolean,
 *   onFrame: (animatedH: number, progress: number) => void,
 *   onReset: () => void,
 * }} props
 * @returns {import('react').JSX.Element}
 */
export default function AnimationControls({
  targetH,
  disabled = false,
  onFrame,
  onReset,
}) {
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getServerReducedMotionSnapshot
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  const rafRef = useRef(/** @type {number | null} */ (null));
  const lastTimeRef = useRef(/** @type {number | null} */ (null));
  const progressRef = useRef(0);
  const speedRef = useRef(speed);
  const targetHRef = useRef(targetH);
  const onFrameRef = useRef(onFrame);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    targetHRef.current = targetH;
  }, [targetH]);

  useEffect(() => {
    onFrameRef.current = onFrame;
  }, [onFrame]);

  const stopLoop = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    lastTimeRef.current = null;
  };

  // Pause and clean up animation frame automatically on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const handlePlay = () => {
    if (disabled) return;

    const currentTarget = targetHRef.current;
    const hStart = currentTarget < 1 ? 1 : 2;

    if (reducedMotion) {
      // Respect prefers-reduced-motion: jump directly to target h without rAF loop
      progressRef.current = 1;
      onFrameRef.current(currentTarget, 1);
      setIsPlaying(false);
      return;
    }

    if (progressRef.current >= 1) {
      progressRef.current = 0;
    }

    setIsPlaying(true);
    lastTimeRef.current = performance.now();

    const step = (now) => {
      const prev = lastTimeRef.current ?? now;
      const dt = Math.min(100, now - prev);
      lastTimeRef.current = now;

      const deltaProgress = (dt * speedRef.current) / BASE_DURATION_MS;
      const nextProgress = Math.min(1, progressRef.current + deltaProgress);
      progressRef.current = nextProgress;

      const tH = targetHRef.current;
      const startH = tH < 1 ? 1 : 2;
      const animatedH = geometricH(startH, tH, nextProgress);

      onFrameRef.current(animatedH, nextProgress);

      if (nextProgress >= 1) {
        stopLoop();
        setIsPlaying(false);
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    // Emit initial frame immediately if starting from 0
    if (progressRef.current === 0) {
      onFrameRef.current(hStart, 0);
    }

    rafRef.current = requestAnimationFrame(step);
  };

  const handlePause = () => {
    stopLoop();
    setIsPlaying(false);
  };

  const handleReset = () => {
    stopLoop();
    progressRef.current = 0;
    setIsPlaying(false);
    onReset();
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-elevated/60 px-3 py-2">
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
          Convergence
        </span>

        {isPlaying ? (
          <button
            type="button"
            onClick={handlePause}
            className="inline-flex items-center gap-1.5 rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-white dark:text-slate-950 hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-accent"
          >
            <svg
              aria-hidden="true"
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </svg>
            Pause
          </button>
        ) : (
          <button
            type="button"
            onClick={handlePlay}
            disabled={disabled}
            className="inline-flex items-center gap-1.5 rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-white dark:text-slate-950 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-accent"
          >
            <svg
              aria-hidden="true"
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <polygon points="6,4 20,12 6,20" />
            </svg>
            Play
          </button>
        )}

        <button
          type="button"
          onClick={handleReset}
          disabled={disabled}
          className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-1 text-xs font-medium text-primary hover:bg-muted-bg disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-accent"
        >
          Reset
        </button>

        {reducedMotion && (
          <span className="text-[11px] text-muted">
            (Reduced motion active)
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <label
          htmlFor="anim-speed-slider"
          className="text-xs font-medium text-muted"
        >
          Speed
        </label>
        <input
          id="anim-speed-slider"
          type="range"
          min={0.25}
          max={4}
          step={0.25}
          value={speed}
          onChange={(e) => setSpeed(Number(e.target.value))}
          className="w-24 cursor-pointer accent-[var(--accent-primary)]"
        />
        <span className="w-10 text-right font-mono text-xs text-primary">
          {speed}x
        </span>
      </div>
    </div>
  );
}
