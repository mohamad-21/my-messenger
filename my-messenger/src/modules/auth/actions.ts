"use server";

import { httpClient } from "@/lib/http-client/server";
import { getApiMessage } from "@/lib/utils";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function verifyEmail(token: string) {
  try {
    const resp = await httpClient.post<{ message: string }>(
      "/auth/verify-email",
      { token },
    );

    return { message: resp.data.message };
  } catch (err) {
    const message = getApiMessage(err);
    return { err: true, message };
  }
}

export async function signOut() {
  await httpClient.post("/auth/signout");
  clearCookies();
  redirect("/auth/signin");
}

export async function clearCookies() {
  const cookieStore = await cookies();

  cookieStore.delete("session");
  cookieStore.delete("session.sig");
}
