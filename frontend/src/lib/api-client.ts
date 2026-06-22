import axios from "axios";

// Connect to the NestJS backend running on port 3001
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request Interceptor: Attach JWT Token automatically
apiClient.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("prm_token");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Catch auth errors and redirect
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const { status } = error.response;
      
      // Auto redirect to login on 401 Unauthorized or expired token
      if (status === 401 && typeof window !== "undefined") {
        localStorage.removeItem("prm_token");
        localStorage.removeItem("prm_user");
        
        // Let the auth context handle the client-side redirect safely
        // But emit a custom event to notify the app of session expiration
        window.dispatchEvent(new Event("session-expired"));
      }
    }
    return Promise.reject(error);
  }
);
