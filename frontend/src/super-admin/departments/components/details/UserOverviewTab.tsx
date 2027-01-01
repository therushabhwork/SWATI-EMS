import { InlineEditableField } from '../../../../shared/components/forms/InlineEditableField';

interface UserOverviewTabProps {
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  onViewPermissions: () => void;
  onUpdateField?: (field: 'full_name' | 'email' | 'is_active', value: string) => Promise<void>;
}

export function UserOverviewTab({
  fullName,
  email,
  role,
  isActive,
  createdAt,
  onViewPermissions,
  onUpdateField,
}: UserOverviewTabProps) {
  return (
    <div className="space-y-6 text-sm">
      <div className="space-y-3 pb-5 border-b border-ems-border">
        <div className="text-xs font-semibold text-ems-muted">Personal Information</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <InlineEditableField
            label="Full Name"
            value={fullName}
            onSave={onUpdateField ? (v) => onUpdateField('full_name', v) : undefined}
          />
          <div className="normal-case">
            <InlineEditableField
              label="Email ID"
              type="email"
              value={email}
              onSave={onUpdateField ? (v) => onUpdateField('email', v) : undefined}
            />
          </div>
          <div><span className="text-ems-muted">Designation:</span> —</div>
          <div><span className="text-ems-muted">Department:</span> {role}</div>
        </div>
      </div>

      <div className="space-y-3 pb-5 border-b border-ems-border">
        <div className="text-xs font-semibold text-ems-muted">Account Information</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <InlineEditableField
            label="Account Status"
            value={isActive ? 'Active' : 'Inactive'}
            options={[
              { value: 'Active', label: 'Active' },
              { value: 'Inactive', label: 'Inactive' },
            ]}
            onSave={onUpdateField ? (v) => onUpdateField('is_active', v) : undefined}
          />
          <div><span className="text-ems-muted">Created:</span> {new Date(createdAt).toLocaleString()}</div>
          <div><span className="text-ems-muted">Last Login:</span> —</div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="text-xs font-semibold text-ems-muted">Role Assignment</div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><span className="text-ems-muted">Assigned Role:</span> {role}</div>
          <button
            type="button"
            onClick={onViewPermissions}
            className="px-3 py-1.5 text-xs font-medium border border-ems-border rounded-md hover:bg-ems-bg"
          >
            View Permissions
          </button>
        </div>
      </div>
    </div>
  );
}
