import { useMemo, useState } from 'react';
import { FormField } from '../../../../../shared/components/forms/FormField';
import { SearchableSelect } from '../../../../../shared/components/forms/SearchableSelect';

export interface RegisterMappingDraft {
  id: string;
  parameter_code: string;
  parameter_name: string;
  category: string;
  description: string;
  function_code: number;
  address_format: string;
  address: number;
  count: number;
  data_type: string;
  byte_order: string;
  word_order: string;
  scaling_multiplier: number;
  scaling_divisor: number;
  offset: number;
  decimal_precision: number;
  min_valid_value: string;
  max_valid_value: string;
  unit: string;
  is_enabled: boolean;
  polling_interval_override_sec: string;
}

const DEFAULT_REG_COUNTS: Record<string, number> = {
  BOOL: 1,
  INT16: 1,
  UINT16: 1,
  INT32: 2,
  UINT32: 2,
  FLOAT32: 2,
  INT64: 4,
  UINT64: 4,
  FLOAT64: 4,
};

const emptyDraft = (): RegisterMappingDraft => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  parameter_code: '',
  parameter_name: '',
  category: 'Voltage',
  description: '',
  function_code: 3,
  address_format: 'ZERO_BASED',
  address: 0,
  count: 2,
  data_type: 'FLOAT32',
  byte_order: 'BIG',
  word_order: 'BIG',
  scaling_multiplier: 1,
  scaling_divisor: 1,
  offset: 0,
  decimal_precision: 2,
  min_valid_value: '',
  max_valid_value: '',
  unit: 'V',
  is_enabled: true,
  polling_interval_override_sec: '',
});

interface RegisterMappingStepProps {
  deviceName: string;
  meterProfile: string;
  mappings: RegisterMappingDraft[];
  onChangeMappings: (mappings: RegisterMappingDraft[]) => void;
}

const inputCls =
  'w-full px-3 py-1.5 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary';

