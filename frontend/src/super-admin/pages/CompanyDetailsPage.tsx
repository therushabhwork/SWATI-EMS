import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { apiClient } from '../../shared/services/apiClient';
import {
  CompanyDetailsInfo,
  CompanyInformation,
} from '../companies/components/details/CompanyInformation';
import { DepartmentSummary } from '../companies/components/details/DepartmentSummaryCard';
import { DepartmentsSection } from '../companies/components/details/DepartmentsSection';

interface CompanyDetailsResponse {
  company: CompanyDetailsInfo;
  department_summary: {
    total_departments: number;
    departments: DepartmentSummary[];
  };
}

export function CompanyDetailsPage() {
  const { id: paramId } = useParams<{ id: string }>();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const state = (location.state as { companyId?: string } | null) ?? null;
  const companyId =
    state?.companyId ||
    sessionStorage.getItem('ems_details_company_id') ||
    searchParams.get('id') ||
    paramId;

  const [data, setData] = useState<CompanyDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDetails = useCallback(async () => {
    if (!companyId) {
      setError('Company ID is missing.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get<CompanyDetailsResponse>(
        `/super-admin/companies/${companyId}/details`
      );
      setData(res.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load company details.');
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  return (
    <div className="space-y-4">
      <div>
        <Link
          to="/sa/companies"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ems-muted hover:text-ems-text transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Companies</span>
        </Link>
        <h1 className="text-xl font-semibold text-ems-text mt-1">Company Details</h1>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="h-32 rounded-[9px] border border-ems-border animate-pulse bg-ems-bg/40" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="h-36 rounded-[9px] border border-ems-border animate-pulse bg-ems-bg/40" />
            <div className="h-36 rounded-[9px] border border-ems-border animate-pulse bg-ems-bg/40" />
          </div>
        </div>
      ) : error || !data ? (
        <div className="p-6 text-center border border-ems-border rounded-lg space-y-3">
          <div className="text-sm font-medium text-ems-text">
            {error || 'Company not found.'}
          </div>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={loadDetails}
              className="px-3.5 py-1.5 text-xs font-medium bg-ems-primary text-white rounded-md"
            >
              Retry
            </button>
            <Link
              to="/super-admin/companies"
              className="px-3.5 py-1.5 text-xs font-medium border border-ems-border rounded-md hover:bg-ems-bg"
            >
              Back to Companies
            </Link>
          </div>
        </div>
      ) : (
        <>
          <CompanyInformation company={data.company} />
          <DepartmentsSection
            companyId={data.company.id}
            totalDepartments={data.department_summary.total_departments}
            departments={data.department_summary.departments}
          />
        </>
      )}
    </div>
  );
}
