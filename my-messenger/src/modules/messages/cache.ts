import { InfiniteData, QueryClient } from "@tanstack/react-query";
import { ChatMessagesResp, MessageListItem } from "./types";

type CachedMessage = Omit<MessageListItem, "chatId"> & {
  chatId?: string | null;
};

type EditedMessagePayload = {
  id: string;
  chatId?: string;
  text: string;
  image?: {
    key: string;
    url: string;
  };
  updatedAt: string | Date;
};

type DeletedMessagePayload = {
  id?: string;
  messageId?: string;
  chatId?: string;
};

export function appendMessageToChatCache(
  queryClient: QueryClient,
  message: CachedMessage,
) {
  if (!message.chatId) return;

  const stored: MessageListItem = {
    ...message,
    chatId: message.chatId,
  };

  queryClient.setQueryData<InfiniteData<ChatMessagesResp>>(
    ["messages", message.chatId],
    old => {
      if (!old) return old;

      const exists = old.pages.some(page =>
        page.messages.some(existing => existing.id === message.id),
      );

      if (exists) return old;

      const [newestPage, ...olderPages] = old.pages;

      if (!newestPage) {
        return {
          ...old,
          pages: [{ messages: [stored], nextCursor: null }],
        };
      }

      return {
        ...old,
        pages: [
          { ...newestPage, messages: [...newestPage.messages, stored] },
          ...olderPages,
        ],
      };
    },
  );
}

export function editMessageInChatCache(
  queryClient: QueryClient,
  data: EditedMessagePayload,
) {
  if (!data.chatId) return;

  queryClient.setQueryData<InfiniteData<ChatMessagesResp>>(
    ["messages", data.chatId],
    old => {
      if (!old) return old;

      return {
        ...old,
        pages: old.pages.map(page => ({
          ...page,
          messages: page.messages.map(message =>
            message.id === data.id
              ? {
                ...message,
                text: data.text,
                ...(data.image
                  ? { imageKey: data.image.key, imageUrl: data.image.url }
                  : {}),
                isEdited: true,
                updatedAt: data.updatedAt as unknown as Date,
              }
              : message,
          ),
        })),
      };
    },
  );
}

export function removeMessageFromChatCache(
  queryClient: QueryClient,
  data: DeletedMessagePayload,
) {
  const id = data.id ?? data.messageId;

  if (!id || !data.chatId) return;

  queryClient.setQueryData<InfiniteData<ChatMessagesResp>>(
    ["messages", data.chatId],
    old => {
      if (!old) return old;

      return {
        ...old,
        pages: old.pages.map(page => ({
          ...page,
          messages: page.messages.filter(message => message.id !== id),
        })),
      };
    },
  );
}
