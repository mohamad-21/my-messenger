"use client";

import { Button } from "@/components/ui/button";
import { ChatMessagesResp } from "@/modules/messages/types";
import ProfileImage from "@/modules/profile/components/profile-image";
import { CurrentUser } from "@/modules/user/types";
import { ArrowLeftIcon } from "lucide-react";
import { GroupChatInfo } from "../types";
import { useGroupChatView } from "../hooks/use-group-chat-view";
import SendMessage from "./send-message";

export default function GroupChatView({
  chatInfo,
}: {
  user: CurrentUser;
  chatInfo: GroupChatInfo;
  chatMessages: ChatMessagesResp;
}) {
  const { group, goBack } = useGroupChatView(chatInfo);

  return (
    <div className="flex flex-col flex-[1.8] h-screen relative">
      <div className="flex items-center gap-3 p-4">
        <Button
          variant="ghost"
          onClick={goBack}
          size="icon"
          className="md:hidden"
        >
          <ArrowLeftIcon className="size-5" />
        </Button>
        <ProfileImage
          src={group.images?.[0]?.imageUrl}
          title={group.title}
          size="sm"
        />
        <div className="flex flex-col">
          <h3 className="text-lg font-medium leading-6">{group.title}</h3>
          <span className="text-sm text-muted">
            {group.membersCount.toLocaleString("en-US")} members
          </span>
        </div>
      </div>

      <SendMessage chatInfo={chatInfo} />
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
