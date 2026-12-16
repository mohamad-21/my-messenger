"use server";

import { httpClient } from "@/lib/http-client/server";
import { isAxiosError } from "axios";
import { redirect } from "next/navigation";
import { cache } from "react";
import { CurrentUser } from "../user/types";

export const getCurrentUser = cache(async () => {
  try {
    const resp = await httpClient.get<CurrentUser>("/auth/me");
    return resp.data;
  } catch (err) {
    if (isAxiosError(err)) {
      const status = err.response?.status;

      if (status === 401 || status === 403) {
        redirect("/auth/signin?status=signedout");
      }

      if (err.code === "ECONNREFUSED") {
        throw new Error("Failed to connect server");
      }
    }

    throw new Error("You're not logged in");
  }
});
