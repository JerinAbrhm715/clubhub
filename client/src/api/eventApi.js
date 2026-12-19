import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

export const fetchEvents = (params = {}) => api.get("/events", { params });
export const createEvent = (data) => api.post("/events", data);
export const updateEvent = (id, data) => api.patch(`/events/${id}`, data);
export const deleteEvent = (id) => api.delete(`/events/${id}`);
export const registerForEvent = (id, data) => api.post(`/events/${id}/register`, data);
export const fetchRegistrations = (id) => api.get(`/events/${id}/registrations`);