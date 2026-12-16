"use client";

import { Button } from "@/components/ui/button";
import { useChatTypingIndicator } from "@/modules/chat/hooks/use-chat-typing-indicator";
import ProfileImage from "@/modules/profile/components/profile-image";
import { CurrentUser } from "@/modules/user/types";
import { cn } from "cn";
import { BookmarkIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChatListItem, ChatType } from "../types";

export default function ChatItem({
  chat,
  user,
  onClick,
}: {
  chat: ChatListItem;
  user: CurrentUser;
  onClick?: () => any;
}) {
  const pathname = usePathname();
  const isTypingChatUser = useChatTypingIndicator(chat.id, user.id);

  const href = `/${chat.link}`;

  const unreadCount = chat.unreadCount ?? 0;

  return (
    <Button
      variant={href === pathname ? "default" : "ghost"}
      size="lg"
      className={cn(
        "flex items-center gap-3 w-full pl-1.5 py-1.5 h-auto rounded-3xl",
      )}
      onClick={onClick}
      render={<Link href={href} />}
      nativeButton={false}
    >
      {chat.type === ChatType.SAVED ? (
        <div
          className={cn(
            "size-12 rounded-full flex items-center justify-center shrink-0",
            "bg-primary",
          )}
        >
          <BookmarkIcon className={cn("size-6 fill-primary-foreground")} />
        </div>
      ) : (
        <ProfileImage showOnline={chat.isOnline} src={chat.image?.url} size="sm" title={chat.title} />
      )}
      <div className="flex flex-col w-full min-w-0">
        <div className="flex items-center justify-between gap-2 w-full">
          <div className="grid min-w-0">
            <h3 className="text-base font-medium truncate">{chat.title}</h3>
          </div>
          {chat.lastMessageAt && (
            <span
              className={cn(
                "text-xs shrink-0",
                pathname === href ? "" : "text-muted-foreground",
              )}
              suppressHydrationWarning
            >
              {Intl.DateTimeFormat("en-us", {
                timeStyle: "short",
              }).format(new Date(chat.lastMessageAt))}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 w-full">
          <div className="grid min-w-0">
            {chat.lastMessage && (
              <p
                className={cn(
                  "text-sm truncate",
                  pathname === href ? "" : "text-muted-foreground",
                )}
              >
                {isTypingChatUser ? (
                  "Is typing..."
                ) : (
                  <>
                    {chat.lastMessage.user.id === user.id && "you: "}
                    {chat.lastMessage.text ||
                      (chat.lastMessage.imageUrl ? "📷 Photo" : "")}
                  </>
                )}
              </p>
            )}
          </div>

          {unreadCount > 0 && (
            <span className={cn("shrink-0 min-w-5 h-5 px-1.5 rounded-full text-xs font-medium flex items-center justify-center", chat.isMuted ? "dark:bg-muted-foreground dark:text-muted bg-foreground/40 text-muted-foreground" : "bg-primary text-foreground")}>
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </div>
      </div>
    </Button>
  );
}
