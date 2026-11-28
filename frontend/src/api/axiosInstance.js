import axios from 'axios';

const configuredApiUrl =
  import.meta.env.VITE_API_URL || 'https://kindergarten-management-system-1.onrender.com';
const apiRoot = configuredApiUrl
  .replace(/\/+$/, '')
  .replace(/\/+api(?:\/v1)?$/i, '');

export const API_BASE_URL = `${apiRoot}/api/v1`;

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isAuthRequest =
      requestUrl.includes('/users/login') || requestUrl.includes('/users/signup');

    if (status === 401 && !isAuthRequest) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.dispatchEvent(new Event('auth:unauthorized'));
    }

    return Promise.reject(error);
  }
);

export function extractErrorMessage(error, fallback = 'حدث خطأ غير متوقع، يرجى المحاولة لاحقاً') {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.message === 'Network Error') {
    return 'تعذر الاتصال بالخادم. تحقق من اتصالك وحاول مرة أخرى.';
  }
  return error?.message || fallback;
}

export default axiosInstance;
