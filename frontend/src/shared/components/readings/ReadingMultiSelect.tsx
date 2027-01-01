import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';

export interface MultiSelectOption {
  value: string;
  label: string;
}

interface ReadingMultiSelectProps {
  label: string;
  placeholder: string;
  options: MultiSelectOption[];
  selected: string[];
  onChange: (next: string[]) => void;
}

export function ReadingMultiSelect({
  label,
  placeholder,
  options,
  selected,
  onChange,
}: ReadingMultiSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
  }, [options, query]);

  const allSelected = options.length > 0 && selected.length === options.length;

  const toggleAll = () => {
    onChange(allSelected ? [] : options.map((o) => o.value));
  };

  const toggleOne = (val: string) => {
    onChange(selected.includes(val) ? selected.filter((v) => v !== val) : [...selected, val]);
  };

  return (
    <div ref={ref} className="relative space-y-1">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-ems-muted">{label}</div>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="w-full h-9 px-2.5 text-xs bg-ems-surface border border-ems-border rounded flex items-center justify-between gap-2 text-ems-text"
      >
        <span className={selected.length ? 'text-ems-text truncate' : 'text-ems-muted truncate'}>
          {selected.length ? `${selected.length} selected` : placeholder}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-ems-muted shrink-0" />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full bg-ems-surface border border-ems-border rounded shadow-lg">
          <div className="p-2 border-b border-ems-border flex items-center gap-1.5">
            <Search className="w-3.5 h-3.5 text-ems-muted shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${label.toLowerCase()}...`}
              className="w-full text-xs bg-transparent outline-none text-ems-text"
            />
          </div>
          <div className="max-h-44 overflow-y-auto py-1">
            {options.length > 0 && (
              <label className="flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium text-ems-text hover:bg-ems-bg cursor-pointer border-b border-ems-border/60">
                <input type="checkbox" checked={allSelected} onChange={toggleAll} className="accent-ems-primary" />
                <span>Select All</span>
              </label>
            )}
            {filtered.length === 0 ? (
              <div className="px-2.5 py-2 text-xs text-ems-muted">No options</div>
            ) : (
              filtered.map((opt) => (
                <label
                  key={opt.value}
                  className="flex items-center gap-2 px-2.5 py-1.5 text-xs text-ems-text hover:bg-ems-bg cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(opt.value)}
                    onChange={() => toggleOne(opt.value)}
                    className="accent-ems-primary"
                  />
                  <span className="truncate">{opt.label}</span>
                </label>
              ))
            )}
          </div>
          <div className="px-2.5 py-1.5 border-t border-ems-border flex items-center justify-between text-[11px] text-ems-muted">
            <span>{selected.length} selected</span>
            <button type="button" onClick={() => onChange([])} className="text-ems-primary hover:underline">
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
