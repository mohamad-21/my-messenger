"use server";

import { httpClient } from "@/lib/http-client/server";
import { cache } from "react";
import {
  ChatInfoResp,
  ChatListItem,
  GroupChatInfo,
  PrivateChatInfo,
  SavedChatInfo,
  SearchChatInfo,
  SearchChatItem,
} from "./types";

export const getChatList = cache(async () => {
  const resp = await httpClient.get<ChatListItem[]>("/chats/list");

  return resp.data;
});

export const getChatsBySearch = cache(async (searchTerm: string) => {
  const resp = await httpClient.get<SearchChatItem[]>("/chats/search", {
    params: { q: searchTerm },
  });

  return resp.data;
});

export const getChatInfo = cache(async (id: string) => {
  const resp = await httpClient.get<PrivateChatInfo | GroupChatInfo | SavedChatInfo>(
    `/chats/${id}`,
  );

  return resp.data;
});

export const getSearchedChatInfo = cache(async (id: string) => {
  const resp = await httpClient.get<SearchChatInfo>(`/chats/${id}?type=search`);

  return resp.data;
});


export async function getChatImages(chatId: string) {
  const resp = await httpClient.get<{ imageKey: string; imageUrl: string }[]>(`/chats/${chatId}/images`);

  return resp.data;
}