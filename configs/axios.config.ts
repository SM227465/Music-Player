import axios from 'axios';

import { apiEndpoints, backupFor } from './endpoints';

export const apiClient = axios.create({
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    config.baseURL ??= apiEndpoints.base;
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const { config, response } = error;
    const isDown = !response || response.status === 429 || response.status >= 500;
    const backup = backupFor(config?.baseURL);
    // Only a first attempt uses the chosen address, so this retries once. Full URLs belong to the other backend.
    if (isDown && backup && config.baseURL === apiEndpoints.base && config.url?.startsWith('/')) {
      return apiClient.request({ ...config, baseURL: backup });
    }

    // Log detailed error information for debugging
    if (error.response) {
      // Server responded with error status
      console.error('API Error:', {
        status: error.response.status,
        url: error.config?.url,
        data: error.response.data,
      });
    } else if (error.request) {
      // Request made but no response received
      console.error('Network Error:', {
        url: error.config?.url,
        message: 'No response received from server',
      });
    } else {
      // Request setup error
      console.error('Request Error:', error.message);
    }

    // Always reject the error so it can be handled by the caller
    return Promise.reject(error);
  }
);
