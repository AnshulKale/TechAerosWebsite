import axios from 'axios';

// Create a central 'instance' of axios with a base configuration
const api = axios.create({
  // Set the base URL that all requests will be made to
  baseURL: 'http://localhost:5000/api', // This must match your backend server address

  // This is the most important part!
  // It tells the browser to automatically send cookies (like our jwt token)
  // with every single request.
  withCredentials: true,
});


// Use an interceptor to handle responses globally
api.interceptors.response.use(
  (response) => response, // If the response is successful, just return it
  async (error) => {
    const originalRequest = error.config;

    // --- THIS IS THE KEY CHANGE ---
    // If the error is 401, it's not a retry, AND it's not the refresh token route itself that failed
    if (error.response.status === 401 && originalRequest.url !== '/auth/refresh' && !originalRequest._retry) {
      originalRequest._retry = true; // Mark it as a retry to prevent other loops

      try {
        // Call the refresh token endpoint
        console.log('Access token expired. Attempting to refresh...');
        await api.post('/auth/re  fresh');
        
        // If refresh is successful, retry the original request with the new token
        console.log('Token refreshed. Retrying original request.');
        return api(originalRequest);
      } catch (refreshError) {
        // If refresh fails, the user is truly unauthenticated.
        console.error('Unable to refresh token. Logging out.');
        // Here you would ideally call a logout function from your context/store to clear state
        window.location.href = '/login'; // Force a redirect to the login page
        return Promise.reject(refreshError);
      }
    }

    // For any other errors, or if refresh fails, just reject them
    return Promise.reject(error);
  }
);

export default api;