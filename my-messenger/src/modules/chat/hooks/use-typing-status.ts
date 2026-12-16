"use client";

import { useWsSend } from "@/components/providers";
import {
  ChatType,
  GroupChatInfo,
  PrivateChatInfo,
  SavedChatInfo,
} from "../types";
import { useCallback, useEffect, useRef } from "react";

const TYPING_TIMEOUT_MS = 5_000;

type ChatInfo = PrivateChatInfo | GroupChatInfo | SavedChatInfo;

export function useTypingStatus(chatInfo: ChatInfo) {
  const send = useWsSend();

  const chatId = chatInfo.chat.id;
  const chatType = chatInfo.chat.type;
  const receiverId =
    chatType === ChatType.PRIVATE
      ? (chatInfo as PrivateChatInfo).user.id
      : undefined;
  const groupId =
    chatType === ChatType.GROUP
      ? (chatInfo as GroupChatInfo).group.id
      : undefined;

  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const isTyping = useRef(false);

  const setTyping = useCallback(
    (value: boolean) => {
      if (!chatId || chatType === ChatType.SAVED) return;

      send("updateTypingStatus", {
        chatId,
        isTyping: value,
        chatType,
        ...(receiverId ? { receiverId } : {}),
        ...(groupId ? { groupId } : {}),
      });
    },
    [send, chatId, chatType, receiverId, groupId],
  );

  const stop = useCallback(() => {
    clearTimeout(timer.current);

    if (!isTyping.current) return;

    isTyping.current = false;
    setTyping(false);
  }, [setTyping]);

  const notify = useCallback(
    (value: string) => {
      if (!value.trim()) {
        stop();
        return;
      }

      if (!isTyping.current) {
        isTyping.current = true;
        setTyping(true);
      }

      clearTimeout(timer.current);
      timer.current = setTimeout(stop, TYPING_TIMEOUT_MS);
    },
    [stop, setTyping],
  );

  useEffect(
    () => () => {
      clearTimeout(timer.current);

      if (isTyping.current) {
        isTyping.current = false;
        setTyping(false);
      }
    },
    [setTyping],
  );

  return { notify, stop };
}
