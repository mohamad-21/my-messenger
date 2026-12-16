"use client";

import { useWsSend } from "@/components/providers";
import { getApiMessage, joinFullName } from "@/lib/utils";
import {
  EditMessageDto,
  SendGroupMessage,
  SendPrivateMessage,
  SendSavedMessage,
} from "@/modules/messages/types";
import { useChatStore } from "@/store/chat-store";
import { useTypingStatus } from "../hooks/use-typing-status";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { removeUploadedPhoto, uploadPhoto } from "@/modules/main/actions";
import EmojiPicker from "emoji-picker-react";
import {
  CheckIcon,
  FaceSlightlySmilingIcon,
  PaperclipIcon,
  ReplyIcon,
  SendHorizonalIcon,
  SendHorizontalIcon,
  XIcon,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ChangeEvent,
  InputEvent,
  KeyboardEvent,
  SyntheticEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPrivateChat } from "../actions";
import {
  ChatType,
  GroupChatInfo,
  PrivateChatInfo,
  SavedChatInfo,
} from "../types";
import { AxiosError } from "axios";

const MAX_IMAGE_SIZE = 2_000_000;

export default function SendMessage({
  chatInfo,
  onMessageSent,
}: {
  chatInfo: PrivateChatInfo | GroupChatInfo | SavedChatInfo;
  onMessageSent?: () => any;
}) {
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [photo, setPhoto] = useState<null | { tempUrl?: string; file?: File }>(
    null,
  );

  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const send = useWsSend();
  const router = useRouter();
  const { notify: notifyTyping, stop: stopTyping } = useTypingStatus(chatInfo);

  const { replyTo: reply, clearReplyTo, currentUser, editingMessage, clearEditingMessage } = useChatStore((state) => state);

  const activeReply = reply?.chatId === chatInfo.chat.id ? reply.message : null;

  const isEditingInCurrentChat = editingMessage && editingMessage.chatId === chatInfo.chat.id;

  function onInput(event: InputEvent<HTMLTextAreaElement>) {
    const value = event.currentTarget.value;

    setText(value);
    notifyTyping(value);
  }

  async function sendMessage(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();

    const messageText = text.trim();
    if (!messageText && !photo?.file) return;

    setIsSending(true);

    try {
      let imageUrl,
        imageKey = undefined;

      if (photo?.file) {
        const upload = await uploadPhoto(photo.file);

        if (!upload) {
          throw new AxiosError("Failed to upload photo");
        }

        imageUrl = upload.data?.ufsUrl;
        imageKey = upload.data?.key;
      }

      if (chatInfo.chat.type === ChatType.SAVED) {
        send("sendSavedMessage", {
          chatId: chatInfo.chat.id,
          text: messageText,
          imageUrl,
          imageKey,
          replyToMessageId: activeReply?.id,
        } satisfies SendSavedMessage);
      }

      if (chatInfo.chat.type === ChatType.PRIVATE) {
        const info = chatInfo as PrivateChatInfo;

        let chatId = info.chat.id;
        let createdChat = false;

        if (!chatId) {
          const chat = await createPrivateChat(info.user.id);

          if (!chat) {
            toast.add({
              title: "Could not start the chat, please try again",
              type: "error",
            });
            return;
          }

          chatId = chat.id;
          createdChat = true;
        }

        send("sendPrivateMessage", {
          chatId,
          receiverId: info.user.id,
          text: messageText,
          imageUrl,
          imageKey,
          replyToMessageId: activeReply?.id,
        } satisfies SendPrivateMessage);

        if (createdChat) {
          router.replace(`/${chatId}`);
        }
      }

      if (chatInfo.chat.type === ChatType.GROUP) {
        const info = chatInfo as GroupChatInfo;

        if (!info.chat.id) {
          toast.add({
            title: "Join the group before sending a message",
            type: "error",
          });
          return;
        }

        send("sendGroupMessage", {
          chatId: info.chat.id,
          groupId: info.group.id,
          text: messageText,
          imageUrl,
          imageKey,
          replyToMessageId: activeReply?.id,
        } satisfies SendGroupMessage);
      }

      stopTyping();
      setText("");
      clearReplyTo();
      onMessageSent?.();
      inputRef.current?.focus();
      if (photo) {
        setPhoto(null);
      }
    } catch (err) {
      console.error(err);
      toast.add({ title: getApiMessage(err), type: "error" });
    } finally {
      setIsSending(false);
    }

  }

  async function editMessage() {
    if (!editingMessage) return;

    const messageText = text.trim();

    setIsSending(true);

    try {
      let image: any = undefined;

      if (photo?.file) {
        const upload = await uploadPhoto(photo.file);

        if (!upload || !upload.data) {
          throw new AxiosError("Failed to upload photo");
        }

        if (editingMessage.message.imageKey) {
          await removeUploadedPhoto(editingMessage.message.imageKey);
        }

        image = {
          url: upload.data.ufsUrl,
          key: upload.data.key
        }
      }

      if (chatInfo.chat.type === ChatType.PRIVATE) {
        const info = chatInfo as PrivateChatInfo;

        let chatId = info.chat.id!;

        send("editMessage", {
          chatId,
          messageId: editingMessage.message.id,
          chatType: ChatType.PRIVATE,
          receiverId: info.user.id,
          text: messageText,
          image,
        } satisfies EditMessageDto);
      }

      if (chatInfo.chat.type === ChatType.SAVED) {
        const info = chatInfo as SavedChatInfo;

        let chatId = info.chat.id!;

        send("editMessage", {
          chatId,
          messageId: editingMessage.message.id,
          chatType: ChatType.SAVED,
          text: messageText,
          image,
        } satisfies EditMessageDto);
      }

      if (chatInfo.chat.type === ChatType.GROUP) {
        const info = chatInfo as GroupChatInfo;

        let chatId = info.chat.id!;

        send("editMessage", {
          chatId,
          messageId: editingMessage.message.id,
          chatType: ChatType.GROUP,
          groupId: info.group.id,
          text: messageText,
          image,
        } satisfies EditMessageDto);
      }

      stopTyping();
      setText("");
      inputRef.current?.focus();
      if (photo) {
        setPhoto(null);
      }
      clearEditingMessage();
    } catch (err) {
      console.error(err);
      toast.add({ title: getApiMessage(err), type: "error" });
    } finally {
      setIsSending(false);
    }
  }

  async function onPickPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";

    if (!file) return;

    if (file.size > MAX_IMAGE_SIZE) {
      toast.add({
        title: "Image size cannot be bigger than 1MB",
        type: "error",
      });
      return;
    }

    const temp = URL.createObjectURL(file);

    setPhoto({ file, tempUrl: temp });
  }

  function handleOnKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.altKey && e.key === "Enter") {
      formRef.current?.requestSubmit();
    }
  }

  useEffect(() => {
    if (activeReply) {
      inputRef.current?.focus();
      if (editingMessage) {
        clearEditingMessage();
        setText("");
      }
    }
  }, [activeReply]);

  useEffect(() => {
    if (isEditingInCurrentChat) {
      inputRef.current?.focus();
      setText(editingMessage.message.text);

      if (activeReply) clearReplyTo();
    }
  }, [editingMessage]);

  return (
    <>
      <div className="sticky bottom-0 z-1 mt-2 pb-4 backdrop-blur overflow-hidden">
        <div className="absolute -bottom-5 left-0 right-0 bg-background/65 backdrop-blur-xs h-full w-full"></div>
        <div className="bg-card py-1.5 px-2 rounded-xl w-full relative flex flex-col">
          {activeReply && (
            <div className="flex items-center gap-2 pl-2 py-1.5">
              <ReplyIcon className="size-5 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1 grid gap-0.5">
                <p className="text-xs font-medium">
                  Reply to {""}
                  {activeReply.user.id === currentUser?.id
                    ? "yourself"
                    : joinFullName(
                      activeReply.user.firstname,
                      activeReply.user.lastname,
                    )}
                </p>
                <p className="text-xs text-muted-foreground truncate max-w-[90%]">
                  {activeReply.text || (activeReply.imageUrl ? "📷 Photo" : "")}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={clearReplyTo}
              >
                <XIcon className="size-4" />
              </Button>
            </div>
          )}
          {isEditingInCurrentChat && (
            <div className="flex items-center gap-2 pl-2 py-1.5">
              <ReplyIcon className="size-5 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1 grid gap-0.5">
                <p className="text-xs font-medium">
                  Edit message
                </p>
                <p className="text-xs text-muted-foreground truncate max-w-[90%]">
                  {editingMessage.message.text}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => {
                  clearEditingMessage();
                  setText("");
                }}
              >
                <XIcon className="size-4" />
              </Button>
            </div>
          )}
          <form
            className="flex items-center gap-2"
            id="send-message-form"
            ref={formRef}
            onSubmit={sendMessage}
          >
            <div className="flex items-center gap-2 mt-auto">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onPickPhoto}
              />
              <Button
                variant="ghost"
                size="icon"
                disabled={isSending}
                className="flex items-center justify-center"
                onClick={() => fileRef.current?.click()}
              >
                <PaperclipIcon className="size-5.5 text-muted-foreground" />
              </Button>
            </div>
            <textarea
              ref={inputRef}
              className="outline-none border-none w-full resize-none field-sizing-content max-h-50 scrollbar-none break-all"
              placeholder="Message"
              autoFocus
              spellCheck={false}
              value={text}
              onInput={onInput}
              onKeyDown={handleOnKeyDown}
            />
            <div className="mt-auto flex items-center gap-2 ">
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={<Button variant="ghost" size="icon" />}
                >
                  <FaceSlightlySmilingIcon className="size-6 text-muted-foreground" />
                </DropdownMenuTrigger>
                <DropdownMenuContent className="scale-95 min-w-87.5">
                  <EmojiPicker
                    colorScheme="dark"
                    className="emoji-picker max-w-full"
                    height={400}
                    width={400}
                    previewConfig={{ showPreview: false }}
                    skinTonesDisabled
                    onEmojiClick={(e) => setText((prev) => (prev += e.emoji))}
                  />
                </DropdownMenuContent>
              </DropdownMenu>
              {isEditingInCurrentChat ? (
                <Button
                  variant="ghost"
                  className="text-primary"
                  disabled={Boolean(!editingMessage.message.imageUrl && !text.trim() && !photo) || isSending}
                  size="icon"
                  onClick={editMessage}
                >
                  {isSending ? (
                    <Spinner className="size-6" />
                  ) : (
                    <CheckIcon className="size-6" />
                  )}
                </Button>
              ) : (
                <Button
                  type="submit"
                  variant="ghost"
                  className="text-primary"
                  disabled={!text.trim() || isSending}
                  size="icon"
                >
                  {isSending ? (
                    <Spinner className="size-6" />
                  ) : (
                    <SendHorizontalIcon className="size-6" />
                  )}
                </Button>
              )}
            </div>
          </form>
        </div>
      </div>
      {!!photo?.tempUrl && (
        <Dialog defaultOpen onOpenChange={() => setPhoto(null)}>
          <DialogContent className="flex flex-col min-w-screen min-h-screen">
            <DialogHeader className="relative flex-2">
              <Image
                fill
                src={photo?.tempUrl!}
                objectFit="contain"
                alt="post photo"
              />
            </DialogHeader>
            <div className="px-4 py-4">
              <div className="space-y-3 max-w-2xl mx-auto">
                <Textarea
                  ref={inputRef}
                  className="outline-none border-none w-full resize-none field-sizing-content max-h-50 scrollbar-none break-all"
                  placeholder="Enter text"
                  spellCheck={false}
                  value={text}
                  onInput={onInput}
                  onKeyDown={handleOnKeyDown}
                />
                <DialogFooter>
                  <Button
                    variant="ghost"
                    onClick={() => setPhoto(null)}
                    disabled={isSending}
                  >
                    Cancel
                  </Button>

                  {isEditingInCurrentChat ? (
                    <Button
                      disabled={Boolean(!editingMessage.message.imageUrl && !text.trim() && !photo) || isSending}
                      onClick={editMessage}
                    >
                      {isSending ? (
                        <><Spinner /> Updating...</>
                      ) : (
                        <><CheckIcon className="size-5" /> Edit</>
                      )}
                    </Button>
                  ) : (
                    <Button
                      type="submit"
                      form="send-message-form"
                      disabled={isSending}
                    >
                      {isSending && <Spinner />} Send <SendHorizonalIcon />
                    </Button>
                  )}
                </DialogFooter>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

export function SuspenseSendMessage() {
  return (
    <div className="mb-4 bg-card sticky bottom-0 mt-2 py-1.5 px-2 rounded-xl">
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 mt-auto">
          <Button
            variant="ghost"
            size="icon"
            className="flex items-center justify-center"
          >
            <PaperclipIcon className="size-5.5 text-muted-foreground" />
          </Button>
        </div>
        <textarea
          className="outline-none border-none w-full resize-none field-sizing-content max-h-50 scrollbar-none break-all"
          placeholder="Message"
          readOnly
          disabled
        />
        <div className="mt-auto flex items-center gap-2 ">
          <DropdownMenu>
            <Button variant="ghost" size="icon">
              <FaceSlightlySmilingIcon className="size-6 text-muted-foreground" />
            </Button>
          </DropdownMenu>
          <Button variant="ghost" className="text-primary" size="icon" disabled>
            <SendHorizontalIcon className="size-6" />
          </Button>
        </div>
      </div>
    </div>
  );
}
