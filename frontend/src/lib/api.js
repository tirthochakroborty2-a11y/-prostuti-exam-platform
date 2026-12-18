import axios from "axios";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 60000, // 60 seconds (Render cold start)
  headers: { "Content-Type": "application/json" },
});

// Request interceptor
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("access_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Response interceptor
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;

    // Network error — backend cold start or offline
    if (error.code === "ECONNABORTED" || error.message === "Network Error") {
      const enhancedError = new Error(
        "সার্ভার সাড়া দিচ্ছে না — একটু অপেক্ষা করুন বা আবার চেষ্টা করুন"
      );
      enhancedError.isNetworkError = true;
      return Promise.reject(enhancedError);
    }

    // 401 — refresh token
    if (
      error.response?.status === 401 &&
      !original._retry &&
      !original.url.includes("/auth/")
    ) {
      original._retry = true;
      try {
        const refresh = localStorage.getItem("refresh_token");
        if (!refresh) throw new Error("No refresh token");

        const res = await axios.post(
          `${API_BASE_URL}/auth/refresh-token`,
          { refresh_token: refresh }
        );
        const { access_token, refresh_token } = res.data.data;
        localStorage.setItem("access_token", access_token);
        localStorage.setItem("refresh_token", refresh_token);
        original.headers.Authorization = `Bearer ${access_token}`;
        return api(original);
      } catch (e) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        if (typeof window !== "undefined") {
          window.location.href = "/login";
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
