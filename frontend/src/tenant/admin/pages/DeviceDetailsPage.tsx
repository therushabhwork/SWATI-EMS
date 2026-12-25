import { FormEvent, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QualityBadge } from '../../../shared/components/monitoring/QualityBadge';
import { StatusBadge } from '../../../shared/components/monitoring/StatusBadge';
import { apiClient } from '../../../shared/services/apiClient';

type TabKey = 'overview' | 'acquisition' | 'measurements';

export function DeviceDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<TabKey>('overview');
  const [device, setDevice] = useState<any>(null);
  const [readings, setReadings] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  // Acquisition Config state
  const [acqEnabled, setAcqEnabled] = useState(true);
  const [maxRetries, setMaxRetries] = useState(3);
  const [retryDelay, setRetryDelay] = useState(1.0);
  const [reconnDelay, setReconnDelay] = useState(10.0);
  const [staleThreshold, setStaleThreshold] = useState(60);
  const [commQualityVal, setCommQualityVal] = useState(true);

  // Measurement Config state
  const [minExpected, setMinExpected] = useState<string>('');
  const [maxExpected, setMaxExpected] = useState<string>('');
  const [outOfRangeVal, setOutOfRangeVal] = useState(false);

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
    if (tab === 'measurements' && id) {
      apiClient.get(`/tenant/admin/readings?device_id=${id}&limit=25`).then((res) => setReadings(res.data)).catch(() => {});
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
    return <div className="p-4 text-sm text-ems-muted">Loading device details...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="bg-ems-panel border border-ems-border rounded p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-lg font-semibold">{device.name}</h1>
            <StatusBadge status={device.acquisition_status} />
            <StatusBadge status={device.connection_status} />
          </div>
          <p className="text-xs text-ems-muted mt-1">
            Code: {device.code} | Site: {device.site || '—'} | Slave ID: {device.slave_id} | Profile: {device.meter_profile || '—'}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to={`/tenant/admin/devices/${id}/registers`} className="px-3 py-1.5 text-xs border border-ems-border rounded hover:bg-gray-50 font-medium">
            Register Mappings
          </Link>
        </div>
      </div>

      <div className="flex gap-2 border-b border-ems-border">
        {(['overview', 'acquisition', 'measurements'] as TabKey[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3 py-2 text-sm font-medium capitalize border-b-2 ${
              tab === t ? 'border-ems-primary text-ems-primary' : 'border-transparent text-ems-muted hover:text-ems-text'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {msg && <div className="p-2.5 text-xs bg-green-50 border border-green-200 text-ems-success rounded">{msg}</div>}

      {tab === 'overview' && (
        <div className="bg-ems-panel border border-ems-border rounded p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div><span className="text-ems-muted">Serial Number:</span> {device.serial_number || '—'}</div>
          <div><span className="text-ems-muted">Installation Date:</span> {device.installation_date || '—'}</div>
          <div><span className="text-ems-muted">Device Status:</span> {device.device_status}</div>
          <div><span className="text-ems-muted">Polling Interval:</span> {device.polling_interval_sec}s</div>
          <div className="sm:col-span-2"><span className="text-ems-muted">Description:</span> {device.description || '—'}</div>
        </div>
      )}

      {tab === 'acquisition' && (
        <form onSubmit={handleSaveAcqConfig} className="bg-ems-panel border border-ems-border rounded p-4 space-y-4">
          <h2 className="text-sm font-semibold">Acquisition Configuration</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={acqEnabled} onChange={(e) => setAcqEnabled(e.target.checked)} />
              <span>Acquisition Enabled</span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={commQualityVal} onChange={(e) => setCommQualityVal(e.target.checked)} />
              <span>Communication Quality Validation</span>
            </label>
            <div>
              <label className="block text-xs font-medium mb-1">Max Retry Attempts</label>
              <input type="number" min={0} max={20} value={maxRetries} onChange={(e) => setMaxRetries(Number(e.target.value))} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Retry Delay (sec)</label>
              <input type="number" step="0.1" value={retryDelay} onChange={(e) => setRetryDelay(Number(e.target.value))} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Reconnection Delay (sec)</label>
              <input type="number" step="0.5" value={reconnDelay} onChange={(e) => setReconnDelay(Number(e.target.value))} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Stale Data Threshold (sec)</label>
              <input type="number" min={5} value={staleThreshold} onChange={(e) => setStaleThreshold(Number(e.target.value))} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" />
            </div>
          </div>
          <button type="submit" className="px-4 py-1.5 bg-ems-primary text-white text-sm font-medium rounded">
            Save Acquisition Config
          </button>
        </form>
      )}

      {tab === 'measurements' && (
        <div className="space-y-4">
          <div className="bg-ems-panel border border-ems-border rounded p-4 space-y-3">
            <h2 className="text-sm font-semibold">Measurement Configuration</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
              <div>
                <label className="block text-xs font-medium mb-1">Minimum Expected Value</label>
                <input type="number" step="0.01" value={minExpected} onChange={(e) => setMinExpected(e.target.value)} placeholder="e.g. 200" className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Maximum Expected Value</label>
                <input type="number" step="0.01" value={maxExpected} onChange={(e) => setMaxExpected(e.target.value)} placeholder="e.g. 260" className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" />
              </div>
              <label className="flex items-center gap-2 text-sm mt-4">
                <input type="checkbox" checked={outOfRangeVal} onChange={(e) => setOutOfRangeVal(e.target.checked)} />
                <span>Out-of-Range Validation</span>
              </label>
            </div>
          </div>

          <div className="bg-ems-panel border border-ems-border rounded overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 border-b border-ems-border text-xs text-ems-muted">
                <tr>
                  <th className="px-4 py-2.5">Parameter</th>
                  <th className="px-4 py-2.5">Value</th>
                  <th className="px-4 py-2.5">Quality</th>
                  <th className="px-4 py-2.5">Measurement Timestamp (UTC)</th>
                </tr>
              </thead>
              <tbody>
                {readings.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-ems-muted">No measurements recorded yet.</td>
                  </tr>
                ) : (
                  readings.map((r) => (
                    <tr key={`${r.id}-${r.measured_at}`} className="border-b border-ems-border last:border-0">
                      <td className="px-4 py-2.5 font-medium">{r.parameter_code}</td>
                      <td className="px-4 py-2.5">{r.value} {r.unit}</td>
                      <td className="px-4 py-2.5"><QualityBadge quality={r.quality} /></td>
                      <td className="px-4 py-2.5 text-xs">{r.measured_at}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
