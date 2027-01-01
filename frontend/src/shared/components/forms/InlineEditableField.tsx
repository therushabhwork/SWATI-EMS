import { KeyboardEvent, useEffect, useState } from 'react';
import { Pencil } from 'lucide-react';

interface InlineEditableFieldProps {
  label: string;
  value: string;
  type?: 'text' | 'email' | 'number';
  options?: { value: string; label: string }[];
  onSave?: (newValue: string) => Promise<void>;
}

export function InlineEditableField({
  label,
  value,
  type = 'text',
  options,
  onSave,
}: InlineEditableFieldProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const handleKeyDown = async (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setDraft(value);
      setEditing(false);
    } else if (e.key === 'Enter' && onSave) {
      e.preventDefault();
      if (draft.trim() === value.trim() || saving) {
        setEditing(false);
        return;
      }
      setSaving(true);
      try {
        await onSave(draft.trim());
        setEditing(false);
      } finally {
        setSaving(false);
      }
    }
  };

  return (
    <div className="group flex items-center gap-2 min-h-[28px]">
      <span className="text-ems-muted shrink-0">{label}:</span>
      {editing ? (
        options ? (
          <select
            value={draft}
            disabled={saving}
            onChange={async (e) => {
              const next = e.target.value;
              setDraft(next);
              if (onSave && next !== value) {
                setSaving(true);
                try {
                  await onSave(next);
                } finally {
                  setSaving(false);
                }
              }
              setEditing(false);
            }}
            onBlur={() => setEditing(false)}
            autoFocus
            className="px-2 py-0.5 text-sm bg-ems-surface border border-ems-primary rounded focus:outline-none min-w-[140px]"
          >
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            type={type}
            value={draft}
            disabled={saving}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={() => {
              setDraft(value);
              setEditing(false);
            }}
            autoFocus
            className="px-2 py-0.5 text-sm bg-ems-surface border border-ems-primary rounded focus:outline-none min-w-[140px]"
          />
        )
      ) : (
        <>
          <span className="text-ems-text">{value || '—'}</span>
          {onSave && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              aria-label={`Edit ${label}`}
              className="opacity-0 group-hover:opacity-100 p-1 rounded text-ems-muted hover:text-ems-primary transition-opacity"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          )}
        </>
      )}
    </div>
  );
}
