"use server";

import { httpClient } from "@/lib/http-client/server";
import { redirect } from "next/navigation";
import { UTApi } from "uploadthing/server";
import { getChatImages } from "./api";
import { Chat } from "./types";

export async function createPrivateChat(chatUserId: string) {
  const resp = await httpClient.post<Chat>("/chats/private", {
    secondUserId: chatUserId,
  });

  return resp.data;
}

export async function deleteChat(id: string) {
  const images = await getChatImages(id).catch(() => []);

  await httpClient.delete(`/chats/${id}`);

  if (images.length > 0) {
    const utApi = new UTApi();

    const keys = images.map(img => img.imageKey);
    await utApi.deleteFiles(keys).catch(() => null);
  }

  redirect("/", "replace");
}

export async function changeChatNotification(chatId: string, mute: boolean) {
  const resp = await httpClient.get(`/chats/${chatId}/${mute ? "mute" : "unmute"}`);

  return resp.data;
}

export async function clearChatHistory(chatId: string) {
  const images = await getChatImages(chatId).catch(() => []);

  const resp = await httpClient.delete(`/chats/${chatId}/messages`);

  if (images.length > 0) {
    const utApi = new UTApi();

    const keys = images.map(img => img.imageKey);
    await utApi.deleteFiles(keys).catch(() => null);
  }

  return resp.data;
}