interface UserAccountSecurityTabProps {
  email: string;
  isActive: boolean;
  onResetPassword: () => void;
  onToggleActive: () => void;
}

export function UserAccountSecurityTab({
  email,
  isActive,
  onResetPassword,
  onToggleActive,
}: UserAccountSecurityTabProps) {
  return (
    <div className="space-y-5 text-sm">
      <div className="space-y-2 pb-5 border-b border-ems-border">
        <div className="text-xs font-semibold text-ems-muted">Login Information</div>
        <div className="normal-case"><span className="text-ems-muted">Email ID:</span> {email}</div>
        <div><span className="text-ems-muted">Account Status:</span> {isActive ? 'Active' : 'Inactive'}</div>
        <div><span className="text-ems-muted">Last Password Change:</span> —</div>
      </div>

      <div className="space-y-3 pb-5 border-b border-ems-border">
        <div className="text-xs font-semibold text-ems-muted">Password Management</div>
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-ems-muted">Current Password: ••••••••••••</span>
          <button
            type="button"
            onClick={onResetPassword}
            className="px-3 py-1.5 text-xs font-medium bg-ems-primary hover:bg-ems-primary-hover text-white rounded-md"
          >
            Reset Password
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-xs font-semibold text-ems-muted">Account Control</div>
        <button
          type="button"
          onClick={onToggleActive}
          className="px-3.5 py-1.5 text-xs font-medium border border-ems-border rounded-md hover:bg-ems-bg"
        >
          {isActive ? 'Deactivate Account' : 'Activate Account'}
        </button>
      </div>
    </div>
  );
}
