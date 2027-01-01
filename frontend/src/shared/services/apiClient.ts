import axios from 'axios';

export const apiClient = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('ems_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const activeTenantId = sessionStorage.getItem('ems_active_tenant_id');
  if (activeTenantId) {
    config.headers['X-Tenant-Id'] = activeTenantId;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry && !original.url?.includes('/auth/')) {
      original._retry = true;
      const refreshToken = localStorage.getItem('ems_refresh_token');
      if (refreshToken) {
        try {
          const res = await axios.post('/api/auth/refresh', { refresh_token: refreshToken });
          localStorage.setItem('ems_access_token', res.data.access_token);
          localStorage.setItem('ems_refresh_token', res.data.refresh_token);
          original.headers.Authorization = `Bearer ${res.data.access_token}`;
          return apiClient(original);
        } catch {
          localStorage.removeItem('ems_access_token');
          localStorage.removeItem('ems_refresh_token');
          localStorage.removeItem('ems_user');
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);
