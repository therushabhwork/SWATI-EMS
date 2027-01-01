import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Search, SlidersHorizontal, X } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../../shared/components/layout/PageHeader';
import { Pagination } from '../../../shared/components/tables/Pagination';
import { apiClient } from '../../../shared/services/apiClient';
import { DepartmentUserCard, DepartmentUserItem } from '../components/DepartmentUserCard';
import { ResetPasswordDialog } from '../components/ResetPasswordDialog';
import { UserFormModal } from '../components/UserFormModal';

export function DepartmentUsersPage() {
  const { id: paramCompanyId, deptId: paramDeptId } = useParams<{ id: string; deptId: string }>();
  const companyId = paramCompanyId || sessionStorage.getItem('ems_details_company_id') || '';
  const deptId = paramDeptId || sessionStorage.getItem('ems_details_dept_id') || '';
  const navigate = useNavigate();

  const [users, setUsers] = useState<DepartmentUserItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sessionPasswords, setSessionPasswords] = useState<Record<string, string>>({});

  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<DepartmentUserItem | null>(null);
  const [resetTarget, setResetTarget] = useState<DepartmentUserItem | null>(null);

  const loadUsers = useCallback(async () => {
    if (!deptId) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), page_size: '10' });
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status_filter', statusFilter);
      const endpoint = companyId
        ? `/super-admin/companies/${companyId}/departments/${deptId}/users`
        : `/super-admin/departments/${deptId}/users`;
      const res = await apiClient.get(`${endpoint}?${params.toString()}`);
      setUsers(res.data.items);
      setTotal(res.data.total);
      setTotalPages(res.data.total_pages);
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [companyId, deptId, page, search, statusFilter]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleSaveUser = async (payload: {
    full_name: string;
    email: string;
    password?: string;
    is_active: boolean;
  }) => {
    if (editingUser) {
      await apiClient.patch(`/super-admin/users/${editingUser.id}`, payload);
    } else {
      const res = await apiClient.post(
        `/super-admin/companies/${companyId}/departments/${deptId}/users`,
        payload
      );
      if (res.data?.id && payload.password) {
        setSessionPasswords((p) => ({ ...p, [res.data.id]: payload.password! }));
      }
    }
    await loadUsers();
  };

  const handleDeleteUser = async (u: DepartmentUserItem) => {
    if (!window.confirm(`Are you sure you want to delete ${u.full_name}?`)) return;
    await apiClient.delete(`/super-admin/users/${u.id}`);
    await loadUsers();
  };

  const handleResetPassword = async (newPassword: string) => {
    if (!resetTarget) return;
    await apiClient.post(`/super-admin/users/${resetTarget.id}/reset-password`, { newPassword });
    setSessionPasswords((p) => ({ ...p, [resetTarget.id]: newPassword }));
  };

  return (
    <div className="space-y-4">
      <Link
        to="/super-admin/companies/details"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ems-muted hover:text-ems-text"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Company Details</span>
      </Link>

      <PageHeader
        title="Department Users"
        description={`Manage department users, roles and account access (${total} users).`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {showSearch ? (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-ems-primary bg-ems-surface w-48 sm:w-56">
                <Search className="w-3.5 h-3.5 text-ems-muted shrink-0" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search users..."
                  autoFocus
                  className="w-full text-xs bg-transparent text-ems-text focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setShowSearch(false);
                    setPage(1);
                  }}
                  aria-label="Close search"
                  className="text-ems-muted hover:text-ems-text shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowSearch(true)}
                aria-label="Open search"
                title="Search users"
                className={`p-2 rounded-full border transition-colors ${
                  search
                    ? 'border-ems-primary text-ems-primary bg-ems-primary-light'
                    : 'border-ems-border text-ems-muted hover:text-ems-text hover:bg-ems-bg'
                }`}
              >
                <Search className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowFilters((p) => !p)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors ${
                showFilters || statusFilter
                  ? 'border-ems-primary text-ems-primary bg-ems-primary-light'
                  : 'border-ems-border text-ems-text hover:bg-ems-bg'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
            </button>
            <button
              type="button"
              onClick={() => navigate(`/sa/users/${deptId}/new`)}
              className="px-3.5 py-2 bg-ems-primary hover:bg-ems-primary-hover text-white text-xs font-medium rounded-md"
            >
              + Add User
            </button>
          </div>
        }
      />

      {showFilters && (
        <div className="flex flex-wrap items-center gap-3 py-3 border-b border-ems-border">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 text-xs bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary"
          >
            <option value="">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
          {statusFilter && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('');
                setPage(1);
              }}
              className="text-xs text-ems-muted hover:text-ems-text underline"
            >
              Reset
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-40 rounded-[9px] border border-ems-border animate-pulse bg-ems-bg/40" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="py-12 text-center text-sm text-ems-muted border border-dashed border-ems-border rounded-lg">
          No users found in this department.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {users.map((u) => (
            <DepartmentUserCard
              key={u.id}
              user={u}
              sessionPassword={sessionPasswords[u.id]}
              onSelectUser={(usr) => {
                sessionStorage.setItem('ems_details_dept_id', deptId);
                navigate(`/sa/user/${usr.id}`);
              }}
              onEdit={(usr) => navigate(`/sa/user/${usr.id}/edit`)}
              onDelete={handleDeleteUser}
              onResetPassword={setResetTarget}
            />
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      <UserFormModal
        open={showUserModal}
        editingUser={editingUser}
        onClose={() => setShowUserModal(false)}
        onSubmit={handleSaveUser}
      />

      <ResetPasswordDialog
        open={Boolean(resetTarget)}
        userName={resetTarget?.full_name ?? ''}
        onClose={() => setResetTarget(null)}
        onReset={handleResetPassword}
      />
    </div>
  );
}
