"use client";

import { joinFullName } from "@/lib/utils";
import ProfileImage from "@/modules/profile/components/profile-image";
import { CurrentUser } from "@/modules/user/types";
import { Button } from "@/components/ui/button";

import { cn } from "cn";
import { ArrowLeftIcon, EllipsisVerticalIcon } from "lucide-react";
import moment from "moment";
import { useRouter } from "next/navigation";
import { ChatType, SearchChatInfo } from "../types";
import SearchSendMessage from "./search-send-message";

export default function SearchChatView({
  chatInfo,
}: {
  user: CurrentUser;
  chatInfo: SearchChatInfo;
}) {
  const router = useRouter();

  const { chatType, user: chatUser, group } = chatInfo;

  const isPrivate = chatType === ChatType.PRIVATE;

  const title = isPrivate
    ? chatUser
      ? joinFullName(chatUser.profile.firstname, chatUser.profile.lastname)
      : "Chat"
    : (group?.title ?? "Group");

  const imageUrl = isPrivate
    ? chatUser?.profile.images?.[0]?.imageUrl
    : group?.images?.[0]?.imageUrl;

  return (
    <div className="flex flex-col flex-[1.8] min-h-screen relative">
      <div className="flex items-center gap-3 p-4">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          size="icon"
          className="md:hidden"
        >
          <ArrowLeftIcon className="size-5" />
        </Button>
        <ProfileImage src={imageUrl} title={title} size="sm" />
        <div className="flex flex-col">
          <h3 className="text-lg font-medium leading-6">{title}</h3>
          {isPrivate && chatUser ? (
            <span
              className={cn(
                "text-sm",
                chatUser.profile.isOnline
                  ? "text-accent"
                  : "text-muted-foreground",
              )}
              suppressHydrationWarning
            >
              {chatUser.profile.isOnline
                ? "online"
                : `last seen ${chatUser.profile.lastSeenAt
                  ? `${moment(chatUser.profile.lastSeenAt).fromNow()}`
                  : "recently"
                }`}
            </span>
          ) : (
            <span className="text-sm text-muted">
              {group
                ? `${group.membersCount.toLocaleString("en-US")} members`
                : ""}
            </span>
          )}
        </div>

        <Button variant="ghost" className="ml-auto" size="icon">
          <EllipsisVerticalIcon className="size-5" />
        </Button>
      </div>

      <SearchSendMessage chatInfo={chatInfo} />
    </div>
  );
}

export function StaleChatView() {
  return (
    <div
      className={
        "flex-[1.8] min-h-screen border-l border-background-secondary bg-background-secondary hidden md:flex items-center justify-center"
      }
    >
      <h3 className="text-muted-foreground">
        Select a chat to start messaging
      </h3>
    </div>
  );
}
