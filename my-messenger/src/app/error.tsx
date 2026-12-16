"use client";

import ChatFallback from "@/modules/chat/components/chat-fallback";
import ChatListFallback from "@/modules/chat/components/chat-list-fallback";

export default function Error({ error }: { error: Error }) {
  return (
    <div className="flex">
      <ChatListFallback message={error.message} />
      <ChatFallback />
    </div>
  );
}
