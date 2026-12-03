'use client';

import dynamic from 'next/dynamic';

/**
 * Dynamically loaded Plotly component backed by plotly.js-cartesian-dist-min
 * with SSR disabled, per project rules.
 */
const PlotlyChart = dynamic(
  async () => {
    const [{ default: createPlotlyComponent }, { default: Plotly }] =
      await Promise.all([
        import('react-plotly.js/factory'),
        import('plotly.js-cartesian-dist-min'),
      ]);
    return createPlotlyComponent(Plotly);
  },
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[380px] w-full items-center justify-center rounded-lg border border-border-subtle bg-elevated text-xs text-muted animate-pulse">
        Loading plot...
      </div>
    ),
  }
);

export default PlotlyChart;
