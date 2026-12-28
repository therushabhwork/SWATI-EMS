import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { SelectOption, toTitleCase } from './SearchableSelect';

interface SearchableMultiSelectProps {
  label: string;
  selectedValues: string[];
  options: SelectOption[];
  placeholder?: string;
  onChange: (values: string[]) => void;
}

export function SearchableMultiSelect({
  label,
  selectedValues,
  options,
  placeholder = 'Select...',
  onChange,
}: SearchableMultiSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const formatted = useMemo(
    () => options.map((o) => ({ value: String(o.value), label: toTitleCase(o.label) })),
    [options]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return formatted;
    return formatted.filter((o) => o.label.toLowerCase().includes(q));
  }, [formatted, query]);

  const allSelected = formatted.length > 0 && selectedValues.length === formatted.length;

  const toggleValue = (val: string) => {
    if (selectedValues.includes(val)) {
      onChange(selectedValues.filter((v) => v !== val));
    } else {
      onChange([...selectedValues, val]);
    }
  };

  const toggleAll = () => {
    if (allSelected) {
      onChange([]);
    } else {
      onChange(formatted.map((o) => o.value));
    }
  };

  return (
    <div ref={ref} className="relative space-y-1">
      <div className="text-xs font-medium text-ems-text">{label}</div>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs bg-ems-surface border border-ems-border rounded-md text-left focus:outline-none focus:border-ems-primary"
      >
        <span className={`truncate ${selectedValues.length ? 'text-ems-text' : 'text-ems-muted'}`}>
          {selectedValues.length > 0 ? `Selected: ${selectedValues.length}` : placeholder}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-ems-muted shrink-0" />
      </button>

      {open && (
        <div className="absolute z-40 mt-1 w-full bg-ems-surface border border-ems-border rounded-md shadow-sm">
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 border-b border-ems-border">
            <Search className="w-3.5 h-3.5 text-ems-muted shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${label.toLowerCase()}...`}
              autoFocus
              className="w-full text-xs bg-transparent text-ems-text focus:outline-none"
            />
          </div>

          {formatted.length > 0 && (
            <label className="flex items-center gap-2 px-3 py-1.5 border-b border-ems-border text-xs font-medium text-ems-text cursor-pointer hover:bg-ems-bg">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={toggleAll}
                className="accent-ems-primary"
              />
              <span>Select All</span>
            </label>
          )}

          <div className="max-h-40 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <div className="px-3 py-2 text-xs text-ems-muted">No options available.</div>
            ) : (
              filtered.map((opt) => (
                <label
                  key={opt.value}
                  className="flex items-center gap-2 px-3 py-1.5 text-xs text-ems-text cursor-pointer hover:bg-ems-bg"
                >
                  <input
                    type="checkbox"
                    checked={selectedValues.includes(opt.value)}
                    onChange={() => toggleValue(opt.value)}
                    className="accent-ems-primary"
                  />
                  <span className="truncate">{opt.label}</span>
                </label>
              ))
            )}
          </div>

          <div className="flex items-center justify-between px-3 py-1.5 border-t border-ems-border text-xs">
            <span className="text-ems-muted">Selected: {selectedValues.length}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-ems-muted hover:text-ems-text"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="font-medium text-ems-primary hover:underline"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
