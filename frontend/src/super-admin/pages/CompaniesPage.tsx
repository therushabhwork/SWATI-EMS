import { FormEvent, useEffect, useState } from 'react';
import { apiClient } from '../../shared/services/apiClient';

interface Company {
  id: string;
  code: string;
  name: string;
  is_active: boolean;
  created_at: string;
}

export function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const load = () => {
    apiClient.get('/super-admin/companies').then((res) => setCompanies(res.data)).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiClient.post('/super-admin/companies', { code, name });
      setCode('');
      setName('');
      load();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to create company');
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold">Companies</h1>

      <form onSubmit={handleCreate} className="bg-ems-panel border border-ems-border rounded p-4 flex flex-wrap gap-3 items-end">
        <div>
          <label className="block text-xs font-medium mb-1">Company Code</label>
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="ACME_IND"
            className="px-3 py-1.5 text-sm border border-ems-border rounded"
          />
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-medium mb-1">Company Name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Acme Industries Ltd"
            className="w-full px-3 py-1.5 text-sm border border-ems-border rounded"
          />
        </div>
        <button type="submit" className="px-4 py-1.5 bg-ems-primary text-white text-sm font-medium rounded">
          Add Company
        </button>
        {error && <span className="text-xs text-ems-danger w-full">{error}</span>}
      </form>

      <div className="bg-ems-panel border border-ems-border rounded overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b border-ems-border text-xs text-ems-muted">
            <tr>
              <th className="px-4 py-2.5">Code</th>
              <th className="px-4 py-2.5">Name</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody>
            {companies.map((c) => (
              <tr key={c.id} className="border-b border-ems-border last:border-0">
                <td className="px-4 py-2.5 font-medium">{c.code}</td>
                <td className="px-4 py-2.5">{c.name}</td>
                <td className="px-4 py-2.5">
                  <span className={`px-2 py-0.5 text-xs rounded ${c.is_active ? 'bg-green-50 text-ems-success' : 'bg-gray-100 text-ems-muted'}`}>
                    {c.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
