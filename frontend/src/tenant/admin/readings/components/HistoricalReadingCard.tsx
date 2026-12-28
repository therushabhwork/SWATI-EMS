import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { StatusText } from '../../../../shared/components/ui/StatusText';
import { HistoricalReadingItem } from '../types/historicalReadings.types';
import { HistoricalReadingDetails } from './HistoricalReadingDetails';

interface HistoricalReadingCardProps {
  reading: HistoricalReadingItem;
}

export function HistoricalReadingCard({ reading }: HistoricalReadingCardProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border border-ems-border rounded-lg p-4 bg-ems-surface flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-ems-text truncate">
              {reading.meter_name || reading.device_id}
            </h3>
            <div className="text-xs text-ems-muted mt-0.5 truncate">
              {reading.meter_code || reading.device_id}
            </div>
          </div>
          <StatusText status={reading.quality || 'UNKNOWN'} prefix="Quality" />
        </div>

        <div className="mt-3 pt-3 border-t border-ems-border space-y-2 text-xs">
          <div>
            <div className="text-ems-muted">Measured At</div>
            <div className="font-medium text-ems-text mt-0.5">{reading.measured_at}</div>
          </div>
          <div className="p-2.5 rounded-md border border-ems-border">
            <div className="text-[11px] text-ems-muted">
              {reading.parameter_name || reading.parameter_code}
            </div>
            <div className="text-sm font-semibold text-ems-text mt-0.5">
              {reading.value !== null && reading.value !== undefined
                ? `${reading.value} ${reading.unit || ''}`
                : '—'}
            </div>
          </div>
        </div>

        {expanded && <HistoricalReadingDetails reading={reading} />}
      </div>

      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="mt-3 pt-2.5 border-t border-ems-border w-full flex items-center justify-center gap-1 text-xs font-medium text-ems-primary hover:underline"
      >
        {expanded ? (
          <>
            <span>Collapse Details</span>
            <ChevronUp className="w-3.5 h-3.5" />
          </>
        ) : (
          <>
            <span>Expand Reading Details</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </>
        )}
      </button>
    </div>
  );
}
