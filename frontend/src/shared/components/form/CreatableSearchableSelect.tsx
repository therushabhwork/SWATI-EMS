import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Plus, Search } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

interface CreatableSearchableSelectProps {
  value: string;
  options: SelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  onCreateOption?: (label: string) => Promise<void> | void;
}

export function CreatableSearchableSelect({
  value,
  options,
  placeholder = 'Select...',
  searchPlaceholder = 'Search...',
  disabled = false,
  onChange,
  onCreateOption,
}: CreatableSearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const selectedLabel = useMemo(
    () => options.find((o) => o.value === value)?.label || (value ? value : ''),
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  const exactMatch = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.some((o) => o.label.toLowerCase() === q) : true;
  }, [options, query]);

  const handleCreate = async () => {
    const trimmed = query.trim();
    if (!trimmed || !onCreateOption || creating) return;
    setCreating(true);
    try {
      await onCreateOption(trimmed);
      setQuery('');
      setOpen(false);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className="w-full h-9 px-3 text-left text-sm bg-ems-surface border border-ems-border rounded flex items-center justify-between gap-2 disabled:opacity-50"
      >
        <span className={selectedLabel ? 'text-ems-text truncate' : 'text-ems-muted truncate'}>
          {selectedLabel || placeholder}
        </span>
        <ChevronDown className="w-4 h-4 text-ems-muted shrink-0" />
      </button>

      {open && (
        <div className="absolute z-40 mt-1 w-full bg-ems-surface border border-ems-border rounded shadow-lg">
          <div className="p-2 border-b border-ems-border flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-ems-muted shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              autoFocus
              className="w-full text-xs outline-none bg-transparent text-ems-text"
            />
          </div>
          <div className="max-h-48 overflow-y-auto py-1">
            {filtered.length === 0 && !onCreateOption && (
              <div className="px-3 py-2 text-xs text-ems-muted">No matching items</div>
            )}
            {filtered.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                  setQuery('');
                }}
                className={`w-full text-left px-3 py-1.5 text-xs hover:bg-ems-surface ${
                  opt.value === value ? 'font-semibold text-ems-primary bg-ems-surface/60' : 'text-ems-text'
                }`}
              >
                {opt.label}
              </button>
            ))}
            {onCreateOption && query.trim() && !exactMatch && (
              <button
                type="button"
                disabled={creating}
                onClick={handleCreate}
                className="w-full text-left px-3 py-2 text-xs font-medium text-ems-primary hover:bg-ems-surface border-t border-ems-border flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                {creating ? 'Adding...' : `Add "${query.trim()}"`}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
