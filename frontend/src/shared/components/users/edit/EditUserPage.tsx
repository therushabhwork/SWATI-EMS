import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ResetPasswordDialog } from '../../../../super-admin/departments/components/ResetPasswordDialog';
import { apiClient } from '../../../services/apiClient';
import { PageHeader } from '../../layout/PageHeader';
import { AccountSecuritySection } from './AccountSecuritySection';
import { EmploymentInformationSection } from './EmploymentInformationSection';
import { PersonalInformationSection } from './PersonalInformationSection';
import { SystemAccessSection } from './SystemAccessSection';
import { UserProfileHeader } from './UserProfileHeader';

type EditSection = 'personal' | 'employment' | 'access' | null;

interface EditUserPageProps {
  scope: 'super_admin' | 'company_admin';
}

export function EditUserPage({ scope }: EditUserPageProps) {
  const { userId, userRef } = useParams<{ userId?: string; userRef?: string }>();
  const id = userId || userRef || '';
  const apiBase = scope === 'super_admin' ? '/super-admin' : '/tenant/admin';
  const backTo = scope === 'super_admin' ? `/sa/user/${id}` : `/ca/user/${id}`;

  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editingSection, setEditingSection] = useState<EditSection>(null);
  const [showReset, setShowReset] = useState(false);

  const loadUser = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await apiClient.get(`${apiBase}/users/${id}`);
      setUser(res.data);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [apiBase, id]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const handlePatch = async (payload: Record<string, unknown>) => {
    await apiClient.patch(`${apiBase}/users/${id}`, payload);
    setEditingSection(null);
    await loadUser();
  };

  if (loading) return <div className="py-8 text-sm text-ems-muted">Loading user profile...</div>;
  if (!user) return <div className="py-8 text-sm text-ems-muted">User not found.</div>;

  return (
    <div className="space-y-4">
      <Link
        to={backTo}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ems-muted hover:text-ems-text"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to User Details</span>
      </Link>

      <PageHeader
        title="Edit User"
        description="Manage employee profile, organizational information and system access."
      />

      <UserProfileHeader
        fullName={user.full_name}
        email={user.email}
        department={user.role}
        isActive={user.is_active}
      />

      <PersonalInformationSection
        fullName={user.full_name}
        email={user.email}
        isEditing={editingSection === 'personal'}
        onEdit={() => setEditingSection('personal')}
        onCancel={() => setEditingSection(null)}
        onSave={handlePatch}
      />

      <EmploymentInformationSection
        isEditing={editingSection === 'employment'}
        onEdit={() => setEditingSection('employment')}
        onCancel={() => setEditingSection(null)}
      />

      <SystemAccessSection
        role={user.role}
        isActive={user.is_active}
        isEditing={editingSection === 'access'}
        onEdit={() => setEditingSection('access')}
        onCancel={() => setEditingSection(null)}
        onSave={handlePatch}
      />

      <AccountSecuritySection onManagePassword={() => setShowReset(true)} />

      <ResetPasswordDialog
        open={showReset}
        userName={user.full_name}
        onClose={() => setShowReset(false)}
        onReset={async (newPassword) => {
          await apiClient.post(`${apiBase}/users/${id}/reset-password`, { newPassword });
        }}
      />
    </div>
  );
}
