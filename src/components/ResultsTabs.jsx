'use client';

import { useState } from 'react';
import ResultsTable from './ResultsTable';
import ErrorPlot from './ErrorPlot';

/**
 * Tabbed container switching between the numerical Results table and the
 * log-log Error convergence plot.
 * @returns {import('react').JSX.Element}
 */
export default function ResultsTabs() {
  const [activeTab, setActiveTab] = useState(
    /** @type {'results' | 'error'} */ ('results')
  );

  return (
    <section
      aria-label="Results and error analysis"
      className="rounded-xl border border-border-subtle bg-surface p-5 shadow-sm"
    >
      <div
        role="tablist"
        aria-label="Analysis views"
        className="mb-4 flex items-center gap-1 border-b border-border-subtle pb-2"
      >
        <button
          type="button"
          role="tab"
          id="tab-results"
          aria-selected={activeTab === 'results'}
          aria-controls="panel-results"
          onClick={() => setActiveTab('results')}
          className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-accent ${
            activeTab === 'results'
              ? 'bg-accent/15 text-accent'
              : 'text-secondary hover:bg-elevated hover:text-primary'
          }`}
        >
          Results
        </button>

        <button
          type="button"
          role="tab"
          id="tab-error"
          aria-selected={activeTab === 'error'}
          aria-controls="panel-error"
          onClick={() => setActiveTab('error')}
          className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-accent ${
            activeTab === 'error'
              ? 'bg-accent/15 text-accent'
              : 'text-secondary hover:bg-elevated hover:text-primary'
          }`}
        >
          Error plot
        </button>
      </div>

      {activeTab === 'results' ? (
        <div id="panel-results" role="tabpanel" aria-labelledby="tab-results">
          <ResultsTable />
        </div>
      ) : (
        <div id="panel-error" role="tabpanel" aria-labelledby="tab-error">
          <ErrorPlot />
        </div>
      )}
    </section>
  );
}
