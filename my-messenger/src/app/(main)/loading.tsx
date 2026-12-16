import ChatListFallback from "@/modules/chat/components/chat-list-fallback";
import ChatFallback from "@/modules/chat/components/chat-fallback";

export default function Loading() {
  return (
    <div className="flex">
      <ChatListFallback />
      <ChatFallback />
    </div>
  );
}
