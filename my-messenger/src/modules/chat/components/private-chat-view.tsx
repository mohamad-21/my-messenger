"use client";

import { joinFullName } from "@/lib/utils";
import PrivateMessagesList from "@/modules/messages/components/private-messages-list";
import { ChatMessagesResp } from "@/modules/messages/types";
import { useChatHasMessages } from "@/modules/messages/hooks/use-messages-list";
import ProfileImage from "@/modules/profile/components/profile-image";
import { CurrentUser } from "@/modules/user/types";

import { Button } from "@/components/ui/button";
import ConfirmAlert from "@/components/ui/confirm-alert";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import ShowProfileInfoModal from "@/modules/profile/components/show-profile-info-modal";
import { InfiniteData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import {
  ArrowLeftIcon,
  BellIcon,
  BellOffIcon,
  BroomIcon,
  EllipsisVerticalIcon,
  Trash2Icon,
  UserPlusIcon
} from "lucide-react";
import moment from "moment";
import { useState } from "react";
import { changeChatNotification, clearChatHistory } from "../actions";
import { getChatList } from "../api";
import { usePrivateChatView } from "../hooks/use-private-chat-view";
import { PrivateChatInfo } from "../types";
import ChatHeader from "./chat-header";
import SendMessage from "./send-message";
import { toast } from "@/components/ui/toast";

export default function PrivateChatView({
  user,
  chatInfo,
  chatMessages,
}: {
  user: CurrentUser;
  chatInfo: PrivateChatInfo;
  chatMessages: ChatMessagesResp;
}) {

  const [openClearHistoryConfirm, setOpenClearHistoryConfirm] = useState(false);

  const {
    profile,
    isOnline,
    lastSeenAt,
    isTypingChatUser,
    openProfileModal,
    setOpenProfileModal,
    openDeleteChatConfirm,
    setOpenDeleteChatConfirm,
    isPending,
    onDeleteChat,
    containerRef,
    goHome,
  } = usePrivateChatView(chatInfo, user.id);

  const queryClient = useQueryClient();

  const { data: chatlist, refetch: revalidateChatlist } = useQuery({
    queryKey: ["chat-list"],
    queryFn: getChatList
  });

  const clearHistoryMutation = useMutation({
    mutationFn: (chatId: string) => clearChatHistory(chatId),
    onMutate: async (chatId) => {
      const queryKey = ["messages", chatId];

      await queryClient.cancelQueries({ queryKey });

      const previous = queryClient.getQueryData<InfiniteData<ChatMessagesResp>>(queryKey);

      queryClient.setQueryData<InfiniteData<ChatMessagesResp>>(queryKey, old => ({
        pages: [{ messages: [], nextCursor: null }],
        pageParams: old?.pageParams?.length ? [old.pageParams[0]] : [{ createdAt: null, id: null }],
      }));

      return { previous, chatId };
    },
    onError: (_error, _chatId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["messages", context.chatId], context.previous);
      }

      toast.add({ title: "Could not clear chat history", type: "error" });
    },
    onSuccess: () => {
      revalidateChatlist();
    },
    onSettled: () => {
      setOpenClearHistoryConfirm(false);
    }
  });

  const isMuted = chatlist?.find(c => c.id === chatInfo.chat.id)?.isMuted;
  const hasMessages = useChatHasMessages(chatInfo.chat.id, chatMessages);

  return (
    <div className="w-full h-screen flex flex-col scrollbar-thin scrollbar-thumb-muted overflow-auto" ref={containerRef}>
      <div
        className="flex flex-col justify-between flex-1 w-full mx-auto max-w-4xl px-4"
      >
        <ChatHeader>
          <Button
            variant="ghost"
            onClick={goHome}
            size="icon-sm"
            className="md:hidden"
          >
            <ArrowLeftIcon className="size-5" />
          </Button>
          <div
            className="flex items-center gap-2.5 cursor-pointer flex-1"
            onClick={() => setOpenProfileModal(true)}
          >
            <ProfileImage
              src={profile.images[0]?.imageUrl}
              title={profile.firstname}
              className="pointer-events-none"
              size="xs"
            />
            <div className="flex flex-col">
              <h3 className="text-base font-medium leading-5">
                {joinFullName(profile.firstname, profile.lastname)}
              </h3>
              <span
                className={cn(
                  "text-sm",
                  isOnline ? "text-sky-300" : "text-muted-foreground",
                )}
                suppressHydrationWarning
              >
                {isTypingChatUser ? "Is typing..." : isOnline ? "online" : `last seen ${lastSeenAt ? moment(lastSeenAt).fromNow() : "recently"}`
                }
              </span>
            </div>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon" />}>
              <EllipsisVerticalIcon className="size-5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-50">
              {chatInfo.chat.id && (
                <DropdownMenuItem onClick={() => {
                  changeChatNotification(chatInfo.chat.id!, !isMuted)
                    .then(() => revalidateChatlist())
                }}>
                  {!isMuted ? (
                    <>
                      <BellIcon className="size-5" />
                      <p>Mute</p>
                    </>
                  ) : (
                    <>
                      <BellOffIcon className="size-5" />
                      <p>Unmute</p>
                    </>
                  )}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => toast.add({ title: "this action is not available yet" })}>
                <UserPlusIcon className="size-5" />
                <p>Add to contacts</p>
              </DropdownMenuItem>
              {chatInfo.chat.id && hasMessages && (
                <DropdownMenuItem onClick={() => setOpenClearHistoryConfirm(true)}>
                  <BroomIcon className="size-5" />
                  <p>Clear history</p>
                </DropdownMenuItem>
              )}
              {chatInfo.chat.id && (
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => setOpenDeleteChatConfirm(true)}
                >
                  <Trash2Icon className="size-5 text-danger" />
                  <p>Delete chat</p>
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </ChatHeader>

        <PrivateMessagesList
          chatMessages={chatMessages}
          user={user}
          chatInfo={chatInfo}
          containerRef={containerRef}
        />
        <SendMessage
          chatInfo={chatInfo}
          onMessageSent={() => containerRef.current?.scrollTo({ top: containerRef.current?.scrollHeight })}
        />
      </div>

      {openDeleteChatConfirm &&
        <ConfirmAlert
          title="Delete chat"
          description="Are you sure you want to delete this chat?"
          disabled={isPending}
          onConfirm={onDeleteChat}
          type="destructive"
        />
      }
      {openProfileModal &&
        <ShowProfileInfoModal
          chatInfo={chatInfo}
          user={chatInfo.user}
          isMuted={isMuted}
          onOpenChange={() => setOpenProfileModal(false)}
          onNotifUpdate={revalidateChatlist}
        />
      }
      {openClearHistoryConfirm &&
        <ConfirmAlert
          title="Clear History"
          description="Are you sure you want to clear history?"
          onOpenChange={() => setOpenClearHistoryConfirm(false)}
          onConfirm={() => clearHistoryMutation.mutate(chatInfo.chat.id!)}
          disabled={clearHistoryMutation.isPending}
          type="destructive"
        />
      }
    </ div>
  );
}

export function StaleChatView() {
  return (
    <div
      className="w-full min-h-screen bg-background hidden md:flex items-center justify-center"
    >
      <h3 className="text-muted-foreground">
        Select a chat to start messaging
      </h3>
    </div>
  );
}