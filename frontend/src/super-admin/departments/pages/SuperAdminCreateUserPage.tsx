import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../../shared/components/layout/PageHeader';
import {
  AccountSecurityState,
  AccountSecurityStep,
} from '../../../shared/components/users/wizard/AccountSecurityStep';
import {
  DepartmentRoleState,
  DepartmentRoleStep,
} from '../../../shared/components/users/wizard/DepartmentRoleStep';
import {
  PersonalDetailsState,
  PersonalDetailsStep,
} from '../../../shared/components/users/wizard/PersonalDetailsStep';
import { UserWizardStepper } from '../../../shared/components/users/wizard/UserWizardStepper';
import { apiClient } from '../../../shared/services/apiClient';

export function SuperAdminCreateUserPage() {
  const { deptId: paramDeptId } = useParams<{ deptId: string }>();
  const companyId = sessionStorage.getItem('ems_details_company_id') || '';
  const deptId = paramDeptId || sessionStorage.getItem('ems_details_dept_id') || '';
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [completed, setCompleted] = useState<number[]>([]);
  const [companyName, setCompanyName] = useState('Selected Company');
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [personal, setPersonal] = useState<PersonalDetailsState>({
    full_name: '',
    email: '',
    phone_number: '',
    employee_code: '',
    designation: '',
    employment_type: 'FULL_TIME',
    joining_date: '',
  });

  const [deptRole, setDeptRole] = useState<DepartmentRoleState>({
    department_id: deptId,
    reporting_manager_id: '',
    role_id: deptId,
  });

  const [security, setSecurity] = useState<AccountSecurityState>({
    password: '',
    confirm_password: '',
    is_active: true,
  });

  useEffect(() => {
    if (companyId) {
      apiClient
        .get(`/super-admin/companies/${companyId}/details`)
        .then((res) => {
          setCompanyName(res.data.company.name);
          setDepartments(res.data.department_summary.departments);
        })
        .catch(() => {});
    }
  }, [companyId]);

  const validate = (s: number): boolean => {
    const next: Record<string, string> = {};
    if (s === 0) {
      if (!personal.full_name.trim()) next.full_name = 'Full name is required.';
      if (!personal.email.trim()) next.email = 'Email address is required.';
    } else if (s === 2) {
      if (security.password.length < 6) next.password = 'Password must be at least 6 characters.';
      if (security.password !== security.confirm_password) {
        next.confirm_password = 'Passwords do not match.';
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleContinue = () => {
    if (!validate(step)) return;
    setCompleted((p) => (p.includes(step) ? p : [...p, step]));
    setStep((p) => Math.min(2, p + 1));
  };

  const handleSubmit = async () => {
    if (!validate(0) || !validate(2) || submitting) return;
    setSubmitting(true);
    setApiError('');
    try {
      await apiClient.post(
        `/super-admin/companies/${companyId}/departments/${deptRole.department_id || deptId}/users`,
        {
          ...personal,
          ...deptRole,
          ...security,
        }
      );
      navigate(`/sa/users/${deptId}`);
    } catch (err: any) {
      setApiError(err.response?.data?.detail || 'Failed to create user.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeDept = departments.find((d) => d.id === deptRole.department_id);

  return (
    <div className="space-y-4">
      <Link
        to={`/sa/users/${deptId}`}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ems-muted hover:text-ems-text"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Department Users</span>
      </Link>

      <PageHeader
        title="Create New User"
        description="Register an employee and configure their EMS account."
      />

      <UserWizardStepper currentStep={step} completedSteps={completed} onStepClick={setStep} />

      {apiError && (
        <div className="p-3 text-xs bg-red-50 border border-ems-danger/30 text-[var(--status-disconnected)] rounded-md">
          {apiError}
        </div>
      )}

      <div className="py-4">
        {step === 0 && (
          <PersonalDetailsStep
            state={personal}
            errors={errors}
            onChange={(f, v) => setPersonal((p) => ({ ...p, [f]: v }))}
          />
        )}
        {step === 1 && (
          <DepartmentRoleStep
            companyName={companyName}
            departments={departments}
            state={deptRole}
            onChange={(f, v) => setDeptRole((p) => ({ ...p, [f]: v }))}
          />
        )}
        {step === 2 && (
          <AccountSecurityStep
            email={personal.email}
            fullName={personal.full_name}
            companyName={companyName}
            departmentName={activeDept?.name || 'Department'}
            roleName={activeDept?.name.toUpperCase().includes('ADMIN') ? 'Admin' : 'User'}
            state={security}
            errors={errors}
            onChange={(f, v) => setSecurity((p) => ({ ...p, [f]: v }))}
          />
        )}
      </div>

      <div className="pt-4 border-t border-ems-border flex items-center justify-between">
        <div>
          {step === 0 ? (
            <button
              type="button"
              onClick={() => navigate(`/sa/users/${deptId}`)}
              className="px-4 py-2 text-xs font-medium border border-ems-border rounded-md hover:bg-ems-bg"
            >
              Cancel
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStep((p) => Math.max(0, p - 1))}
              className="px-4 py-2 text-xs font-medium border border-ems-border rounded-md hover:bg-ems-bg"
            >
              ← Back
            </button>
          )}
        </div>
        <div>
          {step < 2 ? (
            <button
              type="button"
              onClick={handleContinue}
              className="px-5 py-2 text-xs font-medium bg-ems-primary hover:bg-ems-primary-hover text-white rounded-md"
            >
              Continue →
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="px-5 py-2 text-xs font-medium bg-ems-primary hover:bg-ems-primary-hover text-white rounded-md disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Create User'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
