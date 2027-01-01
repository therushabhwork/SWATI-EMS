import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiClient } from '../../../shared/services/apiClient';
import { ResetPasswordDialog } from '../components/ResetPasswordDialog';
import { UserFormModal } from '../components/UserFormModal';
import { UserAccountSecurityTab } from '../components/details/UserAccountSecurityTab';
import { UserDetailsHeader } from '../components/details/UserDetailsHeader';
import { UserOverviewTab } from '../components/details/UserOverviewTab';
import { UserRolesPermissionsTab } from '../components/details/UserRolesPermissionsTab';

type UserTab = 'overview' | 'roles' | 'security';

interface UserDetailsData {
  id: string;
  full_name: string;
  email: string;
  is_active: boolean;
  role: string;
  created_at: string;
}

export function UserDetailsPage() {
  const { id: paramCompanyId, deptId: paramDeptId, userId } = useParams<{
    id: string;
    deptId: string;
    userId: string;
  }>();
  const companyId = paramCompanyId || sessionStorage.getItem('ems_details_company_id') || '';
  const deptId = paramDeptId || sessionStorage.getItem('ems_details_dept_id') || '';
  const navigate = useNavigate();

  const [user, setUser] = useState<UserDetailsData | null>(null);
  const [tab, setTab] = useState<UserTab>('overview');
  const [loading, setLoading] = useState(true);
  const [showReset, setShowReset] = useState(false);
  const [showEdit, setShowEdit] = useState(false);

  const loadUser = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const res = await apiClient.get<UserDetailsData>(`/super-admin/users/${userId}`);
      setUser(res.data);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const handleToggleActive = async () => {
    if (!user) return;
    const action = user.is_active ? 'deactivate' : 'activate';
    if (!window.confirm(`Are you sure you want to ${action} ${user.full_name}?`)) return;
    await apiClient.patch(`/super-admin/users/${user.id}`, { is_active: !user.is_active });
    await loadUser();
  };

  const handleDelete = async () => {
    if (!user) return;
    if (!window.confirm(`Delete ${user.full_name}?`)) return;
    await apiClient.delete(`/super-admin/users/${user.id}`);
    navigate(
      companyId && deptId
        ? `/super-admin/companies/${companyId}/departments/${deptId}`
        : '/sa/companies'
    );
  };

  if (loading) {
    return <div className="py-8 text-sm text-ems-muted">Loading user details...</div>;
  }

  if (!user) {
    return <div className="py-8 text-sm text-ems-muted">User not found.</div>;
  }

  const backTo = deptId ? `/sa/users/${deptId}` : '/sa/companies';

  return (
    <div className="space-y-5">
      <Link
        to={backTo}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ems-muted hover:text-ems-text"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Department Users</span>
      </Link>

      <UserDetailsHeader
        fullName={user.full_name}
        email={user.email}
        isActive={user.is_active}
        onEdit={() => setShowEdit(true)}
        onDelete={handleDelete}
      />

      <div className="flex items-center gap-1 overflow-x-auto border-b border-ems-border">
        {(
          [
            { key: 'overview', label: 'Overview' },
            { key: 'roles', label: 'Roles & Permissions' },
            { key: 'security', label: 'Account Security' },
          ] as { key: UserTab; label: string }[]
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-3.5 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
              tab === t.key
                ? 'border-ems-primary text-ems-primary'
                : 'border-transparent text-ems-muted hover:text-ems-text'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <UserOverviewTab
          fullName={user.full_name}
          email={user.email}
          role={user.role}
          isActive={user.is_active}
          createdAt={user.created_at}
          onViewPermissions={() => setTab('roles')}
          onUpdateField={async (field, value) => {
            const payload = field === 'is_active' ? { is_active: value === 'Active' } : { [field]: value };
            await apiClient.patch(`/super-admin/users/${user.id}`, payload);
            await loadUser();
          }}
        />
      )}

      {tab === 'roles' && <UserRolesPermissionsTab role={user.role} />}

      {tab === 'security' && (
        <UserAccountSecurityTab
          email={user.email}
          isActive={user.is_active}
          onResetPassword={() => setShowReset(true)}
          onToggleActive={handleToggleActive}
        />
      )}

      <UserFormModal
        open={showEdit}
        editingUser={user}
        onClose={() => setShowEdit(false)}
        onSubmit={async (payload) => {
          await apiClient.patch(`/super-admin/users/${user.id}`, payload);
          await loadUser();
        }}
      />

      <ResetPasswordDialog
        open={showReset}
        userName={user.full_name}
        onClose={() => setShowReset(false)}
        onReset={async (newPassword) => {
          await apiClient.post(`/super-admin/users/${user.id}/reset-password`, { newPassword });
        }}
      />
    </div>
  );
}
