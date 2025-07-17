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

export default api;