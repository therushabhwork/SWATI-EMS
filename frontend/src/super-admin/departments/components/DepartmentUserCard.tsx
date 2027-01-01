import { useState } from 'react';
import { Eye, EyeOff, Pencil, Trash2 } from 'lucide-react';

export interface DepartmentUserItem {
  id: string;
  full_name: string;
  email: string;
  is_active: boolean;
  role: string;
  created_at: string;
}

interface DepartmentUserCardProps {
  user: DepartmentUserItem;
  sessionPassword?: string;
  onSelectUser: (user: DepartmentUserItem) => void;
  onEdit: (user: DepartmentUserItem) => void;
  onDelete: (user: DepartmentUserItem) => void;
  onResetPassword: (user: DepartmentUserItem) => void;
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

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function DepartmentUserCard({
  user,
  sessionPassword,
  onSelectUser,
  onEdit,
  onDelete,
  onResetPassword,
}: DepartmentUserCardProps) {
  const [showPw, setShowPw] = useState(false);

  return (
    <div className="p-4 rounded-[9px] border border-ems-border bg-ems-surface flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-ems-border">
        <button
          type="button"
          onClick={() => onSelectUser(user)}
          className="flex items-center gap-2.5 text-left min-w-0 group"
        >
          <div className="w-8 h-8 rounded-full bg-ems-primary-light text-ems-primary text-xs font-semibold flex items-center justify-center shrink-0">
            {getInitials(user.full_name)}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-ems-text group-hover:text-ems-primary truncate">
              {user.full_name}
            </div>
            <div className="text-xs text-ems-muted truncate normal-case">{user.email}</div>
          </div>
        </button>

        <span
          className={`text-xs font-medium shrink-0 ${
            user.is_active
              ? 'text-[var(--status-connected)]'
              : 'text-[var(--status-disconnected)]'
          }`}
        >
          {user.is_active ? 'Active' : 'Inactive'}
        </span>
      </div>

      <div className="space-y-1.5 text-xs">
        <div>
          <span className="text-ems-muted">Role: </span>
          <span className="font-medium text-ems-text">{user.role}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-ems-muted">Password: </span>
            <span className="font-mono text-ems-text">
              {showPw && sessionPassword ? sessionPassword : '••••••••••'}
            </span>
            {sessionPassword && (
              <button
                type="button"
                onClick={() => setShowPw((p) => !p)}
                aria-label="Toggle password"
                className="text-ems-muted hover:text-ems-text"
              >
                {showPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => onResetPassword(user)}
            className="text-ems-primary font-medium hover:underline shrink-0"
          >
            Reset Password
          </button>
        </div>
      </div>

      <div className="pt-2.5 border-t border-ems-border flex items-center justify-between text-[11px] text-ems-muted">
        <span>Created: {formatDate(user.created_at)}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onEdit(user)}
            aria-label={`Edit ${user.full_name}`}
            className="p-1 rounded hover:bg-ems-bg text-ems-muted hover:text-ems-text"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(user)}
            aria-label={`Delete ${user.full_name}`}
            className="p-1 rounded hover:bg-red-50 text-ems-muted hover:text-[var(--status-disconnected)]"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
