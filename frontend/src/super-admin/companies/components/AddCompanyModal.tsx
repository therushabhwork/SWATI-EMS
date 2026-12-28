import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import { FormField } from '../../../shared/components/forms/FormField';
import { apiClient } from '../../../shared/services/apiClient';

interface AddCompanyModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export function AddCompanyModal({ open, onClose, onCreated }: AddCompanyModalProps) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      await apiClient.post('/super-admin/companies', { code, name });
      setCode('');
      setName('');
      onCreated();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to create company');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="w-full max-w-md bg-ems-surface border border-ems-border rounded-[10px] shadow-md">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-ems-border">
          <h2 className="text-sm font-semibold text-ems-text">Add Company</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded-md text-ems-muted hover:text-ems-text hover:bg-ems-bg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <FormField label="Company Code" required>
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="ACME_IND"
              className="w-full px-3 py-2 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary"
            />
          </FormField>

          <FormField label="Company Name" required>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Acme Industries Ltd"
              className="w-full px-3 py-2 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary"
            />
          </FormField>

          {error && <p className="text-xs text-[var(--status-disconnected)]">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium border border-ems-border rounded-md hover:bg-ems-bg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium bg-ems-primary hover:bg-ems-primary-hover text-white rounded-md disabled:opacity-50"
            >
              {submitting ? 'Adding...' : 'Add Company'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
