import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Job API endpoints
export const jobsAPI = {
  // Get all jobs
  getJobs: (params = {}) => {
    return api.get('/jobs', { params });
  },

  // Get specific job
  getJob: (jobId) => {
    return api.get(`/jobs/${jobId}`);
  },

  // Get job logs
  getJobLogs: (jobId) => {
    return api.get(`/jobs/${jobId}/logs`);
  },

  // Create new job
  createJob: (jobData) => {
    return api.post('/jobs', jobData);
  },

  // Cancel job
  cancelJob: (jobId) => {
    return api.post(`/jobs/${jobId}/cancel`);
  },

  // Rerun job
  rerunJob: (jobId) => {
    return api.post(`/jobs/${jobId}/rerun`);
  },

  // Delete job
  deleteJob: (jobId) => {
    console.log('API: Deleting job with ID:', jobId);
    return api.delete(`/jobs/${jobId}`);
  },

  // Trigger/Deploy job
  triggerJob: (jobId) => {
    return api.post(`/jobs/${jobId}/trigger`);
  },

  // Deploy job (creates a new deployment job)
  deployJob: (jobId, deploymentConfig = {}) => {
    return api.post(`/jobs/${jobId}/deploy`, deploymentConfig);
  },

  // Alternative deploy using rerun (fallback)
  deployJobViaRerun: (jobId) => {
    return api.post(`/jobs/${jobId}/rerun`);
  },

  // Get statistics
  getStats: () => {
    return api.get('/stats');
  },
};

// User Management API endpoints (Admin only)
export const userAPI = {
  // Get all users
  getAllUsers: () => {
    return api.get('/admin/users');
  },

  // Delete user
  deleteUser: (username) => {
    return api.delete(`/admin/users/${username}`);
  },

  // Toggle admin status
  toggleAdminStatus: (username) => {
    return api.put(`/admin/users/${username}/toggle-admin`);
  },
};

// Webhook simulation (for testing)
export const webhookAPI = {
  triggerWebhook: (payload) => {
    return api.post('/webhook', payload);
  },
};

export default api;
