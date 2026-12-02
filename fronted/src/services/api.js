import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const isAuthRequest = originalRequest?.url?.includes('/token/');

    if (error.response?.status === 401 && !originalRequest?._retry && !isAuthRequest) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('refresh_token');

      if (refreshToken) {
        try {
          const response = await axios.post(`${API_URL}/token/refresh/`, {
            refresh: refreshToken,
          });
          const { access } = response.data;
          localStorage.setItem('access_token', access);
          originalRequest.headers.Authorization = `Bearer ${access}`;
          return api(originalRequest);
        } catch (refreshError) {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          return Promise.reject(refreshError);
        }
      }

      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
    }

    return Promise.reject(error);
  }
);

export const authService = {
  hasToken() {
    return Boolean(localStorage.getItem('access_token'));
  },

  async login(username, password) {
    const response = await api.post('/token/', { username, password });
    localStorage.setItem('access_token', response.data.access);
    localStorage.setItem('refresh_token', response.data.refresh);
    return this.me();
  },

  async me() {
    const response = await api.get('/me/');
    return response.data;
  },

  logout() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
  },
};

export const telefonoService = {
  async list(params = {}) {
    const response = await api.get('/telefonos/', { params });
    return Array.isArray(response.data) ? response.data : response.data.results || [];
  },

  async create(data) {
    const response = await api.post('/telefonos/', data);
    return response.data;
  },

  async update(id, data) {
    const response = await api.put(`/telefonos/${id}/`, data);
    return response.data;
  },

  async patch(id, data) {
    const response = await api.patch(`/telefonos/${id}/`, data);
    return response.data;
  },

  async remove(id) {
    await api.delete(`/telefonos/${id}/`);
  },
};

export default api;
