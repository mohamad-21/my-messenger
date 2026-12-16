"use client";

import type { CurrentUser } from "@/modules/user/types";
import { useEffect } from "react";
import { useChatStore } from "./chat-store";

export default function ChatStoreProvider({
  user,
  children,
}: {
  user: CurrentUser;
  children: React.ReactNode;
}) {
  useEffect(() => {
    useChatStore.setState({ currentUser: user });
  }, [user]);

  return children;
}
