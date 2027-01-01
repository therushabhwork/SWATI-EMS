import { X } from 'lucide-react';
import { ReadingFilterValues } from '../../hooks/useReadingFilters';

interface AppliedFilterChipsProps {
  filters: ReadingFilterValues;
  onRemove: (key: keyof ReadingFilterValues) => void;
  onClearAll: () => void;
}

export function AppliedFilterChips({ filters, onRemove, onClearAll }: AppliedFilterChipsProps) {
  const chips: { key: keyof ReadingFilterValues; label: string }[] = [];
  if (filters.device_ids.length) chips.push({ key: 'device_ids', label: `Meter (${filters.device_ids.length})` });
  if (filters.parameter_codes.length) chips.push({ key: 'parameter_codes', label: `Parameter (${filters.parameter_codes.length})` });
  if (filters.qualities.length) chips.push({ key: 'qualities', label: `Quality (${filters.qualities.length})` });
  if (filters.units.length) chips.push({ key: 'units', label: `Unit (${filters.units.length})` });
  if (filters.min_value) chips.push({ key: 'min_value', label: `Min: ${filters.min_value}` });
  if (filters.max_value) chips.push({ key: 'max_value', label: `Max: ${filters.max_value}` });
  if (filters.measured_from) chips.push({ key: 'measured_from', label: `From: ${filters.measured_from.replace('T', ' ')}` });
  if (filters.measured_to) chips.push({ key: 'measured_to', label: `To: ${filters.measured_to.replace('T', ' ')}` });
  if (filters.reading_id) chips.push({ key: 'reading_id', label: `ID: ${filters.reading_id}` });
  if (filters.received_from) chips.push({ key: 'received_from', label: `Received From` });
  if (filters.received_to) chips.push({ key: 'received_to', label: `Received To` });
  if (filters.min_sample_seq) chips.push({ key: 'min_sample_seq', label: `Seq >= ${filters.min_sample_seq}` });
  if (filters.max_sample_seq) chips.push({ key: 'max_sample_seq', label: `Seq <= ${filters.max_sample_seq}` });
  if (filters.ingestion_batch_ids) chips.push({ key: 'ingestion_batch_ids', label: `Batch ID` });

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((c) => (
        <span
          key={c.key}
          className="inline-flex items-center gap-1 px-2 py-0.5 text-xs bg-ems-bg border border-ems-border rounded text-ems-text"
        >
          {c.label}
          <button type="button" onClick={() => onRemove(c.key)} className="text-ems-muted hover:text-ems-text">
            <X className="w-3 h-3" />
          </button>
        </span>
      ))}
      <button type="button" onClick={onClearAll} className="text-xs text-ems-primary hover:underline">
        Clear All
      </button>
    </div>
  );
}
