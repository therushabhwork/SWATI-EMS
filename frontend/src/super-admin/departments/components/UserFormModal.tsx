import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { FormField } from '../../../shared/components/forms/FormField';
import { DepartmentUserItem } from './DepartmentUserCard';

interface UserFormModalProps {
  open: boolean;
  editingUser: DepartmentUserItem | null;
  onClose: () => void;
  onSubmit: (payload: {
    full_name: string;
    email: string;
    password?: string;
    is_active: boolean;
  }) => Promise<void>;
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary';

export function UserFormModal({ open, editingUser, onClose, onSubmit }: UserFormModalProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setFullName(editingUser?.full_name ?? '');
      setEmail(editingUser?.email ?? '');
      setPassword('');
      setConfirmPassword('');
      setIsActive(editingUser?.is_active ?? true);
      setError('');
    }
  }, [open, editingUser]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!editingUser) {
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }
    setError('');
    setSubmitting(true);
    try {
      await onSubmit({
        full_name: fullName.trim(),
        email: email.trim(),
        password: editingUser ? undefined : password,
        is_active: isActive,
      });
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to save user.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="w-full max-w-md bg-ems-surface border border-ems-border rounded-[10px] shadow-md">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-ems-border">
          <h2 className="text-sm font-semibold text-ems-text">
            {editingUser ? 'Edit User' : 'Add User'}
          </h2>
          <button type="button" onClick={onClose} className="p-1 text-ems-muted hover:text-ems-text">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <FormField label="Full Name" required>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter full name"
              className={inputCls}
            />
          </FormField>

          <FormField label="Email ID" required>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email"
              className={inputCls}
            />
          </FormField>

          {!editingUser && (
            <>
              <FormField label="Password" required>
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className={inputCls}
                />
              </FormField>
              <FormField label="Confirm Password" required>
                <input
                  required
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm password"
                  className={inputCls}
                />
              </FormField>
            </>
          )}

          <label className="flex items-center gap-2 text-xs font-medium text-ems-text cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-ems-primary"
            />
            Active Account
          </label>

          {error && <p className="text-xs text-[var(--status-disconnected)]">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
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
              {submitting ? 'Saving...' : editingUser ? 'Save Changes' : 'Add User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
