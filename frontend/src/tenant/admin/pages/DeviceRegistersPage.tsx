import { FormEvent, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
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

export function DeviceRegistersPage() {
  const { id } = useParams<{ id: string }>();
  const [mappings, setMappings] = useState<any[]>([]);
  const [parameterCode, setParameterCode] = useState('V_L1');
  const [parameterName, setParameterName] = useState('Phase L1 Voltage');
  const [category, setCategory] = useState('Voltage');
  const [description, setDescription] = useState('');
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
  const [minValidValue, setMinValidValue] = useState<string>('');
  const [maxValidValue, setMaxValidValue] = useState<string>('');
  const [unit, setUnit] = useState('V');
  const [isEnabled, setIsEnabled] = useState(true);
  const [pollingOverride, setPollingOverride] = useState<string>('');
  const [testResult, setTestResult] = useState<string>('');
  const [scanLength, setScanLength] = useState(20);
  const [scanResult, setScanResult] = useState<{ protocol_address: number; values: number[]; response_time_ms: number } | null>(null);
  const [error, setError] = useState<string>('');

  const loadMappings = () => {
    if (!id) return;
    apiClient.get(`/tenant/admin/devices/${id}/registers`).then((res) => setMappings(res.data)).catch(() => {});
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

  const handleScanBlock = async () => {
    setError('');
    setScanResult(null);
    try {
      const res = await apiClient.post(`/tenant/admin/devices/${id}/scan-block`, {
        address: Number(address),
        address_format: addressFormat,
        length: Number(scanLength),
        function_code: Number(functionCode),
      });
      setScanResult(res.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Block scan failed');
    }
  };

  const handleTestRegister = async () => {
    setError('');
    setTestResult('');
    try {
      const res = await apiClient.post(`/tenant/admin/devices/${id}/test-register`, {
        address: Number(address),
        address_format: addressFormat,
        count: Number(count),
        function_code: Number(functionCode),
        data_type: dataType,
        byte_order: byteOrder,
        word_order: wordOrder,
        scaling_factor: Number(scalingMultiplier),
        scaling_divisor: Number(scalingDivisor),
      });
      setTestResult(
        `Addr ${res.data.protocol_address} | Raw: [${res.data.raw_registers.join(', ')}] → Decoded: ${res.data.decoded_value} ${unit} (${res.data.response_time_ms} ms)`
      );
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Register test failed');
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiClient.post(`/tenant/admin/devices/${id}/registers`, {
        parameter_code: parameterCode,
        parameter_name: parameterName || null,
        category,
        description: description || null,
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
        min_valid_value: minValidValue === '' ? null : Number(minValidValue),
        max_valid_value: maxValidValue === '' ? null : Number(maxValidValue),
        unit,
        is_enabled: isEnabled,
        polling_interval_override_sec: pollingOverride === '' ? null : Number(pollingOverride),
      });
      loadMappings();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to save register mapping');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <h1 className="text-lg font-semibold">Device Register Mapping</h1>
      {error && <div className="p-2.5 text-sm bg-red-50 border border-red-200 text-ems-danger rounded">{error}</div>}
      {testResult && <div className="p-2.5 text-sm bg-green-50 border border-green-200 text-ems-success rounded">{testResult}</div>}

      <div className="bg-ems-panel border border-ems-border rounded p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">ModScan32 Block Scanner</h2>
          <div className="flex items-center gap-2">
            <label className="text-xs text-ems-muted">Length (1–125):</label>
            <input
              type="number"
              min={1}
              max={125}
              value={scanLength}
              onChange={(e) => setScanLength(Number(e.target.value))}
              className="w-20 px-2 py-1 text-sm border border-ems-border rounded"
            />
            <button
              type="button"
              onClick={handleScanBlock}
              className="px-3 py-1 text-xs bg-ems-primary text-white rounded font-medium"
            >
              Scan Block
            </button>
          </div>
        </div>
        {scanResult && (
          <div className="space-y-2">
            <div className="text-xs text-ems-muted">
              Response in {scanResult.response_time_ms} ms (starting at protocol address {scanResult.protocol_address})
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 font-mono text-xs bg-gray-50 p-2 rounded border border-ems-border max-h-48 overflow-y-auto">
              {scanResult.values.map((val, idx) => (
                <div key={idx} className="px-1.5 py-0.5">
                  {String(scanResult.protocol_address + idx).padStart(5, '0')}: &lt;{val}&gt;
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div className="bg-ems-panel border border-ems-border rounded p-4 space-y-3">
          <h2 className="text-sm font-semibold">1. Parameter Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Parameter Code</label>
              <input required value={parameterCode} onChange={(e) => setParameterCode(e.target.value)} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Parameter Name</label>
              <input value={parameterName} onChange={(e) => setParameterName(e.target.value)} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded">
                <option value="Voltage">Voltage</option>
                <option value="Current">Current</option>
                <option value="Power">Power</option>
                <option value="Energy">Energy</option>
                <option value="Frequency">Frequency</option>
                <option value="Power Factor">Power Factor</option>
                <option value="Temperature">Temperature</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Unit</label>
              <input value={unit} onChange={(e) => setUnit(e.target.value)} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" />
          </div>
        </div>

        <div className="bg-ems-panel border border-ems-border rounded p-4 space-y-3">
          <h2 className="text-sm font-semibold">2. Modbus Configuration</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Function Code</label>
              <select value={functionCode} onChange={(e) => setFunctionCode(Number(e.target.value))} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded">
                <option value={1}>01 - Coil Status</option>
                <option value={2}>02 - Input Status</option>
                <option value={3}>03 - Holding Register</option>
                <option value={4}>04 - Input Register</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Address Format</label>
              <select value={addressFormat} onChange={(e) => setAddressFormat(e.target.value)} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded">
                <option value="ZERO_BASED">0-Based (Protocol)</option>
                <option value="ONE_BASED">1-Based (ModScan)</option>
                <option value="MODBUS_REF">Modbus Ref (40001)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Register Address</label>
              <input type="number" min={0} max={65536} value={address} onChange={(e) => setAddress(Number(e.target.value))} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" required />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Register Length</label>
              <input type="number" min={1} max={125} value={count} onChange={(e) => setCount(Number(e.target.value))} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" required />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Data Type</label>
              <select value={dataType} onChange={(e) => handleDataTypeChange(e.target.value)} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded">
                <option value="BOOL">BOOL (1 bit)</option>
                <option value="INT16">INT16</option>
                <option value="UINT16">UINT16</option>
                <option value="INT32">INT32</option>
                <option value="UINT32">UINT32</option>
                <option value="FLOAT32">FLOAT32</option>
                <option value="INT64">INT64</option>
                <option value="UINT64">UINT64</option>
                <option value="FLOAT64">FLOAT64</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Byte Order</label>
              <select value={byteOrder} onChange={(e) => setByteOrder(e.target.value)} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded">
                <option value="BIG">BIG</option>
                <option value="LITTLE">LITTLE</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Word Order</label>
              <select value={wordOrder} onChange={(e) => setWordOrder(e.target.value)} className="w-full px-3 py-1.5 text-sm border border-ems-border rounded">
                <option value="BIG">BIG (AB CD)</option>
                <option value="LITTLE">LITTLE (CD AB)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="bg-ems-panel border border-ems-border rounded p-4 space-y-3">
          <h2 className="text-sm font-semibold">3. Engineering Conversion</h2>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Multiplier</label>
              <input type="number" step="0.0001" value={scalingMultiplier} onChange={(e) => setScalingMultiplier(Number(e.target.value))} className="w-full px-2 py-1.5 text-sm border border-ems-border rounded" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Divisor</label>
              <input type="number" step="0.0001" value={scalingDivisor} onChange={(e) => setScalingDivisor(Number(e.target.value))} className="w-full px-2 py-1.5 text-sm border border-ems-border rounded" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Offset</label>
              <input type="number" step="0.01" value={offset} onChange={(e) => setOffset(Number(e.target.value))} className="w-full px-2 py-1.5 text-sm border border-ems-border rounded" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Precision</label>
              <input type="number" min={0} max={8} value={decimalPrecision} onChange={(e) => setDecimalPrecision(Number(e.target.value))} className="w-full px-2 py-1.5 text-sm border border-ems-border rounded" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Min Valid</label>
              <input type="number" step="0.01" value={minValidValue} onChange={(e) => setMinValidValue(e.target.value)} placeholder="—" className="w-full px-2 py-1.5 text-sm border border-ems-border rounded" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Max Valid</label>
              <input type="number" step="0.01" value={maxValidValue} onChange={(e) => setMaxValidValue(e.target.value)} placeholder="—" className="w-full px-2 py-1.5 text-sm border border-ems-border rounded" />
            </div>
          </div>
        </div>

        <div className="bg-ems-panel border border-ems-border rounded p-4 space-y-3">
          <h2 className="text-sm font-semibold">4. Acquisition Settings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={isEnabled} onChange={(e) => setIsEnabled(e.target.checked)} />
              <span>Enabled for Acquisition</span>
            </label>
            <div>
              <label className="block text-xs font-medium mb-1">Polling Interval Override (sec)</label>
              <input type="number" min={1} max={3600} value={pollingOverride} onChange={(e) => setPollingOverride(e.target.value)} placeholder="Use device default" className="w-full px-3 py-1.5 text-sm border border-ems-border rounded" />
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button type="button" onClick={handleTestRegister} className="px-4 py-1.5 text-sm border border-ems-border rounded hover:bg-gray-50 font-medium">
            Test Register
          </button>
          <button type="submit" className="px-4 py-1.5 bg-ems-primary hover:bg-ems-primary-hover text-white text-sm font-medium rounded">
            Save Mapping
          </button>
        </div>
      </form>

      <div className="bg-ems-panel border border-ems-border rounded overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b border-ems-border text-xs text-ems-muted">
            <tr>
              <th className="px-4 py-2.5">Parameter</th>
              <th className="px-4 py-2.5">Category</th>
              <th className="px-4 py-2.5">FC</th>
              <th className="px-4 py-2.5">Address</th>
              <th className="px-4 py-2.5">Type</th>
              <th className="px-4 py-2.5">Unit</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody>
            {mappings.map((m) => (
              <tr key={m.id} className="border-b border-ems-border last:border-0">
                <td className="px-4 py-2.5 font-medium">{m.parameter_code}</td>
                <td className="px-4 py-2.5">{m.category}</td>
                <td className="px-4 py-2.5">{m.function_code}</td>
                <td className="px-4 py-2.5">{m.address}</td>
                <td className="px-4 py-2.5">{m.data_type}</td>
                <td className="px-4 py-2.5">{m.unit}</td>
                <td className="px-4 py-2.5">{m.is_enabled ? 'Enabled' : 'Disabled'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
