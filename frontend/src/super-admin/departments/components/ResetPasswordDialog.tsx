import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import { FormField } from '../../../shared/components/forms/FormField';

interface ResetPasswordDialogProps {
  open: boolean;
  userName: string;
  onClose: () => void;
  onReset: (newPassword: string) => Promise<void>;
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary';

export function ResetPasswordDialog({
  open,
  userName,
  onClose,
  onReset,
}: ResetPasswordDialogProps) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onReset(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="w-full max-w-md bg-ems-surface border border-ems-border rounded-[10px] shadow-md">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-ems-border">
          <h2 className="text-sm font-semibold text-ems-text">Reset Password</h2>
          <button type="button" onClick={onClose} className="p-1 text-ems-muted hover:text-ems-text">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="text-xs text-ems-muted">
            User: <span className="font-medium text-ems-text">{userName}</span>
          </div>
          <FormField label="New Password" required>
            <input
              required
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              className={inputCls}
            />
          </FormField>
          <FormField label="Confirm Password" required>
            <input
              required
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className={inputCls}
            />
          </FormField>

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
              {submitting ? 'Resetting...' : 'Reset Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
