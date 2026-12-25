import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../../../shared/services/apiClient';

export function DeviceCreatePage() {
  const navigate = useNavigate();
  const [catalog, setCatalog] = useState<{ manufacturers: any[]; models: any[] }>({ manufacturers: [], models: [] });
  const [endpoints, setEndpoints] = useState<any[]>([]);
  const [showNewEndpoint, setShowNewEndpoint] = useState(false);
  const [error, setError] = useState('');

  // Endpoint quick-create
  const [epName, setEpName] = useState('Main RS485 Gateway');
  const [epProtocol, setEpProtocol] = useState('RTU_OVER_TCP');
  const [epHost, setEpHost] = useState('192.168.1.100');
  const [epPort, setEpPort] = useState(502);
  const [serialPort, setSerialPort] = useState('/dev/ttyUSB0');
  const [baudRate, setBaudRate] = useState(9600);
  const [dataBits, setDataBits] = useState(8);
  const [parity, setParity] = useState('NONE');
  const [stopBits, setStopBits] = useState(1);
  const [connectTimeout, setConnectTimeout] = useState(5.0);
  const [responseTimeout, setResponseTimeout] = useState(3.0);

  // Device fields
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [manufacturerId, setManufacturerId] = useState('');
  const [modelId, setModelId] = useState('');
  const [endpointId, setEndpointId] = useState('');
  const [slaveId, setSlaveId] = useState(1);
  const [pollingInterval, setPollingInterval] = useState(10);
  const [site, setSite] = useState('Main Factory');
  const [serialNumber, setSerialNumber] = useState('');
  const [meterProfile, setMeterProfile] = useState('ABB M1M 12');
  const [installationDate, setInstallationDate] = useState('');
  const [deviceStatus, setDeviceStatus] = useState('Active');
  const [description, setDescription] = useState('');
  const [retryCount, setRetryCount] = useState(3);
  const [reconnectionInterval, setReconnectionInterval] = useState(10);

  const loadData = async () => {
    const [catRes, epRes] = await Promise.all([
      apiClient.get('/tenant/admin/catalog'),
      apiClient.get('/tenant/admin/endpoints'),
    ]);
    setCatalog(catRes.data);
    setEndpoints(epRes.data);
    if (catRes.data.manufacturers.length > 0 && !manufacturerId) {
      setManufacturerId(catRes.data.manufacturers[0].id);
    }
    if (catRes.data.models.length > 0 && !modelId) {
      setModelId(catRes.data.models[0].id);
    }
    if (epRes.data.length > 0 && !endpointId) {
      setEndpointId(epRes.data[0].id);
    }
  };

  useEffect(() => {
    loadData().catch(() => {});
  }, []);

  const handleCreateEndpoint = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiClient.post('/tenant/admin/endpoints', {
        name: epName,
        protocol: epProtocol,
        host: epHost,
        port: Number(epPort),
        serial_port: epProtocol === 'MODBUS_RTU_RS485' ? serialPort : null,
        baud_rate: Number(baudRate),
        data_bits: Number(dataBits),
        parity,
        stop_bits: Number(stopBits),
        connect_timeout_sec: Number(connectTimeout),
        response_timeout_sec: Number(responseTimeout),
      });
      await loadData();
      setEndpointId(res.data.id);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to create gateway endpoint');
    }
  };

  const handleCreateDevice = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiClient.post('/tenant/admin/devices', {
        code,
        name,
        manufacturer_id: manufacturerId,
        device_model_id: modelId,
        endpoint_id: endpointId,
        slave_id: Number(slaveId),
        polling_interval_sec: Number(pollingInterval),
        is_enabled: deviceStatus === 'Active',
        site: site || null,
        serial_number: serialNumber || null,
        meter_profile: meterProfile || null,
        installation_date: installationDate || null,
        device_status: deviceStatus,
        description: description || null,
        retry_count: Number(retryCount),
        reconnection_interval_sec: Number(reconnectionInterval),
      });
      navigate('/tenant/admin/devices');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to create device');
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-lg font-semibold">Add Device & Gateway</h1>
      {error && <div className="p-2.5 text-sm bg-red-50 border border-red-200 text-ems-danger rounded">{error}</div>}

      <div className="bg-ems-panel border border-ems-border rounded p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">1. Saved Communication Converter</h2>
          <button
            type="button"
            onClick={() => setShowNewEndpoint((v) => !v)}
            className="px-2.5 py-1 text-xs border border-ems-border rounded hover:bg-gray-50 font-medium"
          >
            {showNewEndpoint ? 'Hide New Converter' : '+ Add New Converter'}
          </button>
        </div>
        {showNewEndpoint && (
          <form onSubmit={handleCreateEndpoint} className="space-y-3 pt-2 border-t border-ems-border">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input value={epName} onChange={(e) => setEpName(e.target.value)} placeholder="Gateway Name" className="px-3 py-1.5 text-sm border border-ems-border rounded" required />
          <select value={epProtocol} onChange={(e) => setEpProtocol(e.target.value)} className="px-3 py-1.5 text-sm border border-ems-border rounded">
            <option value="RTU_OVER_TCP">RTU over TCP</option>
            <option value="MODBUS_TCP">Modbus TCP</option>
            <option value="MODBUS_RTU_RS485">Modbus RTU RS485</option>
          </select>
          <input value={epHost} onChange={(e) => setEpHost(e.target.value)} placeholder="IP Address" className="px-3 py-1.5 text-sm border border-ems-border rounded" required />
          <input type="number" value={epPort} onChange={(e) => setEpPort(Number(e.target.value))} placeholder="Port" className="px-3 py-1.5 text-sm border border-ems-border rounded" required />
        </div>
        {epProtocol === 'MODBUS_RTU_RS485' && (
          <div>
            <label className="block text-xs text-ems-muted mb-1">Serial Port (Direct RS485)</label>
            <input
              value={serialPort}
              onChange={(e) => setSerialPort(e.target.value)}
              placeholder="/dev/ttyUSB0 or COM3"
              className="w-full sm:w-64 px-3 py-1.5 text-sm border border-ems-border rounded"
              required
            />
          </div>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
          <div>
            <label className="block text-xs text-ems-muted mb-1">Baud Rate</label>
            <select value={baudRate} onChange={(e) => setBaudRate(Number(e.target.value))} className="w-full px-2 py-1.5 text-sm border border-ems-border rounded">
              <option value={9600}>9600</option>
              <option value={19200}>19200</option>
              <option value={38400}>38400</option>
              <option value={115200}>115200</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-ems-muted mb-1">Data Bits</label>
            <select value={dataBits} onChange={(e) => setDataBits(Number(e.target.value))} className="w-full px-2 py-1.5 text-sm border border-ems-border rounded">
              <option value={8}>8</option>
              <option value={7}>7</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-ems-muted mb-1">Parity</label>
            <select value={parity} onChange={(e) => setParity(e.target.value)} className="w-full px-2 py-1.5 text-sm border border-ems-border rounded">
              <option value="NONE">NONE</option>
              <option value="EVEN">EVEN</option>
              <option value="ODD">ODD</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-ems-muted mb-1">Stop Bits</label>
            <select value={stopBits} onChange={(e) => setStopBits(Number(e.target.value))} className="w-full px-2 py-1.5 text-sm border border-ems-border rounded">
              <option value={1}>1</option>
              <option value={2}>2</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-ems-muted mb-1">Conn Timeout (s)</label>
            <input type="number" step="0.5" value={connectTimeout} onChange={(e) => setConnectTimeout(Number(e.target.value))} className="w-full px-2 py-1.5 text-sm border border-ems-border rounded" />
          </div>
          <div>
            <label className="block text-xs text-ems-muted mb-1">Resp Timeout (s)</label>
            <input type="number" step="0.5" value={responseTimeout} onChange={(e) => setResponseTimeout(Number(e.target.value))} className="w-full px-2 py-1.5 text-sm border border-ems-border rounded" />
          </div>
        </div>
        <button type="submit" className="px-3 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 border border-ems-border rounded font-medium">
          Save Gateway Endpoint
        </button>
          </form>
        )}
      </div>

      <form onSubmit={handleCreateDevice} className="bg-ems-panel border border-ems-border rounded p-4 space-y-4">
        <h2 className="text-sm font-semibold">2. Meter Details</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Device Code</label>
            <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="MTR-001" className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Device Name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Main Incomer ABB M1M 12" className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Manufacturer</label>
            <select value={manufacturerId} onChange={(e) => setManufacturerId(e.target.value)} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" required>
              {catalog.manufacturers.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Model</label>
            <select value={modelId} onChange={(e) => setModelId(e.target.value)} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" required>
              {catalog.models.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Gateway Endpoint</label>
            <select value={endpointId} onChange={(e) => setEndpointId(e.target.value)} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" required>
              {endpoints.map((ep) => (
                <option key={ep.id} value={ep.id}>{ep.name} ({ep.host}:{ep.port})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium mb-1">Slave ID</label>
              <input type="number" min={1} max={247} value={slaveId} onChange={(e) => setSlaveId(Number(e.target.value))} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" required />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Polling (sec)</label>
              <input type="number" min={1} max={3600} value={pollingInterval} onChange={(e) => setPollingInterval(Number(e.target.value))} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" required />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Site</label>
            <select value={site} onChange={(e) => setSite(e.target.value)} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded">
              <option value="Main Factory">Main Factory</option>
              <option value="Substation A">Substation A</option>
              <option value="Utility Block">Utility Block</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Serial Number</label>
            <input value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} placeholder="SN-123456" className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Meter Profile</label>
            <select value={meterProfile} onChange={(e) => setMeterProfile(e.target.value)} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded">
              <option value="ABB M1M 12">ABB M1M 12</option>
              <option value="Schneider EM6400H">Schneider EM6400H</option>
              <option value="L&T WL-4415">L&T WL-4415</option>
              <option value="Secure Elite">Secure Elite</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium mb-1">Installation Date</label>
              <input type="date" value={installationDate} onChange={(e) => setInstallationDate(e.target.value)} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Device Status</label>
              <select value={deviceStatus} onChange={(e) => setDeviceStatus(e.target.value)} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded">
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Device Description</label>
          <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional notes about meter location or panel" className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" />
        </div>
        <div className="border-t border-ems-border pt-3">
          <h3 className="text-xs font-semibold text-ems-text mb-2">3. Communication Retry Configuration</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Retry Count</label>
              <input type="number" min={0} max={20} value={retryCount} onChange={(e) => setRetryCount(Number(e.target.value))} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" />
              <p className="text-xs text-ems-muted mt-0.5">Number of retries before marking request failed.</p>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Reconnection Interval (sec)</label>
              <input type="number" min={1} max={300} value={reconnectionInterval} onChange={(e) => setReconnectionInterval(Number(e.target.value))} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" />
              <p className="text-xs text-ems-muted mt-0.5">Wait time before reconnecting after a dropped link.</p>
            </div>
          </div>
        </div>
        <button type="submit" className="px-4 py-2 bg-ems-primary hover:bg-ems-primary-hover text-white text-sm font-medium rounded">
          Register Device
        </button>
      </form>
    </div>
  );
}
