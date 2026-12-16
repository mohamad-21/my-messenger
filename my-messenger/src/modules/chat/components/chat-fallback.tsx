import { Skeleton } from "@/components/ui/skeleton";
import ChatHeader from "./chat-header";
import { SuspenseSendMessage } from "./send-message";
import { Badge } from "@/components/ui/badge";

export default function ChatFallback() {
  return (
    <div className="w-full h-screen flex flex-col">
      <div
        className="flex flex-col justify-between flex-1 w-full mx-auto max-w-4xl px-4"
      >
        <ChatHeader>
          <Skeleton className="size-11 bg-background rounded-full" />
          <div className="space-y-2.5">
            <Skeleton className="h-3 w-32 bg-background" />
            <Skeleton className="h-3 w-28 bg-background" />
          </div>
        </ChatHeader>
        <div className="flex items-center justify-center flex-1">
          <span className="text-lg text-muted-foreground font-bold">...</span>
        </div>
        <SuspenseSendMessage />
      </div>
    </div>
  );
}
