import { FormField } from '../../../../../shared/components/forms/FormField';
import { SearchableSelect } from '../../../../../shared/components/forms/SearchableSelect';

export interface GatewayFormState {
  endpointId: string;
  showNewGateway: boolean;
  epName: string;
  epProtocol: string;
  epHost: string;
  epPort: number;
  serialPort: string;
  baudRate: number;
  dataBits: number;
  parity: string;
  stopBits: number;
  connectTimeout: number;
  responseTimeout: number;
}

interface GatewayConfigurationStepProps {
  endpoints: any[];
  state: GatewayFormState;
  errors: Record<string, string>;
  savingGateway: boolean;
  onChange: <K extends keyof GatewayFormState>(field: K, value: GatewayFormState[K]) => void;
  onSaveGateway: () => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary';

export function GatewayConfigurationStep({
  endpoints,
  state,
  errors,
  savingGateway,
  onChange,
  onSaveGateway,
}: GatewayConfigurationStepProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-ems-text">Gateway Setup</h2>
        <p className="text-xs text-ems-muted mt-0.5">
          Select an existing communication gateway or configure a new endpoint.
        </p>
      </div>

      {/* Saved Gateway Selector */}
      <div className="flex flex-col sm:flex-row sm:items-end gap-3 pb-5 border-b border-ems-border">
        <div className="flex-1">
          <FormField label="Select Existing Gateway" required={!state.showNewGateway} error={errors.endpointId}>
            <SearchableSelect
              value={state.endpointId}
              placeholder="Select A Saved Gateway..."
              options={endpoints.map((ep) => ({
                value: ep.id,
                label: `${ep.name} (${ep.host}:${ep.port})`,
              }))}
              onChange={(val) => onChange('endpointId', val)}
              ariaLabel="Select Existing Gateway"
            />
          </FormField>
        </div>
        <button
          type="button"
          onClick={() => onChange('showNewGateway', !state.showNewGateway)}
          className="px-3.5 py-2 text-sm font-medium border border-ems-border rounded-md hover:bg-ems-bg transition-colors shrink-0"
        >
          {state.showNewGateway ? 'Cancel New Gateway' : '+ New Gateway'}
        </button>
      </div>

      {/* Inline New Gateway Settings */}
      {state.showNewGateway && (
        <div className="space-y-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-ems-muted">
            Gateway Connection Settings
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Gateway Name" required error={errors.epName}>
              <input
                type="text"
                value={state.epName}
                onChange={(e) => onChange('epName', e.target.value)}
                placeholder="Main RS485 Gateway"
                className={inputCls}
              />
            </FormField>

            <FormField label="Communication Protocol" required>
              <SearchableSelect
                value={state.epProtocol}
                options={[
                  { value: 'RTU_OVER_TCP', label: 'Rtu Over Tcp' },
                  { value: 'MODBUS_TCP', label: 'Modbus Tcp' },
                  { value: 'MODBUS_RTU_RS485', label: 'Modbus Rtu Rs485' },
                ]}
                onChange={(val) => onChange('epProtocol', val)}
                ariaLabel="Communication Protocol"
              />
            </FormField>

            <FormField label="Gateway IP Address" required error={errors.epHost}>
              <input
                type="text"
                value={state.epHost}
                onChange={(e) => onChange('epHost', e.target.value)}
                placeholder="192.168.1.100"
                className={inputCls}
              />
            </FormField>

            <FormField label="Gateway Port" required error={errors.epPort}>
              <input
                type="number"
                value={state.epPort}
                onChange={(e) => onChange('epPort', Number(e.target.value))}
                className={inputCls}
              />
            </FormField>

            {state.epProtocol === 'MODBUS_RTU_RS485' && (
              <div className="md:col-span-2">
                <FormField label="Serial Port (Direct RS485)">
                  <input
                    type="text"
                    value={state.serialPort}
                    onChange={(e) => onChange('serialPort', e.target.value)}
                    placeholder="/dev/ttyUSB0 or COM3"
                    className={inputCls}
                  />
                </FormField>
              </div>
            )}

            <FormField label="Communication Speed (Baud Rate)">
              <SearchableSelect
                value={state.baudRate}
                options={[4800, 9600, 19200, 38400, 57600, 115200].map((b) => ({
                  value: b,
                  label: String(b),
                }))}
                onChange={(val) => onChange('baudRate', Number(val))}
                ariaLabel="Communication Speed (Baud Rate)"
              />
            </FormField>

            <FormField label="Data Bits">
              <SearchableSelect
                value={state.dataBits}
                options={[
                  { value: 8, label: '8' },
                  { value: 7, label: '7' },
                ]}
                onChange={(val) => onChange('dataBits', Number(val))}
                ariaLabel="Data Bits"
              />
            </FormField>

            <FormField label="Parity Check">
              <SearchableSelect
                value={state.parity}
                options={[
                  { value: 'NONE', label: 'None' },
                  { value: 'EVEN', label: 'Even' },
                  { value: 'ODD', label: 'Odd' },
                ]}
                onChange={(val) => onChange('parity', val)}
                ariaLabel="Parity Check"
              />
            </FormField>

            <FormField label="Stop Bits">
              <SearchableSelect
                value={state.stopBits}
                options={[
                  { value: 1, label: '1' },
                  { value: 2, label: '2' },
                ]}
                onChange={(val) => onChange('stopBits', Number(val))}
                ariaLabel="Stop Bits"
              />
            </FormField>

            <FormField label="Connection Timeout (Seconds)">
              <input
                type="number"
                step="0.5"
                value={state.connectTimeout}
                onChange={(e) => onChange('connectTimeout', Number(e.target.value))}
                className={inputCls}
              />
            </FormField>

            <FormField label="Response Timeout (Seconds)">
              <input
                type="number"
                step="0.5"
                value={state.responseTimeout}
                onChange={(e) => onChange('responseTimeout', Number(e.target.value))}
                className={inputCls}
              />
            </FormField>
          </div>

          <div>
            <button
              type="button"
              disabled={savingGateway}
              onClick={onSaveGateway}
              className="px-4 py-2 text-sm font-medium bg-ems-primary hover:bg-ems-primary-hover text-white rounded-md disabled:opacity-50 transition-colors"
            >
              {savingGateway ? 'Saving...' : 'Save Gateway Endpoint'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
