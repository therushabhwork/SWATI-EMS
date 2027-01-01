import { FormField } from '../../../../shared/components/forms/FormField';
import { SearchableSelect } from '../../../../shared/components/forms/SearchableSelect';

export interface CompanyInfoState {
  name: string;
  code: string;
  website: string;
  email: string;
  contactPhone: string;
  isActive: boolean;
}

interface CompanyInformationStepProps {
  state: CompanyInfoState;
  errors: Record<string, string>;
  onChange: <K extends keyof CompanyInfoState>(field: K, value: CompanyInfoState[K]) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary';

export function CompanyInformationStep({
  state,
  errors,
  onChange,
}: CompanyInformationStepProps) {
  return (
    <div className="space-y-4">
      <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
        Company Information
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField label="Company Name" required error={errors.companyName}>
          <input
            type="text"
            value={state.name}
            onChange={(e) => onChange('name', e.target.value)}
            placeholder="Enter company name"
            className={inputCls}
          />
        </FormField>

        <FormField label="Company Code" error={errors.companyCode}>
          <input
            type="text"
            value={state.code}
            onChange={(e) => onChange('code', e.target.value)}
            placeholder="Auto-generated or custom code"
            className={inputCls}
          />
        </FormField>

        <FormField label="Company Website" error={errors.companyWebsite}>
          <input
            type="url"
            value={state.website}
            onChange={(e) => onChange('website', e.target.value)}
            placeholder="https://example.com"
            className={inputCls}
          />
        </FormField>

        <FormField label="Company Email" error={errors.companyEmail}>
          <input
            type="email"
            value={state.email}
            onChange={(e) => onChange('email', e.target.value)}
            placeholder="company@example.com"
            className={inputCls}
          />
        </FormField>

        <FormField label="Contact Number">
          <input
            type="text"
            value={state.contactPhone}
            onChange={(e) => onChange('contactPhone', e.target.value)}
            placeholder="Enter contact number"
            className={inputCls}
          />
        </FormField>

        <FormField label="Company Status" required>
          <SearchableSelect
            value={state.isActive ? 'active' : 'inactive'}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
            onChange={(val) => onChange('isActive', val === 'active')}
            ariaLabel="Company Status"
          />
        </FormField>
      </div>
    </div>
  );
}
