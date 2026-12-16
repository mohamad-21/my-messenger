"use client";

import { Button } from "@/components/ui/button";
import SavedMessagesList from "@/modules/messages/components/saved-messages-list";
import { ChatMessagesResp } from "@/modules/messages/types";
import { useChatHasMessages } from "@/modules/messages/hooks/use-messages-list";
import { CurrentUser } from "@/modules/user/types";
import { ArrowLeftIcon, BookmarkIcon, BroomIcon, EllipsisVerticalIcon } from "lucide-react";
import { SavedChatInfo } from "../types";
import { useSavedChatView } from "../hooks/use-saved-chat-view";
import ChatHeader from "./chat-header";
import SendMessage from "./send-message";
import { InfiniteData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getChatList } from "../api";
import { clearChatHistory } from "../actions";
import { useState } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import ConfirmAlert from "@/components/ui/confirm-alert";
import { toast } from "@/components/ui/toast";

export default function SavedChatView({
  user,
  chatInfo,
  chatMessages,
}: {
  user: CurrentUser;
  chatInfo: SavedChatInfo;
  chatMessages: ChatMessagesResp;
}) {
  const [openClearHistoryConfirm, setOpenClearHistoryConfirm] = useState(false);

  const { goHome, containerRef } = useSavedChatView();
  const hasMessages = useChatHasMessages(chatInfo.chat.id, chatMessages);

  const queryClient = useQueryClient();

  const { refetch: revalidateChatlist } = useQuery({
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

  return (
    <div className="w-full h-screen flex flex-col scrollbar-thin scrollbar-thumb-muted overflow-auto" ref={containerRef}>
      <div
        className="flex flex-col justify-between flex-1 w-full mx-auto max-w-4xl px-4"
      >
        <ChatHeader>
          <Button
            variant="ghost"
            onClick={goHome}
            size="icon"
            className="md:hidden"
          >
            <ArrowLeftIcon className="size-5" />
          </Button>
          <div className="flex items-center gap-2.5 flex-1">
            <div className="size-11 rounded-full bg-primary flex items-center justify-center">
              <BookmarkIcon className="size-5 fill-primary-foreground text-primary-foreground" />
            </div>
            <h3 className="text-base font-medium leading-5">
              Saved Messages
            </h3>
          </div>

          {chatInfo.chat.id && hasMessages && (
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="ghost" size="icon" />}>
                <EllipsisVerticalIcon className="size-5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-50">
                <DropdownMenuItem onClick={() => setOpenClearHistoryConfirm(true)}>
                  <BroomIcon className="size-5" />
                  <p>Clear history</p>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </ChatHeader>

        <SavedMessagesList
          chatMessages={chatMessages}
          user={user}
          chatInfo={chatInfo}
          containerRef={containerRef}
        />
        <SendMessage chatInfo={chatInfo} />
      </div>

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
    </div>
  );
}
