import axios, { AxiosError } from "axios";
import { auth } from "../lib/firebase";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "https://app.mfni.church",
});

api.interceptors.request.use(async (config) => {
  const fbUser = auth.currentUser;
  if (fbUser) {
    config.headers.Authorization = `Bearer ${await fbUser.getIdToken()}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    if (response.data?.success === false) {
      throw new AxiosError("Request rejected", undefined, response.config, response.request, response);
    }
    return response;
  },
  async (error) => {
    const isLoginRequest = error.config?.url?.includes("/auth/session");
    const isLoginPage = window.location.pathname === "/login";

    if (error.response?.status === 401 && !isLoginRequest && !isLoginPage && auth.currentUser) {
      await auth.signOut().catch(() => window.location.replace("/login"));
    }
    throw error;
  },
);

export default api;
