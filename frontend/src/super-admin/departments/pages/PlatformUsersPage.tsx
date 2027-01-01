import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../../shared/components/layout/PageHeader';
import { apiClient } from '../../../shared/services/apiClient';
import { DepartmentSummary } from '../../companies/components/details/DepartmentSummaryCard';

function formatRoleName(name: string): string {
  const upper = name.toUpperCase();
  if (upper === 'SUPER_ADMIN' || upper === 'SUPER ADMIN') return 'Super Admin';
  if (upper === 'TENANT_ADMIN' || upper === 'TENANT ADMIN') return 'Admin';
  if (upper === 'TENANT_USER' || upper === 'TENANT USER') return 'User';
  return name;
}

export function PlatformUsersPage() {
  const [departments, setDepartments] = useState<DepartmentSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get<{ total_departments: number; departments: DepartmentSummary[] }>(
        '/super-admin/platform-departments'
      )
      .then((res) => {
        setDepartments(res.data.departments);
        setTotal(res.data.total_departments);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Platform Users"
        description={`Role-wise platform users summary (${total} ${total === 1 ? 'Role' : 'Roles'}).`}
      />

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-36 rounded-[9px] border border-ems-border animate-pulse bg-ems-bg/40" />
          ))}
        </div>
      ) : departments.length === 0 ? (
        <div className="py-10 text-center text-sm text-ems-muted border border-dashed border-ems-border rounded-lg">
          No platform users found.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {departments.map((dept) => (
            <div
              key={dept.id}
              className="p-4 rounded-[9px] border border-ems-border bg-ems-surface flex flex-col justify-between gap-3"
            >
              <h3 className="text-xs font-semibold text-ems-text truncate pb-2.5 border-b border-ems-border">
                {formatRoleName(dept.name)}
              </h3>
              <div className="flex items-end justify-between gap-2 py-1">
                <div>
                  <div className="text-xs text-ems-muted">Total Users</div>
                  <div className="text-xl font-semibold text-ems-text mt-0.5">{dept.total_users}</div>
                </div>
                <div className="text-right text-xs space-y-0.5">
                  <div className="text-[var(--status-connected)] font-medium">
                    Active: {dept.active_users}
                  </div>
                  <div className="text-[var(--status-disconnected)] font-medium">
                    Inactive: {dept.inactive_users}
                  </div>
                </div>
              </div>
              <div className="pt-2.5 border-t border-ems-border flex justify-end">
                <Link
                  to={`/sa/users/${dept.id}`}
                  onClick={() => {
                    sessionStorage.removeItem('ems_details_company_id');
                    sessionStorage.setItem('ems_details_dept_id', dept.id);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-ems-primary hover:underline"
                >
                  <span>View</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
