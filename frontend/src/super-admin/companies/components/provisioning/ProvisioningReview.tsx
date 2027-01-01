import { AccountFormState } from './AdminAccountStep';
import { CompanyInfoState } from './CompanyInformationStep';

interface ProvisioningReviewProps {
  company: CompanyInfoState;
  admin: AccountFormState;
  defaultUser: AccountFormState;
  onEditStep: (step: number) => void;
}

export function ProvisioningReview({
  company,
  admin,
  defaultUser,
  onEditStep,
}: ProvisioningReviewProps) {
  return (
    <div className="space-y-5">
      <div>
        <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
          Review Company Provisioning
        </div>
        <p className="text-xs text-ems-muted mt-0.5">
          Confirm company information and initial accounts.
        </p>
      </div>

      <div className="space-y-2 pb-4 border-b border-ems-border text-xs">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-ems-muted">Company Information</span>
          <button type="button" onClick={() => onEditStep(0)} className="text-ems-primary hover:underline">
            Edit
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div><span className="text-ems-muted">Company Name:</span> {company.name || '—'}</div>
          <div><span className="text-ems-muted">Company Code:</span> {company.code || '—'}</div>
          <div><span className="text-ems-muted">Website:</span> {company.website || '—'}</div>
          <div><span className="text-ems-muted">Email:</span> {company.email || '—'}</div>
          <div><span className="text-ems-muted">Contact Number:</span> {company.contactPhone || '—'}</div>
          <div><span className="text-ems-muted">Status:</span> {company.isActive ? 'Active' : 'Inactive'}</div>
        </div>
      </div>

      <div className="space-y-2 pb-4 border-b border-ems-border text-xs">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-ems-muted">Company Admin Account</span>
          <button type="button" onClick={() => onEditStep(1)} className="text-ems-primary hover:underline">
            Edit
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div><span className="text-ems-muted">Admin Name:</span> {admin.fullName || '—'}</div>
          <div><span className="text-ems-muted">Admin Email:</span> {admin.email || '—'}</div>
          <div><span className="text-ems-muted">Role:</span> Company Admin</div>
          <div><span className="text-ems-muted">Password:</span> Configured</div>
        </div>
      </div>

      <div className="space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-ems-muted">Default User Account</span>
          <button type="button" onClick={() => onEditStep(2)} className="text-ems-primary hover:underline">
            Edit
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div><span className="text-ems-muted">User Name:</span> {defaultUser.fullName || '—'}</div>
          <div><span className="text-ems-muted">User Email:</span> {defaultUser.email || '—'}</div>
          <div><span className="text-ems-muted">Role:</span> Company User</div>
          <div><span className="text-ems-muted">Password:</span> Configured</div>
        </div>
      </div>
    </div>
  );
}