export function RegisterMappingStep({
  deviceName,
  meterProfile,
  mappings,
  onChangeMappings,
}: RegisterMappingStepProps) {
  const [draft, setDraft] = useState<RegisterMappingDraft>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const handleDataTypeChange = (dt: string) => {
    setDraft((prev) => ({
      ...prev,
      data_type: dt,
      count: DEFAULT_REG_COUNTS[dt] ?? prev.count,
    }));
  };

  const handleSaveMapping = () => {
    setFormError('');
    if (!draft.parameter_code.trim()) {
      setFormError('Parameter Code is required.');
      return;
    }
    if (!draft.parameter_name.trim()) {
      setFormError('Parameter Name is required.');
      return;
    }
    if (draft.scaling_divisor === 0) {
      setFormError('Divisor cannot be zero.');
      return;
    }
    const duplicate = mappings.some(
      (m) =>
        m.parameter_code.toLowerCase() === draft.parameter_code.trim().toLowerCase() &&
        m.id !== editingId
    );
    if (duplicate) {
      setFormError(`Parameter Code "${draft.parameter_code}" already exists.`);
      return;
    }

    if (editingId) {
      onChangeMappings(mappings.map((m) => (m.id === editingId ? { ...draft, id: editingId } : m)));
      setEditingId(null);
    } else {
      onChangeMappings([...mappings, { ...draft, id: `${Date.now()}` }]);
    }
    setDraft(emptyDraft());
  };

  const handleEdit = (item: RegisterMappingDraft) => {
    setDraft(item);
    setEditingId(item.id);
    setFormError('');
  };

  const handleDelete = (id: string) => {
    if (!window.confirm('Delete this register mapping?')) return;
    onChangeMappings(mappings.filter((m) => m.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setDraft(emptyDraft());
    }
  };

  const handleToggleEnabled = (id: string) => {
    onChangeMappings(
      mappings.map((m) => (m.id === id ? { ...m, is_enabled: !m.is_enabled } : m))
    );
  };

  const filteredMappings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mappings.filter((m) => {
      const matchSearch =
        !q ||
        m.parameter_code.toLowerCase().includes(q) ||
        m.parameter_name.toLowerCase().includes(q);
      const matchCat = !categoryFilter || m.category === categoryFilter;
      const matchStatus =
        !statusFilter ||
        (statusFilter === 'ENABLED' && m.is_enabled) ||
        (statusFilter === 'DISABLED' && !m.is_enabled);
      return matchSearch && matchCat && matchStatus;
    });
  }, [mappings, search, categoryFilter, statusFilter]);

  const enabledCount = mappings.filter((m) => m.is_enabled).length;
  const disabledCount = mappings.length - enabledCount;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-ems-border">
        <div>
          <h2 className="text-base font-semibold text-ems-text">Parameter Mapping</h2>
          <p className="text-xs text-ems-muted mt-0.5">
            Configure Modbus registers to identify and acquire meter parameters.
          </p>
        </div>
        <div className="text-xs text-ems-muted sm:text-right">
          <div>
            Selected Device: <span className="font-medium text-ems-text">{deviceName || '—'}</span>
          </div>
          <div>
            Selected Profile:{' '}
            <span className="font-medium text-ems-text">{meterProfile || '—'}</span>
          </div>
        </div>
      </div>

      {/* Parameter Information */}
      <div className="space-y-3 pb-5 border-b border-ems-border">
        <div className="text-xs font-semibold uppercase tracking-wide text-ems-muted">
          Parameter Information
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <FormField label="Parameter ID" required>
            <input
              type="text"
              value={draft.parameter_code}
              onChange={(e) => setDraft((p) => ({ ...p, parameter_code: e.target.value }))}
              placeholder="V_L1"
              className={inputCls}
            />
          </FormField>
          <FormField label="Parameter Name" required>
            <input
              type="text"
              value={draft.parameter_name}
              onChange={(e) => setDraft((p) => ({ ...p, parameter_name: e.target.value }))}
              placeholder="Phase L1 Voltage"
              className={inputCls}
            />
          </FormField>
          <FormField label="Parameter Category">
            <SearchableSelect
              value={draft.category}
              options={[
                'Voltage',
                'Current',
                'Power',
                'Energy',
                'Frequency',
                'Power Quality',
                'Other',
              ].map((c) => ({ value: c, label: c }))}
              onChange={(val) => setDraft((p) => ({ ...p, category: val }))}
              ariaLabel="Parameter Category"
            />
          </FormField>
          <FormField label="Measurement Unit">
            <input
              type="text"
              value={draft.unit}
              onChange={(e) => setDraft((p) => ({ ...p, unit: e.target.value }))}
              placeholder="V"
              className={inputCls}
            />
          </FormField>
        </div>
      </div>

      {/* Modbus Reading Configuration */}
      <div className="space-y-3 pb-5 border-b border-ems-border">
        <div className="text-xs font-semibold uppercase tracking-wide text-ems-muted">
          Modbus Reading Configuration
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <FormField label="Reading Function">
            <SearchableSelect
              value={draft.function_code}
              options={[
                { value: 1, label: '01 - Coil Status' },
                { value: 2, label: '02 - Input Status' },
                { value: 3, label: '03 - Holding Register' },
                { value: 4, label: '04 - Input Register' },
              ]}
              onChange={(val) => setDraft((p) => ({ ...p, function_code: Number(val) }))}
              ariaLabel="Reading Function"
            />
          </FormField>
          <FormField label="Register Address Format">
            <SearchableSelect
              value={draft.address_format}
              options={[
                { value: 'ZERO_BASED', label: '0-Based' },
                { value: 'ONE_BASED', label: '1-Based' },
              ]}
              onChange={(val) => setDraft((p) => ({ ...p, address_format: val }))}
              ariaLabel="Register Address Format"
            />
          </FormField>
          <FormField label="Register Address">
            <input
              type="number"
              value={draft.address}
              onChange={(e) => setDraft((p) => ({ ...p, address: Number(e.target.value) }))}
              className={inputCls}
            />
          </FormField>
          <FormField label="Register Length">
            <input
              type="number"
              min={1}
              value={draft.count}
              onChange={(e) => setDraft((p) => ({ ...p, count: Number(e.target.value) }))}
              className={inputCls}
            />
          </FormField>
          <FormField label="Data Type">
            <SearchableSelect
              value={draft.data_type}
              options={Object.keys(DEFAULT_REG_COUNTS).map((dt) => ({ value: dt, label: dt }))}
              onChange={handleDataTypeChange}
              ariaLabel="Data Type"
            />
          </FormField>
          <FormField label="Byte Arrangement">
            <SearchableSelect
              value={draft.byte_order}
              options={[
                { value: 'BIG', label: 'Big' },
                { value: 'LITTLE', label: 'Little' },
              ]}
              onChange={(val) => setDraft((p) => ({ ...p, byte_order: val }))}
              ariaLabel="Byte Arrangement"
            />
          </FormField>
          <FormField label="Word Arrangement">
            <SearchableSelect
              value={draft.word_order}
              options={[
                { value: 'BIG', label: 'Big (Ab Cd)' },
                { value: 'LITTLE', label: 'Little (Cd Ab)' },
              ]}
              onChange={(val) => setDraft((p) => ({ ...p, word_order: val }))}
              ariaLabel="Word Arrangement"
            />
          </FormField>
        </div>
      </div>

      {/* Reading Conversion & Scaling */}
      <div className="space-y-3 pb-5 border-b border-ems-border">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-ems-muted">
            Reading Conversion & Scaling
          </div>
          <p className="text-[11px] text-ems-muted mt-0.5">
            These settings convert raw meter values into actual engineering measurements.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <FormField label="Multiply By">
            <input
              type="number"
              step="any"
              value={draft.scaling_multiplier}
              onChange={(e) =>
                setDraft((p) => ({ ...p, scaling_multiplier: Number(e.target.value) }))
              }
              className={inputCls}
            />
          </FormField>
          <FormField label="Divide By">
            <input
              type="number"
              step="any"
              value={draft.scaling_divisor}
              onChange={(e) => setDraft((p) => ({ ...p, scaling_divisor: Number(e.target.value) }))}
              className={inputCls}
            />
          </FormField>
          <FormField label="Offset Adjustment">
            <input
              type="number"
              step="any"
              value={draft.offset}
              onChange={(e) => setDraft((p) => ({ ...p, offset: Number(e.target.value) }))}
              className={inputCls}
            />
          </FormField>
          <FormField label="Decimal Places">
            <input
              type="number"
              min={0}
              value={draft.decimal_precision}
              onChange={(e) =>
                setDraft((p) => ({ ...p, decimal_precision: Number(e.target.value) }))
              }
              className={inputCls}
            />
          </FormField>
          <FormField label="Polling Override (s)">
            <input
              type="number"
              value={draft.polling_interval_override_sec}
              onChange={(e) =>
                setDraft((p) => ({ ...p, polling_interval_override_sec: e.target.value }))
              }
              placeholder="Device default"
              className={inputCls}
            />
          </FormField>
          <div className="flex items-end pb-1.5">
            <label className="flex items-center gap-2 text-xs font-medium text-ems-text cursor-pointer">
              <input
                type="checkbox"
                checked={draft.is_enabled}
                onChange={(e) => setDraft((p) => ({ ...p, is_enabled: e.target.checked }))}
                className="rounded border-ems-border accent-ems-primary"
              />
              Enable Parameter Reading
            </label>
          </div>
        </div>

        <div className="text-[11px] text-ems-muted bg-ems-bg/50 border border-ems-border rounded-md px-3 py-2">
          Example: Raw Meter Value: <strong className="text-ems-text">2305</strong> | Multiply By:{' '}
          <strong className="text-ems-text">0.1</strong> | Divide By:{' '}
          <strong className="text-ems-text">1</strong> | Offset Adjustment:{' '}
          <strong className="text-ems-text">0</strong> → Final Reading:{' '}
          <strong className="text-ems-text">230.5 V</strong>
        </div>

        {formError && <p className="text-xs text-[var(--status-disconnected)]">{formError}</p>}

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleSaveMapping}
            className="px-4 py-1.5 text-sm font-medium bg-ems-primary hover:bg-ems-primary-hover text-white rounded-md transition-colors"
          >
            {editingId ? 'Update Mapping' : '+ Add Mapping'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setDraft(emptyDraft());
                setFormError('');
              }}
              className="px-3 py-1.5 text-sm border border-ems-border rounded-md hover:bg-ems-bg"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </div>

      {/* Configured Registers List */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="text-xs font-semibold uppercase tracking-wide text-ems-muted">
            Configured Registers ({mappings.length})
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search parameters..."
              className="px-2.5 py-1 text-xs bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary"
            />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-2.5 py-1 text-xs bg-ems-surface border border-ems-border rounded-md"
            >
              <option value="">All Categories</option>
              {['Voltage', 'Current', 'Power', 'Energy', 'Frequency', 'Power Quality', 'Other'].map(
                (c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                )
              )}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1 text-xs bg-ems-surface border border-ems-border rounded-md"
            >
              <option value="">All Status</option>
              <option value="ENABLED">Enabled</option>
              <option value="DISABLED">Disabled</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto border border-ems-border rounded-md">
          <table className="w-full text-xs text-left">
            <thead className="bg-ems-bg/60 border-b border-ems-border text-ems-muted">
              <tr>
                <th className="px-3 py-2">Parameter</th>
                <th className="px-3 py-2">Category</th>
                <th className="px-3 py-2">FC</th>
                <th className="px-3 py-2">Address</th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Unit</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMappings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-6 text-center text-ems-muted">
                    No register mappings configured yet.
                  </td>
                </tr>
              ) : (
                filteredMappings.map((m) => (
                  <tr key={m.id} className="border-b border-ems-border last:border-0">
                    <td className="px-3 py-2 font-medium text-ems-text">
                      {m.parameter_name}{' '}
                      <span className="text-ems-muted font-normal">({m.parameter_code})</span>
                    </td>
                    <td className="px-3 py-2">{m.category}</td>
                    <td className="px-3 py-2">{String(m.function_code).padStart(2, '0')}</td>
                    <td className="px-3 py-2">{m.address}</td>
                    <td className="px-3 py-2">{m.data_type}</td>
                    <td className="px-3 py-2">{m.unit || '—'}</td>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() => handleToggleEnabled(m.id)}
                        className={`font-medium ${
                          m.is_enabled
                            ? 'text-[var(--status-connected)]'
                            : 'text-[var(--status-stopped)]'
                        }`}
                      >
                        {m.is_enabled ? 'Enabled' : 'Disabled'}
                      </button>
                    </td>
                    <td className="px-3 py-2 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => handleEdit(m)}
                        className="text-ems-primary hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(m.id)}
                        className="text-[var(--status-disconnected)] hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-ems-muted">
          <span>Total Mappings: {mappings.length}</span>
          <span>Enabled: {enabledCount}</span>
          <span>Disabled: {disabledCount}</span>
        </div>
      </div>
    </div>
  );
}
