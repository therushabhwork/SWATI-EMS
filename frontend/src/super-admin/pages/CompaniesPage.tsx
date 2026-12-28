import { useCallback, useEffect, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Pagination } from '../../shared/components/tables/Pagination';
import { useBulkSelection } from '../../shared/hooks/useBulkSelection';
import { apiClient } from '../../shared/services/apiClient';
import { AddCompanyModal } from '../companies/components/AddCompanyModal';
import { AppliedCompanyFilterChips } from '../companies/components/AppliedCompanyFilterChips';
import {
  CompanyAdvancedFiltersPopup,
  CompanyFilterOptions,
  CompanyFilterState,
  emptyCompanyFilters,
} from '../companies/components/CompanyAdvancedFiltersPopup';
import { CompanyCard, CompanyItem } from '../companies/components/CompanyCard';

const PAGE_SIZE = 8;

export function CompaniesPage() {
  const [companies, setCompanies] = useState<CompanyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState<CompanyFilterState>(emptyCompanyFilters);
  const [filterOptions, setFilterOptions] = useState<CompanyFilterOptions | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [page, setPage] = useState(1);

  const { selectedIds, selectedCount, isSelected, toggle, clear } = useBulkSelection();

  useEffect(() => {
    if (showAdvanced && !filterOptions) {
      apiClient
        .get<CompanyFilterOptions>('/super-admin/companies/filter-options')
        .then((res) => setFilterOptions(res.data))
        .catch(() => {});
    }
  }, [showAdvanced, filterOptions]);

  const loadCompanies = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (appliedFilters.statuses.length) params.set('statuses', appliedFilters.statuses.join(','));
      if (appliedFilters.codes.length) params.set('codes', appliedFilters.codes.join(','));
      if (appliedFilters.names.length) params.set('names', appliedFilters.names.join(','));
      if (appliedFilters.startDate) params.set('start_date', appliedFilters.startDate);
      if (appliedFilters.endDate) params.set('end_date', appliedFilters.endDate);

      const qs = params.toString();
      const res = await apiClient.get<CompanyItem[]>(
        `/super-admin/companies${qs ? `?${qs}` : ''}`
      );
      setCompanies(res.data);
    } catch {
      setMessage('Failed to load companies.');
    } finally {
      setLoading(false);
    }
  }, [search, appliedFilters]);

  useEffect(() => {
    loadCompanies();
  }, [loadCompanies]);

  const handleBulkDelete = async () => {
    if (selectedCount === 0) return;
    if (!window.confirm(`Delete ${selectedCount} selected company(s)?`)) return;
    try {
      await apiClient.post('/super-admin/companies/bulk-delete', {
        ids: Array.from(selectedIds),
      });
      clear();
      loadCompanies();
    } catch (err: any) {
      setMessage(err.response?.data?.detail || 'Failed to delete selected companies');
    }
  };

  const handleToggleStatus = async (company: CompanyItem) => {
    const actionLabel = company.is_active ? 'deactivate' : 'activate';
    if (!window.confirm(`Are you sure you want to ${actionLabel} ${company.name}?`)) return;
    try {
      await apiClient.patch(`/super-admin/companies/${company.id}/status`, {
        is_active: !company.is_active,
      });
      loadCompanies();
    } catch {
      setMessage('Failed to update company status.');
    }
  };

  const handleOpenSite = (company: CompanyItem) => {
    if (!company.site_url) {
      setMessage('Company site URL is not configured.');
      return;
    }
    try {
      const parsed = new URL(company.site_url);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        window.open(parsed.toString(), '_blank', 'noopener,noreferrer');
      } else {
        setMessage('Invalid company site URL.');
      }
    } catch {
      setMessage('Invalid company site URL.');
    }
  };

  const totalPages = Math.max(1, Math.ceil(companies.length / PAGE_SIZE));
  const paginated = companies.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Companies"
        description="Manage and access your registered companies"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {selectedCount > 0 && (
              <button
                type="button"
                onClick={handleBulkDelete}
                className="px-3 py-2 text-xs font-medium border border-ems-danger/40 text-[var(--status-disconnected)] rounded-md hover:bg-red-50 transition-colors"
              >
                Delete Selected ({selectedCount})
              </button>
            )}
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
                  placeholder="Search companies..."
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
                title="Search companies"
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
              onClick={() => setShowAdvanced(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-ems-border rounded-md hover:bg-ems-bg transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="px-3.5 py-2 bg-ems-primary hover:bg-ems-primary-hover text-white text-xs font-medium rounded-md transition-colors"
            >
              + Add Company
            </button>
          </div>
        }
      />

      <AppliedCompanyFilterChips
        applied={appliedFilters}
        onRemove={(key, val) => {
          setAppliedFilters((prev) => ({
            ...prev,
            [key]: prev[key].filter((v) => v !== val),
          }));
          setPage(1);
        }}
        onClearDate={() => {
          setAppliedFilters((prev) => ({ ...prev, startDate: '', endDate: '' }));
          setPage(1);
        }}
        onClearAll={() => {
          setAppliedFilters(emptyCompanyFilters());
          setPage(1);
        }}
      />

      {message && (
        <div className="p-3 text-xs bg-ems-primary-light border border-ems-primary/30 text-ems-primary rounded-md flex items-center justify-between">
          <span>{message}</span>
          <button type="button" onClick={() => setMessage('')} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-44 rounded-[9px] border border-ems-border animate-pulse bg-ems-bg/40"
            />
          ))}
        </div>
      ) : paginated.length === 0 ? (
        <div className="py-12 text-center text-sm text-ems-muted border border-dashed border-ems-border rounded-lg">
          No companies found matching your criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {paginated.map((c) => (
            <CompanyCard
              key={c.id}
              company={c}
              isSelected={isSelected(c.id)}
              onToggleSelect={toggle}
              onToggleStatus={handleToggleStatus}
              onOpenSite={handleOpenSite}
            />
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      <CompanyAdvancedFiltersPopup
        open={showAdvanced}
        applied={appliedFilters}
        options={filterOptions}
        onClose={() => setShowAdvanced(false)}
        onApply={(next) => {
          setAppliedFilters(next);
          setPage(1);
        }}
      />

      <AddCompanyModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        onCreated={loadCompanies}
      />
    </div>
  );
}
