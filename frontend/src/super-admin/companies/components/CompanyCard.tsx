import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MoreVertical } from 'lucide-react';

export interface CompanyItem {
  id: string;
  code: string;
  name: string;
  is_active: boolean;
  created_at: string;
  site_url?: string | null;
}

interface CompanyCardProps {
  company: CompanyItem;
  isSelected: boolean;
  onToggleSelect: (id: string) => void;
  onToggleStatus: (company: CompanyItem) => void;
  onOpenSite: (company: CompanyItem) => void;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
}

export function CompanyCard({
  company,
  isSelected,
  onToggleSelect,
  onToggleStatus,
  onOpenSite,
}: CompanyCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div className="bg-ems-surface border border-ems-border rounded-[9px] p-4 flex flex-col justify-between gap-4">
      <div>
        {/* Top Row: Tickmark + Status + 3-dots */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-ems-border">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => onToggleSelect(company.id)}
            aria-label={`Select ${company.name}`}
            className="accent-ems-primary cursor-pointer"
          />

          <div className="flex items-center gap-1.5">
            <span
              className={`text-xs font-medium ${
                company.is_active
                  ? 'text-[var(--status-connected)]'
                  : 'text-[var(--status-disconnected)]'
              }`}
            >
              {company.is_active ? 'Active' : 'Inactive'}
            </span>

            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((p) => !p)}
                aria-label="Company actions"
                className="p-1 rounded-md text-ems-muted hover:text-ems-text hover:bg-ems-bg"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-1 w-44 bg-ems-surface border border-ems-border rounded-md shadow-md py-1 z-20 text-xs">
                  <Link
                    to="/super-admin/companies/details"
                    state={{ companyId: company.id }}
                    onClick={() => {
                      sessionStorage.setItem('ems_details_company_id', company.id);
                      setMenuOpen(false);
                    }}
                    className="block px-3 py-1.5 text-ems-text hover:bg-ems-bg"
                  >
                    View Company Details
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenSite(company);
                    }}
                    className="w-full text-left px-3 py-1.5 text-ems-text hover:bg-ems-bg"
                  >
                    Open Company Site
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onToggleStatus(company);
                    }}
                    className={`w-full text-left px-3 py-1.5 hover:bg-ems-bg ${
                      company.is_active
                        ? 'text-[var(--status-disconnected)]'
                        : 'text-[var(--status-connected)]'
                    }`}
                  >
                    {company.is_active ? 'Deactivate Company' : 'Activate Company'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Company Info */}
        <div className="mt-3 space-y-2">
          <div>
            <h3 className="text-sm font-semibold text-ems-text truncate">{company.name}</h3>
            <div className="text-xs text-ems-muted mt-0.5">{company.code}</div>
          </div>
          <div className="text-xs">
            <div className="text-ems-muted">Created Date</div>
            <div className="font-medium text-ems-text mt-0.5">{formatDate(company.created_at)}</div>
          </div>
        </div>
      </div>

      {/* Footer Button */}
      <button
        type="button"
        onClick={() => onOpenSite(company)}
        className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium border border-ems-border rounded-md hover:bg-ems-bg text-ems-text transition-colors"
      >
        <span>Open Company Site</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
