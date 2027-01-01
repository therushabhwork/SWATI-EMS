import { ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export interface CompanyDetailsInfo {
  id: string;
  name: string;
  code: string;
  is_active: boolean;
  created_at: string;
  site_url?: string | null;
}

interface CompanyInformationProps {
  company: CompanyDetailsInfo;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
}

export function CompanyInformation({ company }: CompanyInformationProps) {
  const navigate = useNavigate();

  return (
    <div className="p-5 rounded-[9px] border border-ems-border space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-ems-text">{company.name}</h2>
          <div className="text-xs text-ems-muted mt-0.5">{company.code}</div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`text-xs font-medium ${
              company.is_active
                ? 'text-[var(--status-connected)]'
                : 'text-[var(--status-disconnected)]'
            }`}
          >
            {company.is_active ? 'Active' : 'Inactive'}
          </span>
          <button
            type="button"
            onClick={() => {
              sessionStorage.setItem('ems_active_tenant_id', company.id);
              navigate('/tenant/admin/dashboard');
            }}
            title="Open Company Site"
            aria-label="Open Company Site"
            className="p-1 rounded-md text-ems-primary hover:bg-ems-primary-light transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="pt-2 text-xs">
        <span className="text-ems-muted">Created Date: </span>
        <span className="font-medium text-ems-text">{formatDate(company.created_at)}</span>
      </div>
    </div>
  );
}
