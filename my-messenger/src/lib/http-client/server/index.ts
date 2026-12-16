import axios from "axios";
import { cookies } from "next/headers";

export const httpClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

httpClient.interceptors.request.use(async req => {
  const cookieStore = await cookies();
  req.headers.set("cookie", decodeURIComponent(cookieStore.toString()));
  return req;
});

