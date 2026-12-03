'use client';

import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'ndc-theme';

/** @type {Set<() => void>} */
const listeners = new Set();

/**
 * Subscribe to theme changes from both toggle clicks and cross-tab storage events.
 * @param {() => void} callback
 * @returns {() => void}
 */
function subscribe(callback) {
  listeners.add(callback);
  window.addEventListener('storage', callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener('storage', callback);
  };
}

/**
 * Read current theme from the root `<html>` class list on the client.
 * @returns {'light' | 'dark'}
 */
function getSnapshot() {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

/**
 * Server-side snapshot fallback to avoid hydration mismatch.
 * @returns {'light' | 'dark'}
 */
function getServerSnapshot() {
  return 'light';
}

/**
 * Class-based light/dark theme toggle button.
 * Syncs `.dark` class on `document.documentElement` and persists preference.
 * @returns {import('react').JSX.Element}
 */
export default function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.classList.toggle('dark', next === 'dark');
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors in restricted environments
    }
    listeners.forEach((listener) => listener());
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      className="inline-flex items-center gap-2 rounded-lg border border-border-strong bg-elevated px-3 py-1.5 text-sm font-medium text-primary transition-colors hover:bg-muted-bg focus:outline-none focus:ring-2 focus:ring-accent"
    >
      {theme === 'dark' ? (
        <>
          <svg
            aria-hidden="true"
            className="h-4 w-4 text-amber-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
          </svg>
          <span>Light</span>
        </>
      ) : (
        <>
          <svg
            aria-hidden="true"
            className="h-4 w-4 text-slate-700 dark:text-slate-300"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
          </svg>
          <span>Dark</span>
        </>
      )}
    </button>
  );
}
