import { InlineEditableField } from '../../../../../shared/components/forms/InlineEditableField';
import { EnergyPerformance } from './EnergyPerformance';

interface OverviewTabProps {
  device: any;
  onUpdateField?: (field: string, value: string | number) => Promise<void>;
}

function val(v: unknown, suffix = ''): string {
  if (v === null || v === undefined || v === '') return '—';
  return suffix ? `${v} ${suffix}` : String(v);
}

export function OverviewTab({ device, onUpdateField }: OverviewTabProps) {
  return (
    <div className="space-y-6 pt-5">
      {/* Section A: Device Summary */}
      <div className="space-y-3 pb-6 border-b border-ems-border">
        <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
          Device Summary
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-y-2.5 gap-x-8 text-sm">
          <InlineEditableField
            label="Device Code"
            value={device.code || ''}
            onSave={onUpdateField ? (v) => onUpdateField('code', v) : undefined}
          />
          <div><span className="text-ems-muted">Manufacturer:</span> {val(device.manufacturer_name)}</div>
          <div><span className="text-ems-muted">Model:</span> {val(device.model_name)}</div>
          <InlineEditableField
            label="Site"
            value={device.site || ''}
            onSave={onUpdateField ? (v) => onUpdateField('site', v) : undefined}
          />
          <InlineEditableField
            label="Serial Number"
            value={device.serial_number || ''}
            onSave={onUpdateField ? (v) => onUpdateField('serial_number', v) : undefined}
          />
          <div><span className="text-ems-muted">Installation Date:</span> {val(device.installation_date)}</div>
          <InlineEditableField
            label="Device Status"
            value={device.device_status || 'Active'}
            options={[
              { value: 'Active', label: 'Active' },
              { value: 'Inactive', label: 'Inactive' },
            ]}
            onSave={onUpdateField ? (v) => onUpdateField('device_status', v) : undefined}
          />
          <InlineEditableField
            label="Polling Interval (s)"
            type="number"
            value={String(device.polling_interval_sec ?? '')}
            onSave={onUpdateField ? (v) => onUpdateField('polling_interval_sec', Number(v)) : undefined}
          />
          <div className="md:col-span-2">
            <InlineEditableField
              label="Device Description"
              value={device.description || ''}
              onSave={onUpdateField ? (v) => onUpdateField('description', v) : undefined}
            />
          </div>
        </div>
      </div>

      {/* Section B: Latest Measurements */}
      <div className="space-y-3 pb-6 border-b border-ems-border">
        <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
          Latest Measurements
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
          <div className="p-3 rounded-md border border-ems-border">
            <div className="text-xs text-ems-muted">Current</div>
            <div className="font-semibold text-ems-text mt-0.5">{val(device.current_total, 'A')}</div>
          </div>
          <div className="p-3 rounded-md border border-ems-border">
            <div className="text-xs text-ems-muted">Active Power</div>
            <div className="font-semibold text-ems-text mt-0.5">{val(device.active_power, 'kW')}</div>
          </div>
          <div className="p-3 rounded-md border border-ems-border">
            <div className="text-xs text-ems-muted">Energy</div>
            <div className="font-semibold text-ems-text mt-0.5">{val(device.total_energy, 'kWh')}</div>
          </div>
          <div className="p-3 rounded-md border border-ems-border">
            <div className="text-xs text-ems-muted">Voltage</div>
            <div className="font-semibold text-ems-text mt-0.5">{val(device.voltage_avg, 'V')}</div>
          </div>
          <div className="p-3 rounded-md border border-ems-border">
            <div className="text-xs text-ems-muted">Frequency</div>
            <div className="font-semibold text-ems-text mt-0.5">{val(device.frequency, 'Hz')}</div>
          </div>
          <div className="p-3 rounded-md border border-ems-border">
            <div className="text-xs text-ems-muted">Power Factor</div>
            <div className="font-semibold text-ems-text mt-0.5">{val(device.power_factor)}</div>
          </div>
        </div>
      </div>

      {/* Section C: Phase Parameters */}
      <div className="space-y-3 pb-6 border-b border-ems-border">
        <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
          Phase Parameters
        </div>
        <div className="overflow-x-auto border border-ems-border rounded-md">
          <table className="w-full text-xs text-left">
            <thead className="bg-ems-bg/60 border-b border-ems-border text-ems-muted">
              <tr>
                <th className="px-3 py-2">Parameter</th>
                <th className="px-3 py-2 text-right">Phase R</th>
                <th className="px-3 py-2 text-right">Phase Y</th>
                <th className="px-3 py-2 text-right">Phase B</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-ems-border">
                <td className="px-3 py-2 font-medium">Current</td>
                <td className="px-3 py-2 text-right">{val(device.current_r, 'A')}</td>
                <td className="px-3 py-2 text-right">{val(device.current_y, 'A')}</td>
                <td className="px-3 py-2 text-right">{val(device.current_b, 'A')}</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-medium">Voltage</td>
                <td className="px-3 py-2 text-right">{val(device.voltage_r, 'V')}</td>
                <td className="px-3 py-2 text-right">{val(device.voltage_y, 'V')}</td>
                <td className="px-3 py-2 text-right">{val(device.voltage_b, 'V')}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Section D: Energy Performance */}
      <EnergyPerformance />

      {/* Section E: Communication Information */}
      <div className="space-y-3 pb-6 border-b border-ems-border">
        <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
          Communication Information
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-y-2.5 gap-x-8 text-sm">
          <div><span className="text-ems-muted">Gateway Name:</span> {val(device.endpoint_name)}</div>
          <div><span className="text-ems-muted">Connection Type:</span> {val(device.protocol)}</div>
          <div><span className="text-ems-muted">IP Address:</span> {val(device.host)}</div>
          <div><span className="text-ems-muted">Port:</span> {val(device.port)}</div>
          <div><span className="text-ems-muted">Slave ID:</span> {val(device.slave_id)}</div>
          <div><span className="text-ems-muted">Connection Timeout:</span> {val(device.connect_timeout_sec, 'seconds')}</div>
        </div>
      </div>

      {/* Section F: Last Updated */}
      <div className="space-y-2 text-xs text-ems-muted">
        <div className="font-semibold capitalize tracking-wide">Last Updated</div>
        <div className="flex flex-wrap gap-6">
          <span>Last Measurement Updated: {val(device.last_updated)}</span>
          <span>Last Communication Attempt: {val(device.last_communication_at)}</span>
        </div>
      </div>
    </div>
  );
}
