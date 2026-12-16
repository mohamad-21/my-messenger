"use client";

import { useWsEvent, useWsEvents, useWsSend } from "@/components/providers";
import { toast } from "@/components/ui/toast";
import { ChatType } from "@/modules/chat/types";
import { CurrentUser } from "@/modules/user/types";
import { InfiniteData, useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useTransition
} from "react";
import { getOlderMessages } from "../api";
import { ChatMessagesResp, MessageListItem, MessagesCursor } from "../types";
import { removeUploadedPhoto } from "@/modules/main/actions";
import {
  appendMessageToChatCache,
  editMessageInChatCache,
} from "../cache";

export type WsMessage = MessageListItem & { chatId?: string | null };

export type EditedMessage = {
  id: string;
  chatId?: string;
  userId: string;
  text: string;
  image?: {
    key: string;
    url: string;
  }
  updatedAt: string | Date;
};

export type DeletedMessage = {
  id?: string;
  messageId?: string;
  chatId?: string;
};

export type ReadReceipt = {
  chatId: string;
  messageId: string;
  userId: string;
  readAt: string | Date;
};

type UseMessagesListOptions = {
  chatMessages: ChatMessagesResp;
  user: CurrentUser;
  chatId: string | null;
  chatType: ChatType;
  receiverId?: string;
  initialLastReadAt?: Date | string | null;
  containerRef: RefObject<HTMLDivElement | null>;
};

