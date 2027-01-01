import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface DepartmentSummary {
  id: string;
  name: string;
  total_users: number;
  active_users: number;
  inactive_users: number;
}

interface DepartmentSummaryCardProps {
  companyId: string;
  department: DepartmentSummary;
}

function formatDepartmentName(name: string): string {
  const upper = name.toUpperCase();
  if (upper === 'TENANT_ADMIN' || upper === 'TENANT ADMIN') return 'Admin';
  if (upper === 'TENANT_USER' || upper === 'TENANT USER') return 'User';
  return name;
}

export function DepartmentSummaryCard({ companyId, department }: DepartmentSummaryCardProps) {
  return (
    <div className="p-4 rounded-[9px] border border-ems-border bg-ems-surface flex flex-col justify-between gap-3">
      <h3 className="text-xs font-semibold text-ems-text truncate pb-2.5 border-b border-ems-border">
        {formatDepartmentName(department.name)}
      </h3>

      <div className="flex items-end justify-between gap-2 py-1">
        <div>
          <div className="text-xs text-ems-muted">Total Users</div>
          <div className="text-xl font-semibold text-ems-text mt-0.5">
            {department.total_users}
          </div>
        </div>
        <div className="text-right text-xs space-y-0.5">
          <div className="text-[var(--status-connected)] font-medium">
            Active: {department.active_users}
          </div>
          <div className="text-[var(--status-disconnected)] font-medium">
            Inactive: {department.inactive_users}
          </div>
        </div>
      </div>

      <div className="pt-2.5 border-t border-ems-border flex justify-end">
        <Link
          to={`/sa/users/${department.id}`}
          onClick={() => {
            sessionStorage.setItem('ems_details_company_id', companyId);
            sessionStorage.setItem('ems_details_dept_id', department.id);
          }}
          className="inline-flex items-center gap-1 text-xs font-medium text-ems-primary hover:underline"
        >
          <span>View</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
