import { LayoutGrid, List } from 'lucide-react';
import { ReadingViewMode } from '../types/historicalReadings.types';

interface HistoricalReadingViewSwitcherProps {
  view: ReadingViewMode;
  onChange: (view: ReadingViewMode) => void;
}

export function HistoricalReadingViewSwitcher({
  view,
  onChange,
}: HistoricalReadingViewSwitcherProps) {
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => onChange('cards')}
        aria-label="Cards View"
        title="Cards View"
        className={`p-2 rounded-md border transition-colors ${
          view === 'cards'
            ? 'border-ems-primary bg-ems-primary-light text-ems-primary'
            : 'border-ems-border text-ems-muted hover:text-ems-text hover:bg-ems-bg'
        }`}
      >
        <LayoutGrid className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => onChange('timeline')}
        aria-label="Timeline View"
        title="Timeline View"
        className={`p-2 rounded-md border transition-colors ${
          view === 'timeline'
            ? 'border-ems-primary bg-ems-primary-light text-ems-primary'
            : 'border-ems-border text-ems-muted hover:text-ems-text hover:bg-ems-bg'
        }`}
      >
        <List className="w-4 h-4" />
      </button>
    </div>
  );
}
