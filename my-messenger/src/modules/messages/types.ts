import { ChatType } from "../chat/types";

export interface Message {
  id: string;
  chatId: string;
  userId: string;
  chatType: ChatType;
  text: string;
  imageUrl: string | null;
  imageKey: string | null;
  replyTo: string | null;
  isEdited: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface MessageListItem {
  id: string;
  chatId?: string;
  chatType?: ChatType;
  user: {
    id: string;
    firstname: string;
    lastname: string | null;
    image: { url: string; key: string } | null;
  };
  text: string;
  imageUrl: string | null;
  imageKey: string | null;
  replyTo: string | null;
  clientMessageId?: string | null;
  isEdited: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const MESSAGES_PAGE_SIZE = 10;

export type MessagesCursor = { createdAt: string | Date | null; id: string | null };

export interface ChatMessagesResp {
  messages: MessageListItem[];
  nextCursor: MessagesCursor | null;
}

export interface SendPrivateMessage {
  chatId: string;
  receiverId: string;
  text: string;
  imageUrl?: string;
  imageKey?: string;
  replyToMessageId?: string;
  clientMessageId?: string;
}

export interface SendGroupMessage {
  chatId: string;
  groupId: string;
  text: string;
  imageUrl?: string;
  imageKey?: string;
  replyToMessageId?: string;
  clientMessageId?: string;
}

export interface UpdateTypingStatus {
  chatId: string;
  isTyping: boolean;
  chatType: ChatType;
  receiverId?: string;
  groupId?: string;
}

export interface MarkAsReadMessageDto {
  chatId: string;
  messageId: string;
  chatType: ChatType;
  receiverId?: string;
  groupId?: string;
}

export interface EditMessageDto {
  chatId: string;
  messageId: string;
  chatType: ChatType;
  receiverId?: string;
  groupId?: string;
  image?: {
    key: string;
    url: string;
  }
  text: string;
}

export interface UpdateWsInGroupDto {
  groupId: string;
  isOpened: boolean;
}

export interface DeleteMessageDto {
  chatId: string;
  messageId: string;
  chatType: ChatType;
  receiverId?: string;
  groupId?: string;
}

export interface NotifyProfilePhotoChangeDto {
  imageUrl: string;
  imageKey: string;
}

export interface SendSavedMessage {
  chatId: string;
  text: string;
  imageUrl?: string;
  imageKey?: string;
  replyToMessageId?: string;
  clientMessageId?: string;
}
