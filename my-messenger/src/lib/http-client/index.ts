import axios, { AxiosError } from "axios";

export const httpClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 4000,
});

httpClient.interceptors.response.use(
  res => res,
  (err: AxiosError) => {
    const status = err.response?.status;

    if (
      (status === 401 || status === 403) &&
      err.response?.config.url !== "/auth/me" &&
      typeof window !== "undefined"
    ) {
      window.location.replace("/auth/signin");
    }

    return Promise.reject(err);
  },
);
