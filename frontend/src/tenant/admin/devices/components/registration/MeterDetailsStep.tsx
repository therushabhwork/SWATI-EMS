import { FormField } from '../../../../../shared/components/forms/FormField';
import { CreatableSearchableSelect } from '../../../../../shared/components/form/CreatableSearchableSelect';
import { SearchableSelect } from '../../../../../shared/components/forms/SearchableSelect';

export interface MeterFormState {
  code: string;
  name: string;
  manufacturerId: string;
  modelId: string;
  endpointId: string;
  slaveId: number;
  pollingInterval: number;
  meterProfile: string;
  site: string;
  serialNumber: string;
  installationDate: string;
  deviceStatus: string;
  description: string;
}

interface MeterDetailsStepProps {
  catalog: { manufacturers: any[]; models: any[] };
  endpoints: any[];
  sites?: string[];
  state: MeterFormState;
  errors: Record<string, string>;
  onChange: <K extends keyof MeterFormState>(field: K, value: MeterFormState[K]) => void;
  onCreateManufacturer?: (name: string) => Promise<void>;
  onCreateModel?: (name: string) => Promise<void>;
  onCreateSite?: (name: string) => Promise<void> | void;
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary';

export function MeterDetailsStep({
  catalog,
  endpoints,
  sites = [],
  state,
  errors,
  onChange,
  onCreateManufacturer,
  onCreateModel,
  onCreateSite,
}: MeterDetailsStepProps) {
  const filteredModels = catalog.models.filter(
    (m) => !state.manufacturerId || m.manufacturer_id === state.manufacturerId
  );

  const handleManufacturerChange = (newMfgId: string) => {
    onChange('manufacturerId', newMfgId);
    const matching = catalog.models.filter((m) => m.manufacturer_id === newMfgId);
    if (matching.length > 0) {
      onChange('modelId', matching[0].id);
      onChange('meterProfile', matching[0].name);
    } else {
      onChange('modelId', '');
    }
  };

  const handleModelChange = (newModelId: string) => {
    onChange('modelId', newModelId);
    const model = catalog.models.find((m) => m.id === newModelId);
    if (model) {
      onChange('meterProfile', model.name);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-ems-text">Meter Details</h2>
        <p className="text-xs text-ems-muted mt-0.5">
          Enter the identification, manufacturer and installation information for the energy meter.
        </p>
      </div>

      {/* Device Identification */}
      <div className="space-y-4 pb-5 border-b border-ems-border">
        <div className="text-xs font-semibold uppercase tracking-wide text-ems-muted">
          Device Identification
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Device Code" required error={errors.code}>
            <input
              type="text"
              value={state.code}
              onChange={(e) => onChange('code', e.target.value)}
              placeholder="MTR-001"
              className={inputCls}
            />
          </FormField>

          <FormField label="Device Name" required error={errors.name}>
            <input
              type="text"
              value={state.name}
              onChange={(e) => onChange('name', e.target.value)}
              placeholder="Main Incomer ABB M1M 12"
              className={inputCls}
            />
          </FormField>

          <FormField label="Manufacturer" required error={errors.manufacturerId}>
            <CreatableSearchableSelect
              value={state.manufacturerId}
              placeholder="Select Manufacturer..."
              searchPlaceholder="Search manufacturer..."
              options={catalog.manufacturers.map((m) => ({ value: m.id, label: m.name }))}
              onChange={handleManufacturerChange}
              onCreateOption={onCreateManufacturer}
            />
          </FormField>

          <FormField label="Model" required error={errors.modelId}>
            <CreatableSearchableSelect
              value={state.modelId}
              placeholder="Select Model..."
              searchPlaceholder="Search model..."
              options={filteredModels.map((m) => ({ value: m.id, label: m.name }))}
              onChange={handleModelChange}
              onCreateOption={onCreateModel}
            />
          </FormField>
        </div>
      </div>

      {/* Device Communication */}
      <div className="space-y-4 pb-5 border-b border-ems-border">
        <div className="text-xs font-semibold uppercase tracking-wide text-ems-muted">
          Device Communication
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Gateway Endpoint" required error={errors.endpointId}>
            <SearchableSelect
              value={state.endpointId}
              placeholder="Select Gateway..."
              options={endpoints.map((ep) => ({
                value: ep.id,
                label: `${ep.name} (${ep.host}:${ep.port})`,
              }))}
              onChange={(val) => onChange('endpointId', val)}
              ariaLabel="Gateway Endpoint"
            />
          </FormField>

          <FormField label="Slave ID" required error={errors.slaveId}>
            <input
              type="number"
              min={1}
              max={247}
              value={state.slaveId}
              onChange={(e) => onChange('slaveId', Number(e.target.value))}
              className={inputCls}
            />
          </FormField>

          <FormField label="Polling Interval (seconds)" required error={errors.pollingInterval}>
            <input
              type="number"
              min={1}
              value={state.pollingInterval}
              onChange={(e) => onChange('pollingInterval', Number(e.target.value))}
              className={inputCls}
            />
          </FormField>

          <FormField label="Meter Profile">
            <input
              type="text"
              value={state.meterProfile}
              onChange={(e) => onChange('meterProfile', e.target.value)}
              placeholder="ABB M1M 12"
              className={inputCls}
            />
          </FormField>
        </div>
      </div>

      {/* Installation Information */}
      <div className="space-y-4">
        <div className="text-xs font-semibold uppercase tracking-wide text-ems-muted">
          Installation Information
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Site">
            <CreatableSearchableSelect
              value={state.site}
              placeholder="Select or add site..."
              searchPlaceholder="Search site..."
              options={sites.map((s) => ({ value: s, label: s }))}
              onChange={(val) => onChange('site', val)}
              onCreateOption={(name) => {
                if (onCreateSite) return onCreateSite(name);
                onChange('site', name);
              }}
            />
          </FormField>

          <FormField label="Serial Number">
            <input
              type="text"
              value={state.serialNumber}
              onChange={(e) => onChange('serialNumber', e.target.value)}
              placeholder="SN-123456"
              className={inputCls}
            />
          </FormField>

          <FormField label="Installation Date">
            <input
              type="date"
              value={state.installationDate}
              onChange={(e) => onChange('installationDate', e.target.value)}
              className={inputCls}
            />
          </FormField>

          <FormField label="Device Status">
            <SearchableSelect
              value={state.deviceStatus}
              options={[
                { value: 'Active', label: 'Active' },
                { value: 'Inactive', label: 'Inactive' },
              ]}
              onChange={(val) => onChange('deviceStatus', val)}
              ariaLabel="Device Status"
            />
          </FormField>

          <div className="md:col-span-2">
            <FormField label="Device Description">
              <textarea
                rows={3}
                value={state.description}
                onChange={(e) => onChange('description', e.target.value)}
                placeholder="Optional notes about meter location or panel"
                className={inputCls}
              />
            </FormField>
          </div>
        </div>
      </div>
    </div>
  );
}
