import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  withCredentials: true,
});

// This interceptor is now only for handling retries, not the refresh logic itself.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response ? error.response.status : null;

    const isAuthRoute = originalRequest.url.includes('/auth/login') || originalRequest.url.includes('/auth/register');
    if (status === 401 && !originalRequest._retry && !isAuthRoute) {
      originalRequest._retry = true;
      return api(originalRequest);
    }
    
    return Promise.reject(error);
  }
);

export default api;