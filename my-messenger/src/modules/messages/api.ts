"use server";

import { httpClient } from "@/lib/http-client/server";
import { cache } from "react";
import { ChatMessagesResp, MESSAGES_PAGE_SIZE, MessagesCursor } from "./types";

export const getPrivateMessages = cache(async (chatId: string) => {
  const resp = await httpClient.get<ChatMessagesResp>(
    `/chats/${chatId}/messages`,
    { params: { limit: MESSAGES_PAGE_SIZE } },
  );

  return resp.data;
});

export async function getOlderMessages(chatId: string, cursor: MessagesCursor) {
  const resp = await httpClient.get<ChatMessagesResp>(
    `/chats/${chatId}/messages`,
    {
      params: {
        limit: MESSAGES_PAGE_SIZE,
        beforeCreatedAt: cursor.createdAt ? new Date(cursor.createdAt).toISOString() : undefined,
        beforeId: cursor.id ? cursor.id : undefined
      }
    },
  );

  return resp.data;
}
