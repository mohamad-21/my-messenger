"use client";

import { useWsEvent } from "@/components/providers";
import { UpdateTypingStatus } from "@/modules/messages/types";
import { useRef, useState, useTransition } from "react";
import { deleteChat } from "../actions";
import { PrivateChatInfo } from "../types";
import { useChatNavigation } from "./use-chat-navigation";
import { PresenceUpdate } from "@/modules/user/types";
import { useQueryClient } from "@tanstack/react-query";


export function usePrivateChatView(
  chatInfo: PrivateChatInfo,
  currentUserId: string,
) {
  const {
    user: { profile },
    chat,
  } = chatInfo;

  const chatId = chat.id;
  const otherUserId = chatInfo.user.id;

  const [isOnline, setIsOnline] = useState(profile.isOnline);
  const [lastSeenAt, setLastSeenAt] = useState<Date | null>(profile.lastSeenAt);
  const [isTypingChatUser, setIsTypingChatUser] = useState(false);
  const [openProfileModal, setOpenProfileModal] = useState(false);
  const [openDeleteChatConfirm, setOpenDeleteChatConfirm] = useState(false);
  const [isPending, startTransition] = useTransition();

  const containerRef = useRef<HTMLDivElement | null>(null);

  const queryClient = useQueryClient();

  const { goHome } = useChatNavigation();

  useWsEvent<PresenceUpdate>("presenceUpdated", (data) => {
    if (data.userId !== otherUserId) return;

    setIsOnline(data.status === "online");
    setLastSeenAt(data.lastSeenAt ? new Date(data.lastSeenAt) : null);

    queryClient.invalidateQueries({
      queryKey: ["chat-list"]
    });
  });

  useWsEvent<UpdateTypingStatus>("updateTypingStatus", (data) => {
    if (data.chatId === chatId && data.receiverId === currentUserId) {
      setIsTypingChatUser(data.isTyping);
    }
  });

  function onDeleteChat() {
    if (!chatId) return;

    startTransition(async () => {
      await deleteChat(chatId);
    });
  }

  return {
    chatId,
    profile,
    isOnline,
    lastSeenAt,
    isTypingChatUser,
    openProfileModal,
    setOpenProfileModal,
    openDeleteChatConfirm,
    setOpenDeleteChatConfirm,
    isPending,
    onDeleteChat,
    containerRef,
    goHome,
  };
}
