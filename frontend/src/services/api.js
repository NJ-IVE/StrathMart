import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('strathmart_token') || sessionStorage.getItem('strathmart_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('strathmart_token');
      localStorage.removeItem('strathmart_user');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

export default api;
