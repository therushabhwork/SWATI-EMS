import { DepartmentSummary, DepartmentSummaryCard } from './DepartmentSummaryCard';

interface DepartmentsSectionProps {
  companyId: string;
  totalDepartments: number;
  departments: DepartmentSummary[];
}

export function DepartmentsSection({
  companyId,
  totalDepartments,
  departments,
}: DepartmentsSectionProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-ems-text">Departments</h2>
        <span className="text-xs font-medium text-ems-muted">
          {totalDepartments} {totalDepartments === 1 ? 'Department' : 'Departments'}
        </span>
      </div>

      {departments.length === 0 ? (
        <div className="py-10 text-center text-sm text-ems-muted border border-dashed border-ems-border rounded-lg">
          No departments have been created for this company yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {departments.map((dept) => (
            <DepartmentSummaryCard
              key={dept.id}
              companyId={companyId}
              department={dept}
            />
          ))}
        </div>
      )}
    </div>
  );
}