function toDate(value: Date | string | null | undefined): Date | null {
  if (value === null || value === undefined) return null;

  const date = value instanceof Date ? value : new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

export function useChatHasMessages(
  chatId: string | null,
  chatMessages?: ChatMessagesResp,
) {
  const { data } = useQuery<InfiniteData<ChatMessagesResp>>({
    queryKey: ["messages", chatId],
    queryFn: () => Promise.reject(new Error("Query is disabled")),
    enabled: false,
    initialData:
      chatId && chatMessages
        ? {
          pages: [chatMessages],
          pageParams: [{ createdAt: null, id: null }],
        }
        : undefined,
  });

  return !!data?.pages.some(page => page.messages.length > 0);
}

export function useMessagesList({
  chatMessages,
  user,
  chatId,
  chatType,
  receiverId,
  initialLastReadAt = null,
  containerRef,
}: UseMessagesListOptions) {
  const queryClient = useQueryClient();

  const { messages: initialMessages } = chatMessages;

  const [lastReadAt, setLastReadAt] = useState<Date | null>(() =>
    toDate(initialLastReadAt),
  );
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [activeInfiniteLoad, setActiveInfiniteLoad] = useState(false);
  const [isDeletingMessage, startTransition] = useTransition();
  const lastMarkedReadId = useRef<string | null>(null);
  const stickToBottom = useRef(true);
  const isRestoringScroll = useRef(false);
  const scrollToBottomOnAppend = useRef(false);
  const pendingRestore = useRef<{
    top: number;
    height: number;
    pages: number;
  } | null>(null);

  const send = useWsSend();

  const invalidateChatList = useCallback(
    () => queryClient.invalidateQueries({ queryKey: ["chat-list"] }),
    [queryClient],
  );

  const { data, isFetchingNextPage, hasNextPage, fetchNextPage } =
    useInfiniteQuery<
      ChatMessagesResp,
      Error,
      InfiniteData<ChatMessagesResp>,
      (string | null)[],
      MessagesCursor
    >({
      queryKey: ["messages", chatId],
      queryFn: ({ pageParam }) => getOlderMessages(chatId!, pageParam),
      initialPageParam: { createdAt: null, id: null },
      initialData: {
        pages: [
          {
            messages: initialMessages,
            nextCursor: chatMessages.nextCursor,
          },
        ],
        pageParams: [{ createdAt: null, id: null }],
      },
      getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
      staleTime: Infinity,
    });

  const messages = data
    ? data.pages.slice().reverse().flatMap((page) => page.messages)
    : initialMessages;

  const loadOlder = useCallback(() => {
    const container = containerRef.current;

    if (container) {
      pendingRestore.current = {
        top: container.scrollTop,
        height: container.scrollHeight,
        pages: data?.pages.length ?? 0,
      };
    }

    return fetchNextPage();
  }, [containerRef, fetchNextPage, data?.pages.length]);

  useLayoutEffect(() => {
    setLastReadAt(toDate(initialLastReadAt));
    lastMarkedReadId.current = null;
    stickToBottom.current = true;
  }, [initialMessages, initialLastReadAt]);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scrollToBottom = () => {
      container.scrollTop = container.scrollHeight;
      stickToBottom.current = true;
    };

    const onScroll = () => {
      stickToBottom.current =
        container.scrollHeight - container.scrollTop - container.clientHeight <
        120;
    };

    const onImageLoad = (event: Event) => {
      const target = event.target as HTMLElement | null;

      if (target?.tagName !== "IMG") return;
      if (!stickToBottom.current) return;

      requestAnimationFrame(scrollToBottom);
    };

    container.addEventListener("scroll", onScroll, { passive: true });
    container.addEventListener("load", onImageLoad, true);

    return () => {
      container.removeEventListener("scroll", onScroll);
      container.removeEventListener("load", onImageLoad, true);
    };
  }, [containerRef, chatId]);

  useLayoutEffect(() => {
    const restore = pendingRestore.current;
    if (!restore) return;

    if ((data?.pages.length ?? 0) <= restore.pages) return;

    pendingRestore.current = null;

    const container = containerRef.current;
    if (!container) return;

    isRestoringScroll.current = true;
    container.scrollTop =
      restore.top + (container.scrollHeight - restore.height);

    requestAnimationFrame(() => {
      isRestoringScroll.current = false;
    });
  }, [data?.pages.length, containerRef]);

  useEffect(() => {
    if (!chatId) return;

    const lastIncoming = [...messages]
      .reverse()
      .find((message) => message.user.id !== user.id);

    if (!lastIncoming || lastMarkedReadId.current === lastIncoming.id) return;

    lastMarkedReadId.current = lastIncoming.id;

    send("markAsRead", {
      chatId,
      messageId: lastIncoming.id,
      chatType,
      ...(receiverId ? { receiverId } : {}),
    });
  }, [messages, chatId, send, chatType, receiverId, user.id]);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useLayoutEffect(() => {
    if (!isMounted || !containerRef.current) return;

    containerRef.current.scrollTop = containerRef.current.scrollHeight;
    stickToBottom.current = true;
    setActiveInfiniteLoad(true);
  }, [chatId, initialMessages, isMounted, containerRef]);

  useLayoutEffect(() => {
    if (!scrollToBottomOnAppend.current) return;

    scrollToBottomOnAppend.current = false;

    const container = containerRef.current;

    if (!container) return;

    container.scrollTop = container.scrollHeight;
    stickToBottom.current = true;
  }, [messages, containerRef]);

  function belongsToOpenChat(
    incomingChatId?: string | null,
    isOwnMessage = false,
  ) {
    if (!incomingChatId) return false;

    if (!chatId) {
      if (!isOwnMessage) return false;

      return true;
    }

    return incomingChatId === chatId;
  }

  function updateMessagesCache(
    updater: (pages: ChatMessagesResp[]) => ChatMessagesResp[],
  ) {
    queryClient.setQueryData<InfiniteData<ChatMessagesResp>>(
      ["messages", chatId],
      old => (old ? { ...old, pages: updater(old.pages) } : old),
    );
  }

  function appendMessage(message: WsMessage) {
    const isOpenChat = belongsToOpenChat(
      message.chatId,
      message.user?.id === user.id,
    );

    if (
      isOpenChat &&
      (message.user?.id === user.id || stickToBottom.current)
    ) {
      scrollToBottomOnAppend.current = true;
    }

    if (
      isOpenChat &&
      chatType === ChatType.SAVED &&
      message.user?.id === user.id
    ) {
      setLastReadAt(new Date(message.createdAt));
    }

    appendMessageToChatCache(
      queryClient,
      isOpenChat ? { ...message, chatId } : message,
    );

    invalidateChatList();
  }

  function editMessage(data: EditedMessage) {
    if (data.chatId && data.chatId !== chatId) return;


    if (
      data.userId === user.id &&
      messages[messages.length - 1]?.id === data.id
    ) {
      scrollToBottomOnAppend.current = true;
    }

    editMessageInChatCache(queryClient, {
      id: data.id,
      chatId: data.chatId ?? chatId ?? undefined,
      text: data.text,
      image: data.image,
      updatedAt: data.updatedAt,
    });

    invalidateChatList();
  }

  function removeMessage(data: DeletedMessage) {
    const id = data.id ?? data.messageId;

    if (!id) return;
    if (data.chatId && data.chatId !== chatId) return;

    removeMessageFromCache(id);
    invalidateChatList();
  }

  function removeMessageFromCache(id: string) {
    updateMessagesCache(pages =>
      pages.map(page => ({
        ...page,
        messages: page.messages.filter(message => message.id !== id),
      })),
    );
  }

  function onChatUserNewRead(data: ReadReceipt) {
    if (data.chatId !== chatId || data.userId === user.id) return;

    setLastReadAt(new Date(data.readAt));
  }

  useWsEvent<WsMessage>("messageSent", appendMessage);
  useWsEvent<WsMessage>("newMessage", appendMessage);
  useWsEvent<WsMessage>("savedMessageSent", appendMessage);
  useWsEvent<EditedMessage>("messageEdited", editMessage);
  useWsEvent<EditedMessage>("newEditedMessage", editMessage);
  useWsEvent<DeletedMessage>("messageDeleted", removeMessage);
  useWsEvent<ReadReceipt>("newMessageRead", onChatUserNewRead);
  useWsEvents(
    ["messageMarkedAsRead", "presenceUpdated", "profileChanged"],
    invalidateChatList,
  );
  useWsEvent<{ message?: string }>("error", (data) => {
    toast.add({
      title: data?.message || "Something went wrong",
      type: "error",
    });
  });

  function requestDelete(id: string) {
    setDeleteConfirmId(id);
  }

  function confirmDelete() {
    if (!deleteConfirmId || !chatId) return;

    startTransition(async () => {
      const message = messages.find(m => m.id === deleteConfirmId);

      if (message?.imageKey) {
        await removeUploadedPhoto(message.imageKey);
      }

      removeMessageFromCache(deleteConfirmId);

      send("deleteMessage", {
        messageId: deleteConfirmId,
        chatId,
        chatType,
        ...(receiverId ? { receiverId } : {}),
      });

      setDeleteConfirmId(null);
    })

  }

  return {
    messages,
    lastReadAt,
    containerRef,
    deleteConfirmId,
    requestDelete,
    confirmDelete,
    isFetchingNextPage,
    hasNextPage,
    isDeletingMessage,
    activeInfiniteLoad,
    fetchNextPage: loadOlder,
    onDeleteConfirmOpenChange: (open: boolean) => {
      if (!open) setDeleteConfirmId(null);
    },
    isRead: (message: MessageListItem) =>
      lastReadAt !== null && new Date(message.createdAt) <= lastReadAt,
  };
}