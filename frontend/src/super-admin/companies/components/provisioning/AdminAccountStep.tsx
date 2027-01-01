import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { FormField } from '../../../../shared/components/forms/FormField';

export interface AccountFormState {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  mustChangePassword: boolean;
}

interface AdminAccountStepProps {
  state: AccountFormState;
  errors: Record<string, string>;
  onChange: <K extends keyof AccountFormState>(field: K, value: AccountFormState[K]) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary';

export function AdminAccountStep({ state, errors, onChange }: AdminAccountStepProps) {
  const [showPw, setShowPw] = useState(false);

  return (
    <div className="space-y-4">
      <div>
        <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
          Company Admin Account
        </div>
        <p className="text-xs text-ems-muted mt-0.5">
          Create the primary administrator for this company.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField label="Admin Full Name" required error={errors.adminFullName}>
          <input
            type="text"
            value={state.fullName}
            onChange={(e) => onChange('fullName', e.target.value)}
            placeholder="Enter full name"
            className={inputCls}
          />
        </FormField>

        <FormField label="Admin Email" required error={errors.adminEmail}>
          <input
            type="email"
            value={state.email}
            onChange={(e) => onChange('email', e.target.value)}
            placeholder="Enter email"
            className={inputCls}
          />
        </FormField>

        <FormField label="Admin Password" required error={errors.adminPassword}>
          <div className="relative">
            <input
              type={showPw ? 'text' : 'password'}
              value={state.password}
              onChange={(e) => onChange('password', e.target.value)}
              placeholder="Enter password"
              className={`${inputCls} pr-9`}
            />
            <button
              type="button"
              onClick={() => setShowPw((p) => !p)}
              aria-label="Toggle password visibility"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ems-muted hover:text-ems-text"
            >
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </FormField>

        <FormField label="Confirm Password" required error={errors.adminConfirmPassword}>
          <input
            type={showPw ? 'text' : 'password'}
            value={state.confirmPassword}
            onChange={(e) => onChange('confirmPassword', e.target.value)}
            placeholder="Confirm password"
            className={inputCls}
          />
        </FormField>
      </div>

      <label className="flex items-center gap-2 text-xs font-medium text-ems-text cursor-pointer">
        <input
          type="checkbox"
          checked={state.mustChangePassword}
          onChange={(e) => onChange('mustChangePassword', e.target.checked)}
          className="accent-ems-primary"
        />
        Require password change at first login
      </label>
    </div>
  );
}
