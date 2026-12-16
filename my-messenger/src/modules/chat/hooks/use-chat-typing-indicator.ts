"use client";

import { useWsEvent } from "@/components/providers";
import { UpdateTypingStatus } from "@/modules/messages/types";
import { useState } from "react";

export function useChatTypingIndicator(chatId: string, currentUserId: string) {
  const [isTyping, setIsTyping] = useState(false);

  useWsEvent<UpdateTypingStatus>("updateTypingStatus", (data) => {
    if (data.chatId === chatId && data.receiverId === currentUserId) {
      setIsTyping(data.isTyping);
    }
  });

  return isTyping;
}
