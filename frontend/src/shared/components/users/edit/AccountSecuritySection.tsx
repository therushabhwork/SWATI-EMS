interface AccountSecuritySectionProps {
  onManagePassword: () => void;
}

export function AccountSecuritySection({ onManagePassword }: AccountSecuritySectionProps) {
  return (
    <section className="py-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
          Account Security
        </h2>
        <button
          type="button"
          onClick={onManagePassword}
          className="px-3 py-1 text-xs font-medium border border-ems-border rounded-md hover:bg-ems-bg"
        >
          Manage
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
        <div>
          <div className="text-xs text-ems-muted">Password</div>
          <div className="font-medium text-ems-text mt-0.5">Password cannot be viewed.</div>
        </div>
        <div>
          <div className="text-xs text-ems-muted">Last Password Change</div>
          <div className="font-medium text-ems-text mt-0.5">—</div>
        </div>
        <div>
          <div className="text-xs text-ems-muted">Last Login</div>
          <div className="font-medium text-ems-text mt-0.5">—</div>
        </div>
      </div>
    </section>
  );
}
