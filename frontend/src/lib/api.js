import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000/api',
  withCredentials: true,
});

// This interceptor is now only for handling retries, not the refresh logic itself.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response ? error.response.status : null;

    // Only retry if it's a 401 error, not a login/register failure, and hasn't been retried yet.
    const isAuthRoute = originalRequest.url.includes('/auth/login') || originalRequest.url.includes('/auth/register');
    
    if (status === 401 && !originalRequest._retry && !isAuthRoute) {
      originalRequest._retry = true;
      // The backend's global 'refreshAuth' middleware will handle the token refresh.
      // We just need to retry the original request once.
      return api(originalRequest);
    }
    
    return Promise.reject(error);
  }
);

export const submitReport = (reportData) => {
  return api.post('/reports', reportData);
};

/**
 * Fetches all notifications for the currently logged-in user.
 */
export const getNotifications = () => {
  return api.get('notifications');
};

/**
 * Marks a specific notification as read.
 * @param {string} notificationId - The ID of the notification to update.
 */
export const markNotificationAsRead = (notificationId) => {
  return api.put(`/notifications/${notificationId}/read`);
};

export const getMyOrders = () => {
  return api.get('/orders/myorders');
};

export const getDownloadUrl = (downloadRequest) => {
  return api.post('/orders/download-url', downloadRequest);
};

// ADD THIS NEW FUNCTION
export const initiateOrder = () => {
  return api.post('/orders/initiate');
};


export default api;