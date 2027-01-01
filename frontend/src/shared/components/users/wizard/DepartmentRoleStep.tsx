import { FormField } from '../../forms/FormField';
import { SearchableSelect } from '../../forms/SearchableSelect';

export interface DepartmentRoleState {
  department_id: string;
  reporting_manager_id: string;
  role_id: string;
}

interface DepartmentRoleStepProps {
  companyName: string;
  departments: { id: string; name: string }[];
  state: DepartmentRoleState;
  onChange: <K extends keyof DepartmentRoleState>(field: K, value: DepartmentRoleState[K]) => void;
}

const MANUFACTURING_DEPARTMENTS = [
  'Engineering',
  'Production',
  'Maintenance',
  'Quality Control',
  'Operations',
  'Utilities & Energy',
  'Health, Safety & Environment',
  'Supply Chain & Logistics',
  'Human Resources',
  'Finance & Accounts',
  'IT & Automation',
  'Administration',
];

export function DepartmentRoleStep({
  companyName,
  departments,
  state,
  onChange,
}: DepartmentRoleStepProps) {
  const deptOptions = [
    ...departments.map((d) => ({
      value: d.id,
      label: d.name.toUpperCase().includes('ADMIN')
        ? 'Admin'
        : d.name.toUpperCase().includes('USER')
        ? 'User'
        : d.name,
    })),
    ...MANUFACTURING_DEPARTMENTS.map((name) => ({ value: name, label: name })),
  ];
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-ems-text">Department & Role</h2>
        <p className="text-xs text-ems-muted mt-0.5">
          Assign the employee to an organizational unit and EMS role.
        </p>
      </div>

      <div className="space-y-4 pb-5 border-b border-ems-border">
        <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
          Company Information
        </div>
        <FormField label="Company" required>
          <input
            type="text"
            value={companyName}
            readOnly
            className="w-full px-3 py-2 text-sm bg-ems-bg/50 text-ems-muted border border-ems-border rounded-md"
          />
        </FormField>
      </div>

      <div className="space-y-4 pb-5 border-b border-ems-border">
        <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
          Department Information
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Department" required>
            <SearchableSelect
              value={state.department_id}
              options={deptOptions}
              onChange={(v) => onChange('department_id', v)}
              ariaLabel="Department"
            />
          </FormField>
          <FormField label="Reporting Manager">
            <input
              type="text"
              value={state.reporting_manager_id}
              onChange={(e) => onChange('reporting_manager_id', e.target.value)}
              placeholder="Optional manager"
              className="w-full px-3 py-2 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary"
            />
          </FormField>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
          System Access
        </div>
        <FormField label="User Role" required>
          <SearchableSelect
            value={state.role_id}
            options={departments.map((d) => ({
              value: d.id,
              label: d.name.toUpperCase().includes('ADMIN') ? 'Admin' : 'User',
            }))}
            onChange={(v) => onChange('role_id', v)}
            ariaLabel="User Role"
          />
        </FormField>
        <p className="text-xs text-ems-muted">Access according to the assigned company role.</p>
      </div>
    </div>
  );
}
