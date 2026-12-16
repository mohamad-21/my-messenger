"use client";

import { useWsSend } from "@/components/providers";
import { UpdateWsInGroupDto } from "@/modules/messages/types";
import { useEffect } from "react";
import { GroupChatInfo } from "../types";
import { useChatNavigation } from "./use-chat-navigation";

export function useGroupChatView(chatInfo: GroupChatInfo) {
  const { group, chat } = chatInfo;

  const send = useWsSend();
  const { goBack } = useChatNavigation();

  useEffect(() => {
    if (!chat.id) return;

    const update: UpdateWsInGroupDto = {
      groupId: group.id,
      isOpened: true,
    };

    send("updateGroupOnlinesCount", update);

    return () => {
      send("updateGroupOnlinesCount", { ...update, isOpened: false });
    };
  }, [send, chat.id, group.id]);

  return { group, chatId: chat.id, goBack };
}
