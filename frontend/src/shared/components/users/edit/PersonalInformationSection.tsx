import { useEffect, useState } from 'react';
import { FormField } from '../../forms/FormField';

interface PersonalInformationSectionProps {
  fullName: string;
  email: string;
  isEditing: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: (data: { full_name: string; email: string }) => Promise<void>;
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary';

export function PersonalInformationSection({
  fullName,
  email,
  isEditing,
  onEdit,
  onCancel,
  onSave,
}: PersonalInformationSectionProps) {
  const [draftName, setDraftName] = useState(fullName);
  const [draftEmail, setDraftEmail] = useState(email);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setDraftName(fullName);
    setDraftEmail(email);
    setError('');
  }, [fullName, email, isEditing]);

  const handleSave = async () => {
    if (!draftName.trim() || !draftEmail.trim()) {
      setError('Full Name and Email Address are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({ full_name: draftName.trim(), email: draftEmail.trim() });
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to update personal information.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="py-5 border-b border-ems-border space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
          Personal Information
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
            <div className="text-xs text-ems-muted">Full Name</div>
            <div className="font-medium text-ems-text mt-0.5">{fullName || '—'}</div>
          </div>
          <div>
            <div className="text-xs text-ems-muted">Email Address</div>
            <div className="font-medium text-ems-text mt-0.5 normal-case">{email || '—'}</div>
          </div>
          <div>
            <div className="text-xs text-ems-muted">Phone Number</div>
            <div className="font-medium text-ems-text mt-0.5">—</div>
          </div>
          <div>
            <div className="text-xs text-ems-muted">Employee ID</div>
            <div className="font-medium text-ems-text mt-0.5">—</div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Full Name" required>
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                className={inputCls}
              />
            </FormField>
            <FormField label="Email Address" required>
              <input
                type="email"
                value={draftEmail}
                onChange={(e) => setDraftEmail(e.target.value)}
                className={`${inputCls} normal-case`}
              />
            </FormField>
          </div>
          {error && <p className="text-xs text-[var(--status-disconnected)]">{error}</p>}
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
