import { FormEvent, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FormField } from '../../../shared/components/forms/FormField';
import { StatusText } from '../../../shared/components/ui/StatusText';
import { apiClient } from '../../../shared/services/apiClient';
import { DeviceHeader } from '../devices/components/details/DeviceHeader';
import { DeviceTabKey, DeviceTabs } from '../devices/components/details/DeviceTabs';
import { OverviewTab } from '../devices/components/details/OverviewTab';

const inputCls =
  'w-full px-3 py-1.5 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary';

export function DeviceDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<DeviceTabKey>('overview');
  const [device, setDevice] = useState<any>(null);
  const [readings, setReadings] = useState<any[]>([]);
  const [registers, setRegisters] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  const [searchParam, setSearchParam] = useState('');

  // Acquisition Config state
  const [acqEnabled, setAcqEnabled] = useState(true);
  const [maxRetries, setMaxRetries] = useState(3);
  const [retryDelay, setRetryDelay] = useState(1.0);
  const [reconnDelay, setReconnDelay] = useState(10.0);
  const [staleThreshold, setStaleThreshold] = useState(60);
  const [commQualityVal, setCommQualityVal] = useState(true);

  const loadDevice = () => {
    if (!id) return;
    apiClient.get(`/tenant/admin/devices/${id}`).then((res) => {
      const d = res.data;
      setDevice(d);
      setAcqEnabled(d.acquisition_enabled ?? true);
      setMaxRetries(d.max_retry_attempts ?? 3);
      setRetryDelay(d.retry_delay_sec ?? 1.0);
      setReconnDelay(d.reconnection_delay_sec ?? 10.0);
      setStaleThreshold(d.stale_data_threshold_sec ?? 60);
      setCommQualityVal(d.comm_quality_validation ?? true);
    });
  };

  useEffect(() => {
    loadDevice();
  }, [id]);

  useEffect(() => {
    if (!id) return;
    if (tab === 'measurements') {
      apiClient
        .get(`/tenant/admin/readings?device_id=${id}&limit=25`)
        .then((res) => setReadings(res.data))
        .catch(() => {});
    } else if (tab === 'registers') {
      apiClient
        .get(`/tenant/admin/devices/${id}/registers`)
        .then((res) => setRegisters(res.data))
        .catch(() => {});
    }
  }, [tab, id]);

  const handleSaveAcqConfig = async (e: FormEvent) => {
    e.preventDefault();
    setMsg('');
    await apiClient.put(`/tenant/admin/devices/${id}/acquisition-config`, {
      acquisition_enabled: acqEnabled,
      max_retry_attempts: Number(maxRetries),
      retry_delay_sec: Number(retryDelay),
      reconnection_delay_sec: Number(reconnDelay),
      stale_data_threshold_sec: Number(staleThreshold),
      comm_quality_validation: commQualityVal,
    });
    setMsg('Acquisition configuration saved.');
    loadDevice();
  };

  if (!device) {
    return <div className="py-8 text-sm text-ems-muted">Loading device details...</div>;
  }

  const filteredReadings = readings.filter(
    (r) =>
      !searchParam.trim() ||
      (r.parameter_code || '').toLowerCase().includes(searchParam.toLowerCase()) ||
      (r.parameter_name || '').toLowerCase().includes(searchParam.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <DeviceHeader device={device} canEdit />
      <DeviceTabs activeTab={tab} onChange={setTab} />

      {msg && (
        <div className="p-3 text-xs bg-ems-primary-light border border-ems-primary/30 text-ems-primary rounded-md">
          {msg}
        </div>
      )}

      {tab === 'overview' && (
        <OverviewTab
          device={device}
          onUpdateField={async (field, value) => {
            await apiClient.patch(`/tenant/admin/devices/${id}`, { [field]: value });
            loadDevice();
          }}
        />
      )}

      {tab === 'acquisition' && (
        <form onSubmit={handleSaveAcqConfig} className="space-y-5 pt-4">
          <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
            Acquisition Configuration
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <FormField label="Max Retry Attempts">
              <input
                type="number"
                value={maxRetries}
                onChange={(e) => setMaxRetries(Number(e.target.value))}
                className={inputCls}
              />
            </FormField>
            <FormField label="Retry Delay (s)">
              <input
                type="number"
                step="0.5"
                value={retryDelay}
                onChange={(e) => setRetryDelay(Number(e.target.value))}
                className={inputCls}
              />
            </FormField>
            <FormField label="Reconnection Interval (s)">
              <input
                type="number"
                step="0.5"
                value={reconnDelay}
                onChange={(e) => setReconnDelay(Number(e.target.value))}
                className={inputCls}
              />
            </FormField>
            <FormField label="Stale Data Threshold (s)">
              <input
                type="number"
                value={staleThreshold}
                onChange={(e) => setStaleThreshold(Number(e.target.value))}
                className={inputCls}
              />
            </FormField>
            <div className="flex items-end gap-4 pb-1.5">
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={acqEnabled}
                  onChange={(e) => setAcqEnabled(e.target.checked)}
                  className="accent-ems-primary"
                />
                Acquisition Enabled
              </label>
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={commQualityVal}
                  onChange={(e) => setCommQualityVal(e.target.checked)}
                  className="accent-ems-primary"
                />
                Quality Validation
              </label>
            </div>
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium bg-ems-primary hover:bg-ems-primary-hover text-white rounded-md transition-colors"
          >
            Save Acquisition Configuration
          </button>
        </form>
      )}

      {tab === 'measurements' && (
        <div className="space-y-4 pt-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
              Latest Measurements
            </div>
            <input
              type="text"
              value={searchParam}
              onChange={(e) => setSearchParam(e.target.value)}
              placeholder="Search parameters..."
              className="px-3 py-1.5 text-xs bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary"
            />
          </div>
          <div className="overflow-x-auto border border-ems-border rounded-md">
            <table className="w-full text-xs text-left">
              <thead className="bg-ems-bg/60 border-b border-ems-border text-ems-muted">
                <tr>
                  <th className="px-3 py-2">Parameter</th>
                  <th className="px-3 py-2">Value</th>
                  <th className="px-3 py-2">Unit</th>
                  <th className="px-3 py-2">Last Updated</th>
                </tr>
              </thead>
              <tbody>
                {filteredReadings.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-ems-muted">
                      No measurements available.
                    </td>
                  </tr>
                ) : (
                  filteredReadings.map((r, i) => (
                    <tr key={r.id || i} className="border-b border-ems-border last:border-0">
                      <td className="px-3 py-2 font-medium">{r.parameter_name || r.parameter_code}</td>
                      <td className="px-3 py-2">{r.value ?? '—'}</td>
                      <td className="px-3 py-2">{r.unit || '—'}</td>
                      <td className="px-3 py-2">{r.timestamp || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'registers' && (
        <div className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
              Register Mappings ({registers.length})
            </div>
            <Link
              to={`/tenant/admin/devices/view/registers?deviceId=${id}`}
              state={{ deviceId: id, deviceName: device.name }}
              className="px-3 py-1.5 text-xs font-medium bg-ems-primary hover:bg-ems-primary-hover text-white rounded-md"
            >
              Manage Registers
            </Link>
          </div>
          <div className="overflow-x-auto border border-ems-border rounded-md">
            <table className="w-full text-xs text-left">
              <thead className="bg-ems-bg/60 border-b border-ems-border text-ems-muted">
                <tr>
                  <th className="px-3 py-2">Parameter</th>
                  <th className="px-3 py-2">FC</th>
                  <th className="px-3 py-2">Address</th>
                  <th className="px-3 py-2">Data Type</th>
                  <th className="px-3 py-2">Unit</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {registers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-6 text-center text-ems-muted">
                      No register mappings configured.
                    </td>
                  </tr>
                ) : (
                  registers.map((reg) => (
                    <tr key={reg.id} className="border-b border-ems-border last:border-0">
                      <td className="px-3 py-2 font-medium">{reg.parameter_name || reg.parameter_code}</td>
                      <td className="px-3 py-2">{String(reg.function_code).padStart(2, '0')}</td>
                      <td className="px-3 py-2">{reg.address}</td>
                      <td className="px-3 py-2">{reg.data_type}</td>
                      <td className="px-3 py-2">{reg.unit || '—'}</td>
                      <td className="px-3 py-2">
                        <StatusText status={reg.is_enabled ? 'RUNNING' : 'STOPPED'} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'gateway' && (
        <div className="space-y-4 pt-4 text-sm">
          <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
            Gateway & Communication Configuration
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-y-2.5 gap-x-8">
            <div><span className="text-ems-muted">Gateway Name:</span> {device.endpoint_name || '—'}</div>
            <div><span className="text-ems-muted">Connection Type:</span> {device.protocol || '—'}</div>
            <div><span className="text-ems-muted">IP Address:</span> {device.host || '—'}</div>
            <div><span className="text-ems-muted">Port:</span> {device.port || '—'}</div>
            <div><span className="text-ems-muted">Slave ID:</span> {device.slave_id}</div>
            <div><span className="text-ems-muted">Connection Timeout:</span> {device.connect_timeout_sec ?? '—'}</div>
          </div>
        </div>
      )}

      {tab === 'activity' && (
        <div className="py-8 text-center text-xs text-ems-muted border border-dashed border-ems-border rounded-md mt-4">
          No recent device activity logs recorded.
        </div>
      )}
    </div>
  );
}
