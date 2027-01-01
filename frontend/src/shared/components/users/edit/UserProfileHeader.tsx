interface UserProfileHeaderProps {
  fullName: string;
  email: string;
  department: string;
  isActive: boolean;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function UserProfileHeader({
  fullName,
  email,
  department,
  isActive,
}: UserProfileHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-ems-border">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-full bg-ems-primary-light text-ems-primary text-sm font-semibold flex items-center justify-center shrink-0">
          {getInitials(fullName)}
        </div>
        <div className="min-w-0">
          <div className="text-base font-semibold text-ems-text truncate">{fullName}</div>
          <div className="text-xs text-ems-muted truncate normal-case">{email}</div>
          <div className="text-xs text-ems-muted mt-0.5">{department}</div>
        </div>
      </div>

      <span
        className={`text-xs font-medium shrink-0 ${
          isActive
            ? 'text-[var(--status-connected)]'
            : 'text-[var(--status-disconnected)]'
        }`}
      >
        {isActive ? 'Active' : 'Inactive'}
      </span>
    </div>
  );
}
