import { FormField } from '../../../../../shared/components/forms/FormField';

interface CommunicationConfigurationStepProps {
  retryCount: number;
  reconnectionInterval: number;
  errors: Record<string, string>;
  summary: {
    name: string;
    code: string;
    manufacturerName: string;
    modelName: string;
    gatewayName: string;
    slaveId: number;
    pollingInterval: number;
    site: string;
  };
  onRetryCountChange: (value: number) => void;
  onReconnectionIntervalChange: (value: number) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary';

export function CommunicationConfigurationStep({
  retryCount,
  reconnectionInterval,
  errors,
  summary,
  onRetryCountChange,
  onReconnectionIntervalChange,
}: CommunicationConfigurationStepProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-ems-text">Communication Configuration</h2>
        <p className="text-xs text-ems-muted mt-0.5">
          Configure automatic recovery settings for communication failures.
        </p>
      </div>

      {/* Retry Settings */}
      <div className="space-y-4 pb-5 border-b border-ems-border">
        <div className="text-xs font-semibold uppercase tracking-wide text-ems-muted">
          Communication Retry Settings
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            label="Retry Count"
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

      {/* Registration Summary */}
      <div className="space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wide text-ems-muted">
          Device Registration Summary
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-6 text-sm p-4 rounded-md border border-ems-border">
          <div>
            <span className="text-ems-muted">Device Name: </span>
            <span className="font-medium text-ems-text">{summary.name || '—'}</span>
          </div>
          <div>
            <span className="text-ems-muted">Device Code: </span>
            <span className="font-medium text-ems-text">{summary.code || '—'}</span>
          </div>
          <div>
            <span className="text-ems-muted">Manufacturer: </span>
            <span className="font-medium text-ems-text">{summary.manufacturerName || '—'}</span>
          </div>
          <div>
            <span className="text-ems-muted">Model: </span>
            <span className="font-medium text-ems-text">{summary.modelName || '—'}</span>
          </div>
          <div>
            <span className="text-ems-muted">Gateway: </span>
            <span className="font-medium text-ems-text">{summary.gatewayName || '—'}</span>
          </div>
          <div>
            <span className="text-ems-muted">Slave ID: </span>
            <span className="font-medium text-ems-text">{summary.slaveId}</span>
          </div>
          <div>
            <span className="text-ems-muted">Polling Interval: </span>
            <span className="font-medium text-ems-text">{summary.pollingInterval} seconds</span>
          </div>
          <div>
            <span className="text-ems-muted">Site: </span>
            <span className="font-medium text-ems-text">{summary.site || '—'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
