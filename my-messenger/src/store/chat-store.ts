"use client";

import type { MessageListItem } from "@/modules/messages/types";
import type { CurrentUser } from "@/modules/user/types";
import { create } from "zustand";

export type ImagePreview = {
  senderSrc?: string;
  src: string;
  senderName: string;
  createdAt: string | Date;
};

export type ReplyTarget = {
  chatId: string;
  message: MessageListItem;
};

export type EditingMessage = {
  chatId: string;
  message: MessageListItem;
};

type ChatStore = {
  currentUser: CurrentUser | null;
  setCurrentUser: (user: CurrentUser) => void;

  replyTo: ReplyTarget | null;
  setReplyTo: (chatId: string, message: MessageListItem) => void;
  clearReplyTo: () => void;

  editingMessage: EditingMessage | null;
  setEditingMessage: (chatId: string, message: MessageListItem) => void;
  clearEditingMessage: () => void;

  imagePreview: ImagePreview | null;
  openImagePreview: (preview: ImagePreview) => void;
  closeImagePreview: () => void;
};

export const useChatStore = create<ChatStore>(set => ({
  currentUser: null,
  setCurrentUser: user => set({ currentUser: user }),

  replyTo: null,
  setReplyTo: (chatId, message) => set({ replyTo: { chatId, message } }),
  clearReplyTo: () => set({ replyTo: null }),

  editingMessage: null,
  setEditingMessage: (chatId, message) => set({ editingMessage: { chatId, message } }),
  clearEditingMessage: () => set({ editingMessage: null }),

  imagePreview: null,
  openImagePreview: preview => set({ imagePreview: preview }),
  closeImagePreview: () => set({ imagePreview: null }),
}));
