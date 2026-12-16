"use client";

import { useRef } from "react";
import { useChatNavigation } from "./use-chat-navigation";

export function useSavedChatView() {
  const { goHome } = useChatNavigation();
  const containerRef = useRef<HTMLDivElement | null>(null);

  return { goHome, containerRef };
}
