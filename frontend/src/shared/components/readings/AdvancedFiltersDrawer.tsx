import { useState } from 'react';
import { ChevronDown, ChevronRight, X } from 'lucide-react';
import { ReadingFilterValues } from '../../hooks/useReadingFilters';
import { MultiSelectOption, ReadingMultiSelect } from './ReadingMultiSelect';

interface FilterOptionsData {
  meters: MultiSelectOption[];
  parameters: MultiSelectOption[];
  qualities: MultiSelectOption[];
  units: MultiSelectOption[];
}

interface AdvancedFiltersDrawerProps {
  open: boolean;
  draft: ReadingFilterValues;
  options: FilterOptionsData;
  onChange: (next: ReadingFilterValues) => void;
  onApply: () => void;
  onClear: () => void;
  onClose: () => void;
}

const inputCls =
  'w-full h-9 px-2.5 text-xs bg-ems-surface border border-ems-border rounded text-ems-text focus:outline-none focus:border-ems-primary';

export function AdvancedFiltersDrawer({
  open,
  draft,
  options,
  onChange,
  onApply,
  onClear,
  onClose,
}: AdvancedFiltersDrawerProps) {
  const [showAdditional, setShowAdditional] = useState(false);

  if (!open) return null;

  const setField = <K extends keyof ReadingFilterValues>(key: K, value: ReadingFilterValues[K]) => {
    onChange({ ...draft, [key]: value });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="w-full max-w-2xl max-h-[85vh] bg-ems-surface border border-ems-border rounded-lg shadow-xl flex flex-col">
        <div className="px-4 py-3 border-b border-ems-border flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-ems-text">Advanced Filters</h2>
            <p className="text-xs text-ems-muted">Refine historical readings</p>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-ems-muted hover:text-ems-text">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ReadingMultiSelect
              label="Meter"
              placeholder="Select meters"
              options={options.meters}
              selected={draft.device_ids}
              onChange={(v) => setField('device_ids', v)}
            />
            <ReadingMultiSelect
              label="Parameter"
              placeholder="Select parameters"
              options={options.parameters}
              selected={draft.parameter_codes}
              onChange={(v) => setField('parameter_codes', v)}
            />
            <ReadingMultiSelect
              label="Quality"
              placeholder="Select quality"
              options={options.qualities}
              selected={draft.qualities}
              onChange={(v) => setField('qualities', v)}
            />
            <ReadingMultiSelect
              label="Unit"
              placeholder="Select units"
              options={options.units}
              selected={draft.units}
              onChange={(v) => setField('units', v)}
            />
          </div>

          <div className="space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-ems-muted">Value Range</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="number"
                placeholder="Minimum"
                value={draft.min_value}
                onChange={(e) => setField('min_value', e.target.value)}
                className={inputCls}
              />
              <input
                type="number"
                placeholder="Maximum"
                value={draft.max_value}
                onChange={(e) => setField('max_value', e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-ems-muted">Measurement Time</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="datetime-local"
                value={draft.measured_from}
                onChange={(e) => setField('measured_from', e.target.value)}
                className={inputCls}
              />
              <input
                type="datetime-local"
                value={draft.measured_to}
                onChange={(e) => setField('measured_to', e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div className="border-t border-ems-border pt-3">
            <button
              type="button"
              onClick={() => setShowAdditional((p) => !p)}
              className="flex items-center gap-1.5 text-xs font-semibold text-ems-text"
            >
              {showAdditional ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              <span>Additional Filters</span>
            </button>
            {showAdditional && (
              <div className="mt-3 space-y-3">
                <div>
                  <div className="text-[11px] text-ems-muted mb-1">Reading ID</div>
                  <input
                    type="number"
                    placeholder="Enter reading ID"
                    value={draft.reading_id}
                    onChange={(e) => setField('reading_id', e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <div className="text-[11px] text-ems-muted mb-1">Received Time</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="datetime-local"
                      value={draft.received_from}
                      onChange={(e) => setField('received_from', e.target.value)}
                      className={inputCls}
                    />
                    <input
                      type="datetime-local"
                      value={draft.received_to}
                      onChange={(e) => setField('received_to', e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-ems-muted mb-1">Sample Sequence</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="number"
                      placeholder="Minimum"
                      value={draft.min_sample_seq}
                      onChange={(e) => setField('min_sample_seq', e.target.value)}
                      className={inputCls}
                    />
                    <input
                      type="number"
                      placeholder="Maximum"
                      value={draft.max_sample_seq}
                      onChange={(e) => setField('max_sample_seq', e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="px-4 py-3 border-t border-ems-border flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClear}
            className="px-3 py-1.5 text-xs border border-ems-border rounded text-ems-text hover:bg-ems-bg"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={onApply}
            className="px-4 py-1.5 text-xs font-medium rounded bg-ems-primary text-white hover:bg-ems-primary-hover"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </div>
  );
}
