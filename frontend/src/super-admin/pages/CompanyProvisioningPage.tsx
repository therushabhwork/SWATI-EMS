import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { apiClient } from '../../shared/services/apiClient';
import {
  AccountFormState,
  AdminAccountStep,
} from '../companies/components/provisioning/AdminAccountStep';
import {
  CompanyInfoState,
  CompanyInformationStep,
} from '../companies/components/provisioning/CompanyInformationStep';
import { DefaultUserStep } from '../companies/components/provisioning/DefaultUserStep';
import { ProvisioningReview } from '../companies/components/provisioning/ProvisioningReview';
import { ProvisioningStepper } from '../companies/components/provisioning/ProvisioningStepper';

const emptyAccount = (): AccountFormState => ({
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
  mustChangePassword: true,
});

export function CompanyProvisioningPage() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [company, setCompany] = useState<CompanyInfoState>({
    name: '',
    code: '',
    website: '',
    email: '',
    contactPhone: '',
    isActive: true,
  });

  const [admin, setAdmin] = useState<AccountFormState>(emptyAccount);
  const [defaultUser, setDefaultUser] = useState<AccountFormState>(emptyAccount);

  const validateStep = (step: number): boolean => {
    const next: Record<string, string> = {};
    if (step === 0) {
      if (!company.name.trim()) next.companyName = 'Company name is required.';
    } else if (step === 1) {
      if (!admin.fullName.trim()) next.adminFullName = 'Admin full name is required.';
      if (!admin.email.trim()) next.adminEmail = 'Admin email is required.';
      if (admin.password.length < 6) next.adminPassword = 'Password must be at least 6 characters.';
      if (admin.password !== admin.confirmPassword) {
        next.adminConfirmPassword = 'Passwords do not match.';
      }
    } else if (step === 2) {
      if (!defaultUser.fullName.trim()) next.userFullName = 'User full name is required.';
      if (!defaultUser.email.trim()) next.userEmail = 'User email is required.';
      if (defaultUser.email.trim().toLowerCase() === admin.email.trim().toLowerCase()) {
        next.userEmail = 'Default user email must differ from admin email.';
      }
      if (defaultUser.password.length < 6) {
        next.userPassword = 'Password must be at least 6 characters.';
      }
      if (defaultUser.password !== defaultUser.confirmPassword) {
        next.userConfirmPassword = 'Passwords do not match.';
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleNext = () => {
    if (!validateStep(currentStep)) return;
    setCompletedSteps((p) => (p.includes(currentStep) ? p : [...p, currentStep]));
    setCurrentStep((p) => Math.min(3, p + 1));
  };

  const handleSubmit = async () => {
    if (!validateStep(0) || !validateStep(1) || !validateStep(2) || submitting) return;
    setSubmitting(true);
    setApiError('');
    try {
      const resolvedCode =
        company.code.trim() ||
        `${company.name
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9]+/g, '_')
          .replace(/^_|_$/g, '')
          .slice(0, 12)}_${Date.now().toString().slice(-4)}`;
      const res = await apiClient.post('/super-admin/companies/provision', {
        company: { ...company, code: resolvedCode },
        admin,
        defaultUser,
      });
      const createdId = res.data?.data?.company?.id;
      if (createdId) {
        sessionStorage.setItem('ems_details_company_id', createdId);
        navigate('/super-admin/companies/details', { state: { companyId: createdId } });
      } else {
        navigate('/super-admin/companies');
      }
    } catch (err: any) {
      setApiError(err.response?.data?.detail || 'Failed to provision company.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <Link
        to="/super-admin/companies"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ems-muted hover:text-ems-text"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Companies</span>
      </Link>

      <PageHeader
        title="Create New Company"
        description="Register a company and configure its initial accounts."
      />

      <ProvisioningStepper
        currentStep={currentStep}
        completedSteps={completedSteps}
        onStepClick={setCurrentStep}
      />

      {apiError && (
        <div className="p-3 text-xs bg-red-50 border border-ems-danger/30 text-[var(--status-disconnected)] rounded-md">
          {apiError}
        </div>
      )}

      <div className="py-4">
        {currentStep === 0 && (
          <CompanyInformationStep
            state={company}
            errors={errors}
            onChange={(f, v) => setCompany((p) => ({ ...p, [f]: v }))}
          />
        )}
        {currentStep === 1 && (
          <AdminAccountStep
            state={admin}
            errors={errors}
            onChange={(f, v) => setAdmin((p) => ({ ...p, [f]: v }))}
          />
        )}
        {currentStep === 2 && (
          <DefaultUserStep
            state={defaultUser}
            errors={errors}
            onChange={(f, v) => setDefaultUser((p) => ({ ...p, [f]: v }))}
          />
        )}
        {currentStep === 3 && (
          <ProvisioningReview
            company={company}
            admin={admin}
            defaultUser={defaultUser}
            onEditStep={setCurrentStep}
          />
        )}
      </div>

      <div className="pt-4 border-t border-ems-border flex items-center justify-between">
        <div>
          {currentStep === 0 ? (
            <button
              type="button"
              onClick={() => navigate('/super-admin/companies')}
              className="px-4 py-2 text-xs font-medium border border-ems-border rounded-md hover:bg-ems-bg"
            >
              Cancel
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCurrentStep((p) => Math.max(0, p - 1))}
              className="px-4 py-2 text-xs font-medium border border-ems-border rounded-md hover:bg-ems-bg"
            >
              ← Previous
            </button>
          )}
        </div>

        <div>
          {currentStep < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              className="px-5 py-2 text-xs font-medium bg-ems-primary hover:bg-ems-primary-hover text-white rounded-md"
            >
              {currentStep === 2 ? 'Review & Create' : 'Next →'}
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="px-5 py-2 text-xs font-medium bg-ems-primary hover:bg-ems-primary-hover text-white rounded-md disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Create Company'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
