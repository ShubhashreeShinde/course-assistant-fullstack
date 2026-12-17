import axios from "axios";
import { clearAuth } from "./auth";

const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  timeout: 70000, // never leave a page waiting forever
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach the auth token (if present) to every request
client.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Log errors for debugging, and boot the user back to login on 401
client.interceptors.response.use(
  (res) => res,
  (err) => {
    console.error("API error:", err.response?.status, err.response?.data || err.message);

    if (err.response?.status === 401) {
      clearAuth();
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(err);
  }
);

export default client;
