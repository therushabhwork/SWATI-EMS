import { FormField } from '../../../../../shared/components/forms/FormField';
import { toTitleCase } from '../../../../../shared/components/forms/SearchableSelect';
import { GatewayFormState } from './GatewayConfigurationStep';
import { MeterFormState } from './MeterDetailsStep';
import { RegisterMappingDraft } from './RegisterMappingStep';

interface ReviewPublishStepProps {
  gateway: GatewayFormState;
  selectedEndpoint: any;
  meter: MeterFormState;
  manufacturerName: string;
  modelName: string;
  mappings: RegisterMappingDraft[];
  retryCount: number;
  reconnectionInterval: number;
  confirmed: boolean;
  errors: Record<string, string>;
  onRetryCountChange: (value: number) => void;
  onReconnectionIntervalChange: (value: number) => void;
  onConfirmedChange: (value: boolean) => void;
  onJumpToStep: (step: number) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary';

export function ReviewPublishStep({
  gateway,
  selectedEndpoint,
  meter,
  manufacturerName,
  modelName,
  mappings,
  retryCount,
  reconnectionInterval,
  confirmed,
  errors,
  onRetryCountChange,
  onReconnectionIntervalChange,
  onConfirmedChange,
  onJumpToStep,
}: ReviewPublishStepProps) {
  const enabledCount = mappings.filter((m) => m.is_enabled).length;
  const disabledCount = mappings.length - enabledCount;

  const gatewayValid = Boolean(gateway.endpointId);
  const meterValid = Boolean(meter.code.trim() && meter.name.trim() && meter.manufacturerId && meter.modelId);
  const commValid = retryCount >= 0 && reconnectionInterval >= 1;
  const allValid = gatewayValid && meterValid && commValid;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-ems-text">Review & Publish</h2>
        <p className="text-xs text-ems-muted mt-0.5">
          Review your gateway, meter, Modbus mappings and acquisition configuration before publishing.
        </p>
      </div>

      {/* Communication Retry Settings */}
      <div className="space-y-3 pb-5 border-b border-ems-border">
        <div className="text-xs font-semibold uppercase tracking-wide text-ems-muted">
          Communication Retry Settings
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            label="Maximum Retry Attempts"
            hint="Number of retries before marking request as failed."
            error={errors.retryCount}
          >
            <input
              type="number"
              min={0}
              value={retryCount}
              onChange={(e) => onRetryCountChange(Number(e.target.value))}
              className={inputCls}
            />
          </FormField>
          <FormField
            label="Reconnection Interval (seconds)"
            hint="Wait time before reconnecting after a dropped connection."
            error={errors.reconnectionInterval}
          >
            <input
              type="number"
              min={1}
              value={reconnectionInterval}
              onChange={(e) => onReconnectionIntervalChange(Number(e.target.value))}
              className={inputCls}
            />
          </FormField>
        </div>
      </div>

      {/* Device Overview */}
      <div className="space-y-3 pb-5 border-b border-ems-border">
        <div className="flex items-center justify-between">
          <div className="text-xs font-semibold uppercase tracking-wide text-ems-muted">
            Device Overview
          </div>
          <button
            type="button"
            onClick={() => onJumpToStep(1)}
            className="text-xs font-medium text-ems-primary hover:underline"
          >
            Edit Meter Details
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div><span className="text-ems-muted">Device Name:</span> {meter.name ? toTitleCase(meter.name) : '—'}</div>
          <div><span className="text-ems-muted">Device Code:</span> {meter.code ? toTitleCase(meter.code) : '—'}</div>
          <div><span className="text-ems-muted">Manufacturer:</span> {manufacturerName ? toTitleCase(manufacturerName) : '—'}</div>
          <div><span className="text-ems-muted">Model:</span> {modelName ? toTitleCase(modelName) : '—'}</div>
          <div><span className="text-ems-muted">Meter Profile:</span> {meter.meterProfile ? toTitleCase(meter.meterProfile) : '—'}</div>
          <div><span className="text-ems-muted">Site:</span> {meter.site ? toTitleCase(meter.site) : '—'}</div>
          <div><span className="text-ems-muted">Serial Number:</span> {meter.serialNumber ? toTitleCase(meter.serialNumber) : '—'}</div>
          <div><span className="text-ems-muted">Slave ID:</span> {meter.slaveId}</div>
          <div><span className="text-ems-muted">Polling Interval:</span> {meter.pollingInterval}s</div>
        </div>
      </div>

      {/* Gateway Configuration Review */}
      <div className="space-y-3 pb-5 border-b border-ems-border">
        <div className="flex items-center justify-between">
          <div className="text-xs font-semibold uppercase tracking-wide text-ems-muted">
            Gateway Configuration
          </div>
          <button
            type="button"
            onClick={() => onJumpToStep(0)}
            className="text-xs font-medium text-ems-primary hover:underline"
          >
            Edit Gateway Configuration
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div><span className="text-ems-muted">Gateway:</span> {selectedEndpoint?.name ? toTitleCase(selectedEndpoint.name) : '—'}</div>
          <div><span className="text-ems-muted">Protocol:</span> {selectedEndpoint?.protocol ? toTitleCase(selectedEndpoint.protocol.replace(/_/g, ' ')) : '—'}</div>
          <div>
            <span className="text-ems-muted">Endpoint:</span>{' '}
            {selectedEndpoint ? `${selectedEndpoint.host}:${selectedEndpoint.port}` : '—'}
          </div>
        </div>
      </div>

      {/* Register Mapping Summary */}
      <div className="space-y-3 pb-5 border-b border-ems-border">
        <div className="flex items-center justify-between">
          <div className="text-xs font-semibold uppercase tracking-wide text-ems-muted">
            Register Mapping Summary
          </div>
          <button
            type="button"
            onClick={() => onJumpToStep(2)}
            className="text-xs font-medium text-ems-primary hover:underline"
          >
            Edit Register Mappings
          </button>
        </div>
        <div className="flex flex-wrap gap-4 text-xs">
          <span>Total Mappings: <strong>{mappings.length}</strong></span>
          <span>Enabled: <strong className="text-[var(--status-connected)]">{enabledCount}</strong></span>
          <span>Disabled: <strong className="text-[var(--status-stopped)]">{disabledCount}</strong></span>
          <span>Acquisition Status: <strong>Ready for Configuration</strong></span>
        </div>
      </div>

      {/* Configuration Validation & Confirmation */}
      <div className="space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wide text-ems-muted">
          Configuration Validation
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <div>
            Gateway Configuration:{' '}
            <span className={gatewayValid ? 'text-[var(--status-connected)] font-medium' : 'text-[var(--status-disconnected)] font-medium'}>
              {gatewayValid ? 'Valid' : 'Incomplete'}
            </span>
          </div>
          <div>
            Meter Details:{' '}
            <span className={meterValid ? 'text-[var(--status-connected)] font-medium' : 'text-[var(--status-disconnected)] font-medium'}>
              {meterValid ? 'Valid' : 'Incomplete'}
            </span>
          </div>
          <div>
            Overall:{' '}
            <span className={allValid ? 'text-[var(--status-connected)] font-medium' : 'text-[var(--status-disconnected)] font-medium'}>
              {allValid ? 'Ready to Publish' : 'Action Required'}
            </span>
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs font-medium text-ems-text pt-2 cursor-pointer">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => onConfirmedChange(e.target.checked)}
            className="rounded border-ems-border accent-ems-primary"
          />
          I confirm that the meter communication settings and parameter mappings have been verified and are ready to publish.
        </label>
        {errors.confirmed && (
          <p className="text-xs text-[var(--status-disconnected)]">{errors.confirmed}</p>
        )}
      </div>
    </div>
  );
}
