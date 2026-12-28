import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { StatusText } from '../../../../shared/components/ui/StatusText';
import { HistoricalReadingItem } from '../types/historicalReadings.types';
import { HistoricalReadingDetails } from './HistoricalReadingDetails';

interface HistoricalReadingTimelineProps {
  readings: HistoricalReadingItem[];
}

function getDateKey(measuredAt: string): string {
  const d = new Date(measuredAt);
  if (Number.isNaN(d.getTime())) return measuredAt.slice(0, 10) || 'Unknown Date';
  return d.toLocaleDateString(undefined, { day: '2-digit', month: 'long', year: 'numeric' });
}

function getTimeLabel(measuredAt: string): string {
  const d = new Date(measuredAt);
  if (Number.isNaN(d.getTime())) return measuredAt;
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

export function HistoricalReadingTimeline({ readings }: HistoricalReadingTimelineProps) {
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  // O(n) grouping by date
  const grouped = useMemo(() => {
    const map = new Map<string, HistoricalReadingItem[]>();
    for (const r of readings) {
      const key = getDateKey(r.measured_at);
      const list = map.get(key);
      if (list) list.push(r);
      else map.set(key, [r]);
    }
    return Array.from(map.entries());
  }, [readings]);

  return (
    <div className="space-y-6">
      {grouped.map(([dateLabel, items]) => (
        <div key={dateLabel} className="space-y-3">
          <div className="text-xs font-semibold tracking-wide text-ems-muted">{dateLabel}</div>
          <div className="border-l-2 border-ems-border pl-4 space-y-4">
            {items.map((r) => {
              const rowKey = `${r.id}-${r.measured_at}`;
              const isExpanded = expandedKey === rowKey;
              return (
                <div key={rowKey} className="relative pb-4 border-b border-ems-border last:border-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-ems-primary">
                      {getTimeLabel(r.measured_at)}
                    </div>
                    <StatusText status={r.quality || 'UNKNOWN'} prefix="Quality" />
                  </div>

                  <div className="mt-1">
                    <div className="text-sm font-semibold text-ems-text">
                      {r.meter_name || r.device_id}
                    </div>
                    <div className="text-xs text-ems-muted">
                      {r.meter_code || r.device_id}
                    </div>
                  </div>

                  <div className="mt-2 text-xs text-ems-text">
                    <span className="text-ems-muted">{r.parameter_name || r.parameter_code}: </span>
                    <span className="font-semibold">
                      {r.value !== null && r.value !== undefined
                        ? `${r.value} ${r.unit || ''}`
                        : '—'}
                    </span>
                  </div>

                  {isExpanded && <HistoricalReadingDetails reading={r} />}

                  <button
                    type="button"
                    onClick={() => setExpandedKey(isExpanded ? null : rowKey)}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-ems-primary hover:underline"
                  >
                    {isExpanded ? (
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
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
