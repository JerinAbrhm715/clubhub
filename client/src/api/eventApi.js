import axios from "axios";

const TOKEN_KEY = "clubhub_token";

export const getStoredToken = () => localStorage.getItem(TOKEN_KEY);

export const setStoredToken = (token) => {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const registerUser = (data) => api.post("/auth/register", data);
export const loginUser = (data) => api.post("/auth/login", data);
export const fetchCurrentUser = () => api.get("/auth/me");
export const upgradeToOrganizer = (inviteCode) =>
  api.post("/auth/upgrade", { inviteCode });

export const fetchUsers = (params = {}) => api.get("/users", { params });
export const updateUserRole = (id, role) => api.patch(`/users/${id}/role`, { role });

export const fetchEvents = (params = {}) => api.get("/events", { params });
export const createEvent = (data) => api.post("/events", data);
export const updateEvent = (id, data) => api.patch(`/events/${id}`, data);
export const deleteEvent = (id) => api.delete(`/events/${id}`);
export const registerForEvent = (id, data) => api.post(`/events/${id}/register`, data);
export const fetchRegistrations = (id) => api.get(`/events/${id}/registrations`);
export const cancelRegistration = (eventId, registrationId) =>
  api.delete(`/events/${eventId}/registrations/${registrationId}`);
export const fetchMyRegistrations = () => api.get("/auth/my-registrations");
