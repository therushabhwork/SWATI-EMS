import { useEffect, useState } from 'react';
import { apiClient } from '../../../shared/services/apiClient';

export function HistoricalReadingsPage() {
  const [readings, setReadings] = useState<any[]>([]);

  useEffect(() => {
    apiClient.get('/tenant/admin/readings?limit=100').then((res) => setReadings(res.data)).catch(() => {});
  }, []);

  const exportCsv = () => {
    const header = 'id,device_id,meter_name,parameter_code,value,unit,quality,measured_at\n';
    const body = readings
      .map((r) => `${r.id},${r.device_id},${r.meter_name ?? ''},${r.parameter_code},${r.value},${r.unit},${r.quality},${r.measured_at}`)
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ems_readings.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Historical Readings</h1>
        <button onClick={exportCsv} className="px-3 py-1.5 text-xs bg-ems-panel border border-ems-border rounded hover:bg-gray-50 font-medium">
          Export CSV
        </button>
      </div>
      <div className="bg-ems-panel border border-ems-border rounded overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b border-ems-border text-xs text-ems-muted">
            <tr>
              <th className="px-4 py-2.5">Meter Name</th>
              <th className="px-4 py-2.5">Parameter</th>
              <th className="px-4 py-2.5">Value</th>
              <th className="px-4 py-2.5">Quality</th>
              <th className="px-4 py-2.5">Measured At (UTC)</th>
            </tr>
          </thead>
          <tbody>
            {readings.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-ems-muted">No measurements recorded yet.</td>
              </tr>
            ) : (
              readings.map((r) => (
                <tr key={`${r.id}-${r.measured_at}`} className="border-b border-ems-border last:border-0">
                  <td className="px-4 py-2.5 font-medium">{r.meter_name ?? r.device_id}</td>
                  <td className="px-4 py-2.5 font-medium">{r.parameter_code}</td>
                  <td className="px-4 py-2.5">{r.value} {r.unit}</td>
                  <td className="px-4 py-2.5">{r.quality}</td>
                  <td className="px-4 py-2.5 text-xs">{r.measured_at}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
