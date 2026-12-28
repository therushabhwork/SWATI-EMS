import { FormEvent, useEffect, useState } from 'react';
import { useLocation, useParams, useSearchParams } from 'react-router-dom';
import { FormField } from '../../../shared/components/forms/FormField';
import { SearchableSelect } from '../../../shared/components/forms/SearchableSelect';
import { PageHeader } from '../../../shared/components/layout/PageHeader';
import { apiClient } from '../../../shared/services/apiClient';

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

const inputCls =
  'w-full px-3 py-1.5 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary';

export function DeviceRegistersPage() {
  const { id: paramId } = useParams<{ id: string }>();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const state = (location.state as { deviceId?: string; deviceName?: string } | null) ?? null;
  const id = state?.deviceId || searchParams.get('deviceId') || paramId;

  const [mappings, setMappings] = useState<any[]>([]);
  const [parameterCode, setParameterCode] = useState('V_L1');
  const [parameterName, setParameterName] = useState('Phase L1 Voltage');
  const [category, setCategory] = useState('Voltage');
  const [functionCode, setFunctionCode] = useState(3);
  const [addressFormat, setAddressFormat] = useState('ZERO_BASED');
  const [address, setAddress] = useState(0);
  const [count, setCount] = useState(2);
  const [dataType, setDataType] = useState('FLOAT32');
  const [byteOrder, setByteOrder] = useState('BIG');
  const [wordOrder, setWordOrder] = useState('BIG');
  const [scalingMultiplier, setScalingMultiplier] = useState(1.0);
  const [scalingDivisor, setScalingDivisor] = useState(1.0);
  const [offset, setOffset] = useState(0.0);
  const [decimalPrecision, setDecimalPrecision] = useState(2);
  const [unit, setUnit] = useState('V');
  const [isEnabled, setIsEnabled] = useState(true);
  const [pollingOverride, setPollingOverride] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [saving, setSaving] = useState(false);

  const loadMappings = () => {
    if (!id) return;
    apiClient
      .get(`/tenant/admin/devices/${id}/registers`)
      .then((res) => setMappings(res.data))
      .catch(() => {});
  };

  useEffect(() => {
    loadMappings();
  }, [id]);

  const handleDataTypeChange = (dt: string) => {
    setDataType(dt);
    if (DEFAULT_REG_COUNTS[dt]) {
      setCount(DEFAULT_REG_COUNTS[dt]);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!id || saving) return;
    if (Number(scalingDivisor) === 0) {
      setError('Divisor cannot be zero.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await apiClient.post(`/tenant/admin/devices/${id}/registers`, {
        parameter_code: parameterCode,
        parameter_name: parameterName || null,
        category,
        function_code: Number(functionCode),
        address_format: addressFormat,
        address: Number(address),
        count: Number(count),
        data_type: dataType,
        byte_order: byteOrder,
        word_order: wordOrder,
        scaling_factor: Number(scalingMultiplier),
        scaling_multiplier: Number(scalingMultiplier),
        scaling_divisor: Number(scalingDivisor),
        offset: Number(offset),
        decimal_precision: Number(decimalPrecision),
        unit: unit || null,
        is_enabled: isEnabled,
        polling_interval_override_sec: pollingOverride ? Number(pollingOverride) : null,
      });
      loadMappings();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to save register mapping');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Register Mapping"
        description={
          state?.deviceName
            ? `Configure Modbus registers for ${state.deviceName}.`
            : 'Configure Modbus registers to identify and acquire meter parameters.'
        }
      />

      {error && (
        <div className="p-3 text-xs bg-red-50 border border-ems-danger/30 text-[var(--status-disconnected)] rounded-md">
          {error}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Parameter Information */}
        <div className="space-y-3 pb-5 border-b border-ems-border">
          <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
            Parameter Information
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <FormField label="Parameter Code" required>
              <input
                type="text"
                value={parameterCode}
                onChange={(e) => setParameterCode(e.target.value)}
                className={inputCls}
                required
              />
            </FormField>
            <FormField label="Parameter Name" required>
              <input
                type="text"
                value={parameterName}
                onChange={(e) => setParameterName(e.target.value)}
                className={inputCls}
                required
              />
            </FormField>
            <FormField label="Category">
              <SearchableSelect
                value={category}
                options={[
                  'Voltage',
                  'Current',
                  'Power',
                  'Energy',
                  'Frequency',
                  'Power Quality',
                  'Other',
                ].map((c) => ({ value: c, label: c }))}
                onChange={setCategory}
                ariaLabel="Category"
              />
            </FormField>
            <FormField label="Unit">
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className={inputCls}
              />
            </FormField>
          </div>
        </div>

        {/* Modbus Configuration */}
        <div className="space-y-3 pb-5 border-b border-ems-border">
          <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
            Modbus Configuration
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <FormField label="Function Code">
              <SearchableSelect
                value={functionCode}
                options={[
                  { value: 1, label: '01 - Coil Status' },
                  { value: 2, label: '02 - Input Status' },
                  { value: 3, label: '03 - Holding Register' },
                  { value: 4, label: '04 - Input Register' },
                ]}
                onChange={(val) => setFunctionCode(Number(val))}
                ariaLabel="Function Code"
              />
            </FormField>
            <FormField label="Address Format">
              <SearchableSelect
                value={addressFormat}
                options={[
                  { value: 'ZERO_BASED', label: '0-Based' },
                  { value: 'ONE_BASED', label: '1-Based' },
                ]}
                onChange={setAddressFormat}
                ariaLabel="Address Format"
              />
            </FormField>
            <FormField label="Register Address">
              <input
                type="number"
                value={address}
                onChange={(e) => setAddress(Number(e.target.value))}
                className={inputCls}
              />
            </FormField>
            <FormField label="Register Length">
              <input
                type="number"
                min={1}
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className={inputCls}
              />
            </FormField>
            <FormField label="Data Type">
              <SearchableSelect
                value={dataType}
                options={Object.keys(DEFAULT_REG_COUNTS).map((dt) => ({ value: dt, label: dt }))}
                onChange={handleDataTypeChange}
                ariaLabel="Data Type"
              />
            </FormField>
            <FormField label="Byte Order">
              <SearchableSelect
                value={byteOrder}
                options={[
                  { value: 'BIG', label: 'Big' },
                  { value: 'LITTLE', label: 'Little' },
                ]}
                onChange={setByteOrder}
                ariaLabel="Byte Order"
              />
            </FormField>
            <FormField label="Word Order">
              <SearchableSelect
                value={wordOrder}
                options={[
                  { value: 'BIG', label: 'Big (Ab Cd)' },
                  { value: 'LITTLE', label: 'Little (Cd Ab)' },
                ]}
                onChange={setWordOrder}
                ariaLabel="Word Order"
              />
            </FormField>
          </div>
        </div>

        {/* Engineering Conversion & Acquisition */}
        <div className="space-y-3 pb-5 border-b border-ems-border">
          <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
            Engineering Conversion & Acquisition
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <FormField label="Multiplier">
              <input
                type="number"
                step="any"
                value={scalingMultiplier}
                onChange={(e) => setScalingMultiplier(Number(e.target.value))}
                className={inputCls}
              />
            </FormField>
            <FormField label="Divisor">
              <input
                type="number"
                step="any"
                value={scalingDivisor}
                onChange={(e) => setScalingDivisor(Number(e.target.value))}
                className={inputCls}
              />
            </FormField>
            <FormField label="Offset">
              <input
                type="number"
                step="any"
                value={offset}
                onChange={(e) => setOffset(Number(e.target.value))}
                className={inputCls}
              />
            </FormField>
            <FormField label="Precision">
              <input
                type="number"
                min={0}
                value={decimalPrecision}
                onChange={(e) => setDecimalPrecision(Number(e.target.value))}
                className={inputCls}
              />
            </FormField>
            <FormField label="Polling Override (s)">
              <input
                type="number"
                value={pollingOverride}
                onChange={(e) => setPollingOverride(e.target.value)}
                placeholder="Device default"
                className={inputCls}
              />
            </FormField>
            <div className="flex items-end pb-1.5">
              <label className="flex items-center gap-2 text-xs font-medium text-ems-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={isEnabled}
                  onChange={(e) => setIsEnabled(e.target.checked)}
                  className="rounded border-ems-border accent-ems-primary"
                />
                Enabled
              </label>
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={saving || !id}
              className="px-4 py-1.5 text-sm font-medium bg-ems-primary hover:bg-ems-primary-hover text-white rounded-md disabled:opacity-50 transition-colors"
            >
              {saving ? 'Saving...' : '+ Add Mapping'}
            </button>
          </div>
        </div>
      </form>

      {/* Configured Registers Table */}
      <div className="space-y-3">
        <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
          Configured Registers ({mappings.length})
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
              </tr>
            </thead>
            <tbody>
              {mappings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-6 text-center text-ems-muted">
                    No register mappings configured yet.
                  </td>
                </tr>
              ) : (
                mappings.map((m) => (
                  <tr key={m.id} className="border-b border-ems-border last:border-0">
                    <td className="px-3 py-2 font-medium text-ems-text">
                      {m.parameter_name || m.parameter_code}
                    </td>
                    <td className="px-3 py-2">{m.category}</td>
                    <td className="px-3 py-2">{String(m.function_code).padStart(2, '0')}</td>
                    <td className="px-3 py-2">{m.address}</td>
                    <td className="px-3 py-2">{m.data_type}</td>
                    <td className="px-3 py-2">{m.unit || '—'}</td>
                    <td className="px-3 py-2">
                      <span
                        className={
                          m.is_enabled
                            ? 'text-[var(--status-connected)] font-medium'
                            : 'text-[var(--status-stopped)] font-medium'
                        }
                      >
                        {m.is_enabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
