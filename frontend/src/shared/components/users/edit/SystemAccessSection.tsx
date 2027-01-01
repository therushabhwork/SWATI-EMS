import { useEffect, useState } from 'react';
import { FormField } from '../../forms/FormField';
import { SearchableSelect } from '../../forms/SearchableSelect';

interface SystemAccessSectionProps {
  role: string;
  isActive: boolean;
  isEditing: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: (data: { is_active: boolean }) => Promise<void>;
}

export function SystemAccessSection({
  role,
  isActive,
  isEditing,
  onEdit,
  onCancel,
  onSave,
}: SystemAccessSectionProps) {
  const [draftActive, setDraftActive] = useState(isActive);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraftActive(isActive);
  }, [isActive, isEditing]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({ is_active: draftActive });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="py-5 border-b border-ems-border space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
          System Access
        </h2>
        {!isEditing && (
          <button
            type="button"
            onClick={onEdit}
            className="px-3 py-1 text-xs font-medium border border-ems-border rounded-md hover:bg-ems-bg"
          >
            Edit
          </button>
        )}
      </div>

      {!isEditing ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-xs text-ems-muted">System Role</div>
            <div className="font-medium text-ems-text mt-0.5">{role}</div>
          </div>
          <div>
            <div className="text-xs text-ems-muted">Account Status</div>
            <div
              className={`font-medium mt-0.5 ${
                isActive
                  ? 'text-[var(--status-connected)]'
                  : 'text-[var(--status-disconnected)]'
              }`}
            >
              {isActive ? 'Active' : 'Inactive'}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="System Role">
              <input
                type="text"
                value={role}
                readOnly
                className="w-full px-3 py-2 text-sm bg-ems-bg/50 text-ems-muted border border-ems-border rounded-md"
              />
            </FormField>
            <FormField label="Account Status">
              <SearchableSelect
                value={draftActive ? 'active' : 'inactive'}
                options={[
                  { value: 'active', label: 'Active' },
                  { value: 'inactive', label: 'Inactive' },
                ]}
                onChange={(v) => setDraftActive(v === 'active')}
                ariaLabel="Account Status"
              />
            </FormField>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-3 py-1.5 text-xs font-medium border border-ems-border rounded-md hover:bg-ems-bg"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="px-4 py-1.5 text-xs font-medium bg-ems-primary hover:bg-ems-primary-hover text-white rounded-md disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
