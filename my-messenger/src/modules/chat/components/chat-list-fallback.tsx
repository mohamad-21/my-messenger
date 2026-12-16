import { Skeleton } from "@/components/ui/skeleton";
import { ChatListContainer } from "./chat-list-wrapper";
import { Badge } from "@/components/ui/badge";

export default function ChatListFallback({ message }: { message?: string }) {
  return (
    <ChatListContainer>
      {message ? (
        <div className="h-10 flex items-center justify-center">
          <Badge variant="destructive">
            {message}
          </Badge>
        </div>
      ) : (
        <Skeleton className="h-10 w-full rounded-xl bg-background" />
      )}
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="flex items-center gap-3 py-1.5">
          <Skeleton className="size-12 shrink-0 rounded-full bg-background" />
          <div className="flex flex-col gap-2 w-full">
            <Skeleton className="h-3 w-2/5 pl-1.5 py-1.5 bg-background" />
            <Skeleton className="h-3 w-4/5 bg-background" />
          </div>
        </div>
      ))}
    </ChatListContainer>
  );
}
