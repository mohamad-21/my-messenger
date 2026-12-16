"use client";

import { useWsEvent, useWsEvents } from "@/components/providers";
import {
  appendMessageToChatCache,
  editMessageInChatCache,
  removeMessageFromChatCache,
} from "@/modules/messages/cache";
import {
  DeletedMessage,
  EditedMessage,
  WsMessage,
} from "@/modules/messages/hooks/use-messages-list";
import { CurrentUser, PresenceUpdate } from "@/modules/user/types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getChatList } from "../api";
import { ChatListItem } from "../types";
import ChatItem from "./chat-item";

export default function ChatList({
  chatlist: initialChatlist,
  user,
}: {
  chatlist: ChatListItem[];
  user: CurrentUser;
}) {
  const client = useQueryClient();

  const { data: chatlist } = useQuery({
    queryKey: ["chat-list"],
    queryFn: getChatList,
    initialData: initialChatlist,
  });

  useWsEvents(
    [
      "newMessage",
      "messageSent",
      "messageDeleted",
      "messageEdited",
      "newMessageRead",
    ],
    () => client.invalidateQueries({ queryKey: ["chat-list"] }),
  );

  useWsEvent<WsMessage>("newMessage", message =>
    appendMessageToChatCache(client, message),
  );
  useWsEvent<WsMessage>("messageSent", message =>
    appendMessageToChatCache(client, message),
  );
  useWsEvent<WsMessage>("savedMessageSent", message =>
    appendMessageToChatCache(client, message),
  );
  useWsEvent<EditedMessage>("messageEdited", message =>
    editMessageInChatCache(client, message),
  );
  useWsEvent<EditedMessage>("newEditedMessage", message =>
    editMessageInChatCache(client, message),
  );
  useWsEvent<DeletedMessage>("messageDeleted", message =>
    removeMessageFromChatCache(client, message),
  );

  return (
    <div className="flex flex-col gap-2 w-full">
      {chatlist.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">
          You have no chats here yet
        </p>
      ) : (
        chatlist.map((chat) => (
          <ChatItem key={chat.link} chat={chat} user={user} />
        ))
      )}
    </div>
  );
}
