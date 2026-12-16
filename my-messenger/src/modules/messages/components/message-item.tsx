"use client";

import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "@/components/ui/context-menu";
import { toast } from "@/components/ui/toast";
import { joinFullName } from "@/lib/utils";
import { CurrentUser } from "@/modules/user/types";
import { useChatStore } from "@/store/chat-store";
import { cn } from "cn";
import { CheckCheckIcon, CheckIcon, CopyIcon, PencilIcon, ReplyIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { MessageListItem } from "../types";
import MessageImage from "./message-image";

export default function MessageItem({
  message,
  user,
  chatId,
  isRead = false,
  onDelete,
  replyTo
}: {
  message: MessageListItem;
  user: CurrentUser;
  chatId?: string;
  isRead?: boolean;
  onDelete?: (id: string) => any;
  replyTo?: MessageListItem
}) {
  const [openMenu, setOpenMenu] = useState(false);
  const { openImagePreview, setReplyTo, setEditingMessage } = useChatStore(state => state);

  const isMine = message.user.id === user.id;
  const senderName = joinFullName(message.user.firstname, message.user.lastname);

  const time = Intl.DateTimeFormat("en-us", { timeStyle: "short" }).format(
    new Date(message.createdAt),
  );

  function onCopy() {
    navigator.clipboard.writeText(message.text);
    toast.add({ title: "Message copied.", type: "success" })
  }

  return (
    <ContextMenu onOpenChange={open => setOpenMenu(open)}>
      <ContextMenuTrigger>
        <div className={cn("py-2", openMenu ? "bg-linear-to-l from-transparent via-accent to-transparent" : "")}>
          <div
            className={cn(
              "w-fit min-w-28 max-w-[90%] rounded-md overflow-hidden flex flex-col relative",
              isMine
                ? `${message.imageUrl && !message.text ? "" : "rounded-br-none"} ml-auto ${message.imageUrl && !message.text && !message.replyTo ? "bg-transparent" : "bg-primary"} text-primary-foreground`
                : `${message.imageUrl && !message.text ? "" : "rounded-bl-none"} mr-auto bg-card`,
            )}
          >
            {replyTo && (
              <div className={cn("mx-1 my-1.5 rounded-sm py-1.5 px-2 border-l-5 text-left border-accent bg-accent/40", !replyTo.text && replyTo.imageKey ? "flex items-center gap-1" : "")}>
                {!replyTo.text && replyTo.imageUrl && (
                  <Avatar>
                    <AvatarImage className="rounded-none!" src={replyTo.imageUrl} />
                  </Avatar>
                )}
                <div>
                  <p className="text-sm">{replyTo.user.firstname}</p>
                  <p className="text-sm truncate max-w-50">{!replyTo.text && replyTo.imageUrl ? "📷 Photo" : replyTo.text}</p>
                </div>
              </div>
            )}
            {message.imageUrl && (
              <MessageImage
                src={message.imageUrl}
                onClick={() =>
                  openImagePreview({
                    src: message.imageUrl!,
                    senderSrc: message.user.image?.url,
                    senderName,
                    createdAt: message.createdAt,
                  })
                }
              />
            )}
            <div className={cn("px-2", replyTo ? "pb-1.5" : "py-1.5", !message.text ? "absolute bottom-1 right-2 bg-muted/50 rounded-full" : "")}>
              {message.text && (
                <p className="whitespace-pre-wrap break-all leading-snug">{message.text}</p>
              )}
              <div
                className={cn(
                  "text-xs flex items-center justify-end gap-1",
                  isMine ? "text-right" : "text-left text-muted-foreground",
                )}
              >
                {!!message.isEdited && <span>edited</span>}

                <span suppressHydrationWarning>{time}</span>

                {isMine && (
                  <span>
                    {isRead ? (
                      <CheckCheckIcon className="size-4 leading-0" />
                    ) : (
                      <CheckIcon className="size-4 leading-0" />
                    )}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent side="left">
        <ContextMenuItem
          onClick={() => {
            if (chatId) setReplyTo(chatId, message);
          }}
        >
          <ReplyIcon />
          Reply
        </ContextMenuItem>
        {chatId && message.user.id === user.id && (
          <ContextMenuItem onClick={() => setEditingMessage(chatId, message)}>
            <PencilIcon />
            Edit
          </ContextMenuItem>
        )}
        <ContextMenuItem onClick={onCopy}>
          <CopyIcon />
          Copy
        </ContextMenuItem>
        {message.user.id === user.id && (
          <ContextMenuItem variant="destructive" onClick={() => onDelete?.(message.id)}>
            <Trash2Icon />
            Delete
          </ContextMenuItem>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
}