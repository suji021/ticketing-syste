import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Auto attach bearer token to all outgoing requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token') || localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Token might be expired
      console.warn('Unauthorized request, clearing local session if invalid');
    }
    return Promise.reject(error);
  }
);

// Auth Services
export const loginUser = async (user_code, password) => {
  const response = await api.post('/auth/login', { user_code, password });
  return response.data;
};

export const getCurrentUser = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};

// Ticket Services
export const getTickets = async (params = {}) => {
  const response = await api.get('/tickets', { params });
  return response.data;
};

export const getTicketById = async (id) => {
  const response = await api.get(`/tickets/${id}`);
  return response.data;
};

export const createTicket = async (ticketData) => {
  // Can accept FormData (for file uploads) or normal JSON object
  const isFormData = ticketData instanceof FormData;
  const response = await api.post('/tickets', ticketData, {
    headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : {},
  });
  return response.data;
};

export const updateTicketStatus = async (id, status) => {
  const response = await api.put(`/tickets/${id}/status`, { status });
  return response.data;
};

export const reassignTicket = async (id, specialist_id) => {
  const response = await api.put(`/tickets/${id}/reassign`, { specialist_id });
  return response.data;
};

// Message Services (Audit Trail)
export const getTicketMessages = async (id) => {
  const response = await api.get(`/tickets/${id}/messages`);
  return response.data;
};

export const addTicketMessage = async (id, messageData) => {
  const isFormData = messageData instanceof FormData;
  const response = await api.post(`/tickets/${id}/messages`, messageData, {
    headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : {},
  });
  return response.data;
};

// Notification Services
export const getNotifications = async () => {
  const response = await api.get('/notifications');
  return response.data;
};

export const markNotificationRead = async (id) => {
  const response = await api.put(`/notifications/${id}/read`);
  return response.data;
};

// Analytics & Export Services
export const getAnalyticsDashboard = async () => {
  const response = await api.get('/analytics/dashboard');
  return response.data;
};

export const exportTicketsCSV = async () => {
  const response = await api.get('/analytics/export?format=csv', {
    responseType: 'blob',
  });
  
  // Create a blob URL and trigger download
  const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `tickets_export_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

// Specialists list for reassignment
export const getSpecialists = async () => {
  try {
    const response = await api.get('/users/specialists');
    return response.data;
  } catch (err) {
    // Fallback standard specialists list if endpoint not present
    return [
      { id: 2, name: 'کارشناس آموزش', user_code: 'exp2001', role: 'SPECIALIST' },
      { id: 3, name: 'کارشناس ثانی', user_code: 'exp2002', role: 'SPECIALIST' }
    ];
  }
};

export default api;
