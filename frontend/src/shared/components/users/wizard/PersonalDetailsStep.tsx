import { FormField } from '../../forms/FormField';
import { SearchableSelect } from '../../forms/SearchableSelect';

export interface PersonalDetailsState {
  full_name: string;
  email: string;
  phone_number: string;
  employee_code: string;
  designation: string;
  employment_type: string;
  joining_date: string;
}

interface PersonalDetailsStepProps {
  state: PersonalDetailsState;
  errors: Record<string, string>;
  onChange: <K extends keyof PersonalDetailsState>(field: K, value: PersonalDetailsState[K]) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary';

export function PersonalDetailsStep({ state, errors, onChange }: PersonalDetailsStepProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-ems-text">Personal Details</h2>
        <p className="text-xs text-ems-muted mt-0.5">Enter the employee's basic information.</p>
      </div>

      <div className="space-y-4 pb-5 border-b border-ems-border">
        <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
          Personal Information
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Full Name" required error={errors.full_name}>
            <input
              type="text"
              value={state.full_name}
              onChange={(e) => onChange('full_name', e.target.value)}
              placeholder="Enter full name"
              className={inputCls}
            />
          </FormField>
          <FormField label="Email Address" required error={errors.email}>
            <input
              type="email"
              value={state.email}
              onChange={(e) => onChange('email', e.target.value)}
              placeholder="Enter email address"
              className={inputCls}
            />
          </FormField>
          <FormField label="Phone Number">
            <input
              type="tel"
              value={state.phone_number}
              onChange={(e) => onChange('phone_number', e.target.value)}
              placeholder="Enter phone number"
              className={inputCls}
            />
          </FormField>
          <FormField label="Employee ID">
            <input
              type="text"
              value={state.employee_code}
              onChange={(e) => onChange('employee_code', e.target.value)}
              placeholder="EMP-001"
              className={inputCls}
            />
          </FormField>
        </div>
      </div>

      <div className="space-y-4">
        <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
          Employee Information
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Designation">
            <input
              type="text"
              value={state.designation}
              onChange={(e) => onChange('designation', e.target.value)}
              placeholder="e.g. Energy Manager"
              className={inputCls}
            />
          </FormField>
          <FormField label="Employment Type">
            <SearchableSelect
              value={state.employment_type}
              options={[
                { value: 'FULL_TIME', label: 'Full Time' },
                { value: 'PART_TIME', label: 'Part Time' },
                { value: 'CONTRACT', label: 'Contract' },
                { value: 'TEMPORARY', label: 'Temporary' },
                { value: 'INTERN', label: 'Intern' },
              ]}
              onChange={(v) => onChange('employment_type', v)}
              ariaLabel="Employment Type"
            />
          </FormField>
          <FormField label="Joining Date">
            <input
              type="date"
              value={state.joining_date}
              onChange={(e) => onChange('joining_date', e.target.value)}
              className={inputCls}
            />
          </FormField>
        </div>
      </div>
    </div>
  );
}
