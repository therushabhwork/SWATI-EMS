import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { FormField } from '../../forms/FormField';
import { SearchableSelect } from '../../forms/SearchableSelect';

export interface AccountSecurityState {
  password: string;
  confirm_password: string;
  is_active: boolean;
}

interface AccountSecurityStepProps {
  email: string;
  fullName: string;
  companyName: string;
  departmentName: string;
  roleName: string;
  state: AccountSecurityState;
  errors: Record<string, string>;
  onChange: <K extends keyof AccountSecurityState>(field: K, value: AccountSecurityState[K]) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary';

export function AccountSecurityStep({
  email,
  fullName,
  companyName,
  departmentName,
  roleName,
  state,
  errors,
  onChange,
}: AccountSecurityStepProps) {
  const [showPw, setShowPw] = useState(false);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-ems-text">Account Security</h2>
        <p className="text-xs text-ems-muted mt-0.5">
          Configure login credentials and account availability.
        </p>
      </div>

      <div className="space-y-4 pb-5 border-b border-ems-border">
        <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
          Login Information
        </div>
        <FormField label="Email Address" required>
          <input
            type="email"
            value={email}
            readOnly
            className="w-full px-3 py-2 text-sm bg-ems-bg/50 text-ems-muted border border-ems-border rounded-md normal-case"
          />
        </FormField>
      </div>

      <div className="space-y-4 pb-5 border-b border-ems-border">
        <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
          Password Configuration
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Password" required error={errors.password}>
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
          <FormField label="Confirm Password" required error={errors.confirm_password}>
            <input
              type={showPw ? 'text' : 'password'}
              value={state.confirm_password}
              onChange={(e) => onChange('confirm_password', e.target.value)}
              placeholder="Confirm password"
              className={inputCls}
            />
          </FormField>
        </div>

        <FormField label="Account Status" required>
          <SearchableSelect
            value={state.is_active ? 'active' : 'inactive'}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
            onChange={(v) => onChange('is_active', v === 'active')}
            ariaLabel="Account Status"
          />
        </FormField>
      </div>

      <div className="space-y-2 text-xs">
        <div className="font-semibold capitalize tracking-wide text-ems-muted">User Summary</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-4 rounded-md border border-ems-border">
          <div><span className="text-ems-muted">Employee Name:</span> {fullName || '—'}</div>
          <div><span className="text-ems-muted">Company:</span> {companyName || '—'}</div>
          <div><span className="text-ems-muted">Department:</span> {departmentName || '—'}</div>
          <div><span className="text-ems-muted">Role:</span> {roleName || '—'}</div>
          <div><span className="text-ems-muted">Account Status:</span> {state.is_active ? 'Active' : 'Inactive'}</div>
        </div>
      </div>
    </div>
  );
}
