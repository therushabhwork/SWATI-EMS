import { useState } from 'react';
import { FormField } from '../../forms/FormField';
import { SearchableSelect } from '../../forms/SearchableSelect';

interface EmploymentInformationSectionProps {
  isEditing: boolean;
  onEdit: () => void;
  onCancel: () => void;
}

export function EmploymentInformationSection({
  isEditing,
  onEdit,
  onCancel,
}: EmploymentInformationSectionProps) {
  const [designation, setDesignation] = useState('');
  const [employmentType, setEmploymentType] = useState('FULL_TIME');
  const [joiningDate, setJoiningDate] = useState('');

  return (
    <section className="py-5 border-b border-ems-border space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
          Employment Information
        </h2>
        {!isEditing && (
          <button
            type="button"
            onClick={onEdit}
            className="px-3 py-1 text-xs font-medium border border-ems-border rounded-md hover:bg-ems-bg"
          >
            Edit
          </button>
        )}
      </div>

      {!isEditing ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-xs text-ems-muted">Designation</div>
            <div className="font-medium text-ems-text mt-0.5">{designation || '—'}</div>
          </div>
          <div>
            <div className="text-xs text-ems-muted">Employment Type</div>
            <div className="font-medium text-ems-text mt-0.5">
              {employmentType.replace('_', ' ')}
            </div>
          </div>
          <div>
            <div className="text-xs text-ems-muted">Joining Date</div>
            <div className="font-medium text-ems-text mt-0.5">{joiningDate || '—'}</div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Designation">
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="e.g. Energy Manager"
                className="w-full px-3 py-2 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary"
              />
            </FormField>
            <FormField label="Employment Type">
              <SearchableSelect
                value={employmentType}
                options={[
                  { value: 'FULL_TIME', label: 'Full Time' },
                  { value: 'PART_TIME', label: 'Part Time' },
                  { value: 'CONTRACT', label: 'Contract' },
                  { value: 'TEMPORARY', label: 'Temporary' },
                  { value: 'INTERN', label: 'Intern' },
                ]}
                onChange={setEmploymentType}
                ariaLabel="Employment Type"
              />
            </FormField>
            <FormField label="Joining Date">
              <input
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary"
              />
            </FormField>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-3 py-1.5 text-xs font-medium border border-ems-border rounded-md hover:bg-ems-bg"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-1.5 text-xs font-medium bg-ems-primary hover:bg-ems-primary-hover text-white rounded-md"
            >
              Save Changes
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
