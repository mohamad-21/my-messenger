"use client";

import ConfirmAlert from "@/components/ui/confirm-alert";
import InfiniteScroll from "@/components/ui/infinite-scroll";
import { ChatType, PrivateChatInfo } from "@/modules/chat/types";
import { CurrentUser } from "@/modules/user/types";
import moment from "moment";
import * as React from "react";
import { RefObject } from "react";
import { useMessagesList } from "../hooks/use-messages-list";
import { ChatMessagesResp, MessageListItem } from "../types";
import MessageItem from "./message-item";

export default function PrivateMessagesList({
  chatMessages,
  user,
  chatInfo,
  containerRef,
}: {
  chatMessages: ChatMessagesResp;
  user: CurrentUser;
  chatInfo: PrivateChatInfo;
  containerRef: RefObject<HTMLDivElement | null>;
}) {
  const { chat } = chatInfo;

  const { messages, isRead, isFetchingNextPage, hasNextPage, activeInfiniteLoad, fetchNextPage, confirmDelete, requestDelete, onDeleteConfirmOpenChange, deleteConfirmId, isDeletingMessage } =
    useMessagesList({
      chatMessages,
      user,
      chatId: chat.id,
      chatType: ChatType.PRIVATE,
      receiverId: chatInfo.user.id,
      initialLastReadAt: chatInfo.user.lastReadAt,
      containerRef,
    });

  return (
    <>
      <div className="flex flex-col flex-1 justify-end">
        {activeInfiniteLoad && (
          <InfiniteScroll
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
            fetchNextPage={fetchNextPage}
          />
        )}
        {messages.map((message, index) => {
          const messageDate = new Date(message.createdAt);
          let isSameYear = true;
          let showDateSeparator = false;
          let replyTo: MessageListItem | undefined = undefined;

          if (index === 0) {
            showDateSeparator = true;
          } else {
            const prevMessageDate = new Date(messages[index - 1].createdAt);
            const isSameDay =
              messageDate.getFullYear() === prevMessageDate.getFullYear() &&
              messageDate.getMonth() === prevMessageDate.getMonth() &&
              messageDate.getDate() === prevMessageDate.getDate();

            isSameYear = messageDate.getFullYear() === prevMessageDate.getFullYear();

            if (!isSameDay) {
              showDateSeparator = true;
            }
          }

          if (message.replyTo) {
            const replyToMessage = messages.find(m => m.id === message.replyTo);
            if (replyToMessage) replyTo = replyToMessage;
          }

          return (
            <React.Fragment key={message.id}>
              {showDateSeparator && (
                <div className="p-2 text-center text-xs text-muted-foreground capitalize">
                  {moment(messageDate).format(`ddd MMM${!isSameYear ? " YYYY" : ""}`)}
                </div>
              )}
              <MessageItem
                key={message.id}
                message={message}
                user={user}
                chatId={chat.id ?? undefined}
                isRead={isRead(message)}
                onDelete={requestDelete}
                replyTo={replyTo}
              />
            </React.Fragment>
          );
        })}

      </div>
      {deleteConfirmId &&
        <ConfirmAlert
          title="Delete message"
          description="Are you sure you want to delete this message?"
          type="destructive"
          onConfirm={confirmDelete}
          onOpenChange={onDeleteConfirmOpenChange}
          disabled={isDeletingMessage}
        />
      }
    </>
  );
}
