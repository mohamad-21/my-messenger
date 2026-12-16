import { getPrivateMessages } from "@/modules/messages/api";
import { ChatMessagesResp } from "@/modules/messages/types";
import { CurrentUser } from "@/modules/user/types";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getChatInfo } from "../api";
import {
  ChatType,
  GroupChatInfo,
  PrivateChatInfo,
  SavedChatInfo,
} from "../types";
import ChatFallback from "./chat-fallback";
import PrivateChatView from "./private-chat-view";
import SavedChatView from "./saved-chat-view";

async function ChatViewSuspense({
  user,
  chatId,
}: {
  user: CurrentUser;
  chatId: string;
}) {
  let chatInfo: PrivateChatInfo | GroupChatInfo | SavedChatInfo;

  try {
    chatInfo = await getChatInfo(chatId);
  } catch {
    notFound();
  }

  if (!chatInfo) notFound();

  let chatMessages: ChatMessagesResp = {
    messages: [],
    nextCursor: null,
  };

  if (chatInfo.chat.id) {
    chatMessages = await getPrivateMessages(chatInfo.chat.id);
  }

  switch (chatInfo.chat.type) {
    case ChatType.PRIVATE:
      return (
        <PrivateChatView
          user={user}
          chatInfo={chatInfo as PrivateChatInfo}
          chatMessages={chatMessages}
        />
      );

    case ChatType.SAVED:
      return (
        <SavedChatView
          user={user}
          chatInfo={chatInfo as SavedChatInfo}
          chatMessages={chatMessages}
        />
      );

    default:
      notFound();
  }
}

export default async function ChatViewWrapper({
  user,
  chatId,
}: {
  user: CurrentUser;
  chatId: string;
}) {
  return (
    <Suspense name={chatId} fallback={<ChatFallback />}>
      <ChatViewSuspense user={user} chatId={chatId} />
    </Suspense>
  );
}
