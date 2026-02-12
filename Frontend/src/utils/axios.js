import axios from 'axios';
import toast from 'react-hot-toast';

const instance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
instance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Log requests in development
    if (import.meta.env.DEV) {
      console.log(`🚀 ${config.method.toUpperCase()} ${config.url}`, config.data || '');
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
instance.interceptors.response.use(
  (response) => {
    if (import.meta.env.DEV) {
      console.log('✅ Response:', response.status, response.data);
    }
    return response;
  },
  (error) => {
    // Handle specific error cases
    if (error.response) {
      const { status, data } = error.response;
      
      // Log errors in development
      if (import.meta.env.DEV) {
        console.error('❌ Error:', status, data);
      }
      
      // Handle 401 Unauthorized - but not on login/register pages
      if (status === 401) {
        const isAuthPage = window.location.pathname.includes('/login') || 
                          window.location.pathname.includes('/signup') ||
                          window.location.pathname.includes('/verify-otp');
        
        if (!isAuthPage) {
          localStorage.removeItem('token');
          delete instance.defaults.headers.common['Authorization'];
          
          // Only redirect if not already on login page
          if (!window.location.pathname.includes('/login')) {
            window.location.href = '/login';
            toast.error('Session expired. Please login again.');
          }
        }
      }
      
      // Handle 500 Internal Server Error
      if (status === 500) {
        toast.error('Server error. Please try again later.');
      }
      
      // Handle 404 Not Found
      if (status === 404) {
        console.error('Resource not found:', config.url);
      }
    } else if (error.request) {
      // Network error - no response received
      console.error('Network error:', error.request);
      toast.error('Cannot connect to server. Please check your connection.');
    } else {
      // Something else happened
      console.error('Error:', error.message);
    }
    
    return Promise.reject(error);
  }
);

export default instance;