import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../app/providers/AuthProvider';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      if (user.is_super_admin || user.roles.includes('SUPER_ADMIN')) {
        navigate('/super-admin/dashboard', { replace: true });
      } else if (user.roles.includes('TENANT_ADMIN')) {
        navigate('/tenant/admin/dashboard', { replace: true });
      } else {
        navigate('/tenant/user/dashboard', { replace: true });
      }
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      if (Array.isArray(detail)) {
        setError(detail.map((d: any) => d.msg || JSON.stringify(d)).join(', '));
      } else if (typeof detail === 'string') {
        setError(detail);
      } else {
        setError('Invalid email or password');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-ems-bg px-4">
      <div className="w-full max-w-md bg-ems-panel border border-ems-border rounded p-6 shadow-sm">
        <h1 className="text-lg font-semibold text-ems-text">Energy Management System</h1>
        <p className="text-sm text-ems-muted mt-1">Sign in with your account credentials</p>

        {error && (
          <div className="mt-4 p-2.5 text-sm bg-red-50 border border-red-200 text-ems-danger rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-ems-text mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full px-3 py-2 text-sm border border-ems-border rounded focus:outline-none focus:border-ems-primary"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ems-text mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 text-sm border border-ems-border rounded focus:outline-none focus:border-ems-primary"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 px-4 bg-ems-primary hover:bg-ems-primary-hover text-white text-sm font-medium rounded disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
