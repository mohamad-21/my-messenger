"use client";

import { useWsSend } from "@/components/providers";
import { getApiMessage } from "@/lib/utils";
import { SendPrivateMessage } from "@/modules/messages/types";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import EmojiPicker from "emoji-picker-react";
import { toast } from "@/components/ui/toast";
import {
  FaceSlightlySmilingIcon,
  PaperclipIcon,
  SendHorizontalIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { SyntheticEvent, useRef, useState } from "react";
import { createPrivateChat } from "../actions";
import { ChatType, SearchChatInfo } from "../types";

export default function SearchSendMessage({
  chatInfo,
}: {
  chatInfo: SearchChatInfo;
}) {
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);

  const router = useRouter();
  const send = useWsSend();

  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  async function onSendMessage(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();

    const messageText = text.trim();

    if (!messageText || isSending) return;

    setIsSending(true);

    try {
      if (chatInfo.chatType === ChatType.GROUP) {
        if (!chatInfo.group) {
          toast.add({ title: "Group was not found", type: "error" });
          return;
        }

        router.push(`/${chatInfo.group.id}`);
        return;
      }

      if (!chatInfo.user) {
        toast.add({ title: "User was not found", type: "error" });
        return;
      }

      const chat = await createPrivateChat(chatInfo.user.id);

      send("sendPrivateMessage", {
        chatId: chat.id,
        receiverId: chatInfo.user.id,
        text: messageText,
      } satisfies SendPrivateMessage);

      setText("");
      router.replace(`/${chat.id}`);
    } catch (err) {
      toast.add({ title: getApiMessage(err), type: "error" });
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="sticky bottom-0 mt-auto py-3 pl-3 pr-5 rounded-tl-lg rounded-tr-lg bg-background/80 backdrop-blur-sm">
      <form className="flex items-center gap-3" onSubmit={onSendMessage}>
        <div className="flex items-center gap-2 mt-auto">
          <Button
            variant="ghost"
            size="icon"
            className="flex items-center justify-center"
          >
            <PaperclipIcon className="size-5.5 text-muted" />
          </Button>
        </div>
        <textarea
          ref={inputRef}
          className="outline-none border-none w-full resize-none field-sizing-content max-h-50 scrollbar-none"
          placeholder="Write a message"
          autoFocus
          spellCheck={false}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="mt-auto flex items-center gap-2 ">
          <DropdownMenu>
            <DropdownMenuTrigger>
              <Button variant="ghost" size="icon">
                <FaceSlightlySmilingIcon className="size-6 text-muted" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="p-1">
              <EmojiPicker
                colorScheme="dark"
                className="emoji-picker"
                height={400}
                previewConfig={{ showPreview: false }}
                skinTonesDisabled
                onEmojiClick={(e) => setText((prev) => (prev += e.emoji))}
              />
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            type="submit"
            variant="ghost"
            className="text-accent"
            disabled={!text.trim() || isSending}
            size="icon"
          >
            <SendHorizontalIcon className="size-6" />
          </Button>
        </div>
      </form>
    </div>
  );
}
