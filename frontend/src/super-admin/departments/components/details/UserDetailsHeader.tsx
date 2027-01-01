interface UserDetailsHeaderProps {
  fullName: string;
  email: string;
  isActive: boolean;
  onEdit: () => void;
  onDelete: () => void;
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

export function UserDetailsHeader({
  fullName,
  email,
  isActive,
  onEdit,
  onDelete,
}: UserDetailsHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-ems-border">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-ems-primary-light text-ems-primary text-sm font-semibold flex items-center justify-center shrink-0">
          {getInitials(fullName)}
        </div>
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-lg font-semibold text-ems-text">{fullName}</h1>
            <span
              className={`text-xs font-medium ${
                isActive
                  ? 'text-[var(--status-connected)]'
                  : 'text-[var(--status-disconnected)]'
              }`}
            >
              {isActive ? 'Active' : 'Inactive'}
            </span>
          </div>
          <div className="text-xs text-ems-muted normal-case">{email}</div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onEdit}
          className="px-3 py-1.5 text-xs font-medium border border-ems-border rounded-md hover:bg-ems-bg"
        >
          Edit User
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="px-3 py-1.5 text-xs font-medium border border-ems-danger/40 text-[var(--status-disconnected)] rounded-md hover:bg-red-50"
        >
          Delete User
        </button>
      </div>
    </div>
  );
}
