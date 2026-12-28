import { useState } from 'react';

const RANGES = ['Today', 'Last 7 Days', 'Last 30 Days', 'Custom Range'] as const;

export function EnergyPerformance() {
  const [range, setRange] = useState<(typeof RANGES)[number]>('Today');

  return (
    <div className="space-y-3 pb-6 border-b border-ems-border">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
            Energy Performance
          </div>
          <div className="text-sm font-medium text-ems-text mt-0.5">Energy Consumption</div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                range === r
                  ? 'border-ems-primary bg-ems-primary-light text-ems-primary'
                  : 'border-ems-border text-ems-muted hover:text-ems-text'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="h-56 rounded-md border border-dashed border-ems-border flex flex-col items-center justify-center text-center px-4">
        <div className="text-sm font-medium text-ems-text">Chart Coming Soon</div>
        <p className="text-xs text-ems-muted mt-1">
          Energy consumption visualization will appear here in future.
        </p>
      </div>
    </div>
  );
}
