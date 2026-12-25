import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../../shared/services/apiClient';

interface DeviceItem {
  id: string;
  code: string;
  name: string;
  slave_id: number;
  polling_interval_sec: number;
  connection_status: string;
  acquisition_status: string;
  last_error: string | null;
}

export function DevicesPage() {
  const [devices, setDevices] = useState<DeviceItem[]>([]);
  const [message, setMessage] = useState('');

  const loadDevices = () => {
    apiClient.get('/tenant/admin/devices').then((res) => setDevices(res.data)).catch(() => {});
  };

  useEffect(() => {
    loadDevices();
  }, []);

  const handleAction = async (id: string, action: 'test-connection' | 'start' | 'stop') => {
    setMessage('');
    try {
      const res = await apiClient.post(`/tenant/admin/devices/${id}/${action}`);
      setMessage(`${action}: ${JSON.stringify(res.data)}`);
      loadDevices();
    } catch (err: any) {
      setMessage(err.response?.data?.detail || `Failed to ${action}`);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Devices</h1>
        <Link
          to="/tenant/admin/devices/create"
          className="px-3 py-1.5 bg-ems-primary hover:bg-ems-primary-hover text-white text-sm font-medium rounded"
        >
          Add Device
        </Link>
      </div>

      {message && (
        <div className="p-2.5 text-xs bg-blue-50 border border-blue-200 text-ems-primary rounded">{message}</div>
      )}

      <div className="bg-ems-panel border border-ems-border rounded overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b border-ems-border text-xs text-ems-muted">
            <tr>
              <th className="px-4 py-2.5">Code</th>
              <th className="px-4 py-2.5">Name</th>
              <th className="px-4 py-2.5">Slave ID</th>
              <th className="px-4 py-2.5">Interval</th>
              <th className="px-4 py-2.5">Connection</th>
              <th className="px-4 py-2.5">Acquisition</th>
              <th className="px-4 py-2.5">Actions</th>
            </tr>
          </thead>
          <tbody>
            {devices.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-ems-muted text-sm">
                  No devices registered yet. Click "Add Device" to register your first meter.
                </td>
              </tr>
            ) : (
              devices.map((d) => (
                <tr key={d.id} className="border-b border-ems-border last:border-0">
                  <td className="px-4 py-2.5 font-medium">{d.code}</td>
                  <td className="px-4 py-2.5">{d.name}</td>
                  <td className="px-4 py-2.5">{d.slave_id}</td>
                  <td className="px-4 py-2.5">{d.polling_interval_sec}s</td>
                  <td className="px-4 py-2.5">
                    <span className={`px-2 py-0.5 text-xs rounded ${d.connection_status === 'CONNECTED' ? 'bg-green-50 text-ems-success' : 'bg-red-50 text-ems-danger'}`}>
                      {d.connection_status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className={`px-2 py-0.5 text-xs rounded ${d.acquisition_status === 'RUNNING' ? 'bg-blue-50 text-ems-primary' : 'bg-gray-100 text-ems-muted'}`}>
                      {d.acquisition_status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 space-x-2">
                    <Link
                      to={`/tenant/admin/devices/${d.id}`}
                      className="px-2 py-1 text-xs border border-ems-border rounded hover:bg-gray-50 inline-block"
                    >
                      Details
                    </Link>
                    <Link
                      to={`/tenant/admin/devices/${d.id}/registers`}
                      className="px-2 py-1 text-xs border border-ems-border rounded hover:bg-gray-50 inline-block"
                    >
                      Registers
                    </Link>
                    <button
                      onClick={() => handleAction(d.id, 'test-connection')}
                      className="px-2 py-1 text-xs border border-ems-border rounded hover:bg-gray-50"
                    >
                      Test
                    </button>
                    {d.acquisition_status === 'RUNNING' ? (
                      <button
                        onClick={() => handleAction(d.id, 'stop')}
                        className="px-2 py-1 text-xs border border-red-200 text-ems-danger rounded hover:bg-red-50"
                      >
                        Stop
                      </button>
                    ) : (
                      <button
                        onClick={() => handleAction(d.id, 'start')}
                        className="px-2 py-1 text-xs border border-green-200 text-ems-success rounded hover:bg-green-50"
                      >
                        Start
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
