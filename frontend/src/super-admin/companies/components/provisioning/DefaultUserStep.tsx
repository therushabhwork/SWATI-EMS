import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { FormField } from '../../../../shared/components/forms/FormField';
import { AccountFormState } from './AdminAccountStep';

interface DefaultUserStepProps {
  state: AccountFormState;
  errors: Record<string, string>;
  onChange: <K extends keyof AccountFormState>(field: K, value: AccountFormState[K]) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary';

export function DefaultUserStep({ state, errors, onChange }: DefaultUserStepProps) {
  const [showPw, setShowPw] = useState(false);

  return (
    <div className="space-y-4">
      <div>
        <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
          Default User Account
        </div>
        <p className="text-xs text-ems-muted mt-0.5">
          Create one initial normal user for this company.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField label="User Full Name" required error={errors.userFullName}>
          <input
            type="text"
            value={state.fullName}
            onChange={(e) => onChange('fullName', e.target.value)}
            placeholder="Enter full name"
            className={inputCls}
          />
        </FormField>

        <FormField label="User Email" required error={errors.userEmail}>
          <input
            type="email"
            value={state.email}
            onChange={(e) => onChange('email', e.target.value)}
            placeholder="Enter email"
            className={inputCls}
          />
        </FormField>

        <FormField label="User Password" required error={errors.userPassword}>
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

        <FormField label="Confirm Password" required error={errors.userConfirmPassword}>
          <input
            type={showPw ? 'text' : 'password'}
            value={state.confirmPassword}
            onChange={(e) => onChange('confirmPassword', e.target.value)}
            placeholder="Confirm password"
            className={inputCls}
          />
        </FormField>

        <FormField label="User Role">
          <input
            type="text"
            value="Company User"
            readOnly
            className={`${inputCls} bg-ems-bg/50 text-ems-muted`}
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
