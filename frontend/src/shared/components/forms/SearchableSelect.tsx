import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';

export interface SelectOption {
  value: string | number;
  label: string;
}

interface SearchableSelectProps {
  value: string | number;
  options: SelectOption[];
  placeholder?: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
}

export function toTitleCase(text: string): string {
  return text
    .toLowerCase()
    .replace(/(^|\s)\S/g, (ch) => ch.toUpperCase());
}

export function SearchableSelect({
  value,
  options,
  placeholder = 'Select...',
  onChange,
  ariaLabel,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const formattedOptions = useMemo(
    () =>
      options.map((opt) => ({
        value: String(opt.value),
        label: toTitleCase(opt.label),
      })),
    [options]
  );

  const selectedOption = formattedOptions.find((o) => o.value === String(value));

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return formattedOptions;
    return formattedOptions.filter((o) => o.label.toLowerCase().includes(q));
  }, [formattedOptions, query]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => {
          setOpen((prev) => !prev);
          setQuery('');
        }}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 text-sm bg-ems-surface border border-ems-border rounded-md text-left focus:outline-none focus:border-ems-primary"
      >
        <span className={`truncate ${selectedOption ? 'text-ems-text' : 'text-ems-muted'}`}>
          {selectedOption ? selectedOption.label : toTitleCase(placeholder)}
        </span>
        <ChevronDown className="w-4 h-4 text-ems-muted shrink-0" />
      </button>

      {open && (
        <div className="absolute z-30 mt-1 w-full bg-ems-surface border border-ems-border rounded-md shadow-sm">
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 border-b border-ems-border">
            <Search className="w-3.5 h-3.5 text-ems-muted shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search..."
              autoFocus
              className="w-full text-xs bg-transparent text-ems-text focus:outline-none"
            />
          </div>
          <div className="max-h-48 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <div className="px-3 py-2 text-xs text-ems-muted">No matching options</div>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.value === String(value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                      setQuery('');
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs transition-colors ${
                      isSelected
                        ? 'bg-ems-primary-light text-ems-primary font-medium'
                        : 'text-ems-text hover:bg-ems-bg'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
