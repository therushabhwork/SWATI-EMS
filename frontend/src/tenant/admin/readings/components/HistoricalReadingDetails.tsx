import { HistoricalReadingItem } from '../types/historicalReadings.types';

interface HistoricalReadingDetailsProps {
  reading: HistoricalReadingItem;
}

export function HistoricalReadingDetails({ reading }: HistoricalReadingDetailsProps) {
  return (
    <div className="mt-3 pt-3 border-t border-ems-border space-y-2 text-xs">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <span className="text-ems-muted">Parameter Code:</span>{' '}
          <span className="font-medium text-ems-text">{reading.parameter_code}</span>
        </div>
        <div>
          <span className="text-ems-muted">Value:</span>{' '}
          <span className="font-medium text-ems-text">
            {reading.value !== null && reading.value !== undefined
              ? `${reading.value} ${reading.unit || ''}`
              : '—'}
          </span>
        </div>
        <div>
          <span className="text-ems-muted">Quality:</span>{' '}
          <span className="font-medium text-ems-text">{reading.quality || '—'}</span>
        </div>
        <div>
          <span className="text-ems-muted">Measured At:</span>{' '}
          <span className="font-medium text-ems-text">{reading.measured_at}</span>
        </div>
      </div>
    </div>
  );
}
