import { UserDetails } from "../user/types";

export type Chat = {
  id: string;
  type: ChatType;
  lastMessageId: string | null;
  lastMessageAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type ChatListItem = {
  id: string;
  type: ChatType;
  link: string;
  title: string;
  image: { url: string; key: string } | null;
  lastMessage: {
    id: string;
    text: string;
    imageUrl: string | null;
    imageKey: string | null;
    user: { id: string; firstname: string; lastname: string | null };
    createdAt: Date;
    updatedAt: Date;
  } | null;
  isOnline?: boolean;
  isMuted: boolean;
  lastMessageAt: Date | null;
  unreadCount: number;
};

export type ChatInfoResp = {
  chat: {
    type: ChatType;
  };
};

export type PrivateChatInfo = {
  chat: {
    id: string | null;
    type: ChatType.PRIVATE;
    lastMessageId: string | null;
    lastMessageAt: Date | null;
    createdAt: Date | null;
    updatedAt: Date | null;
  };
  user: UserDetails & {
    lastMessageReadId: string | null;
    lastReadAt: Date | null;
  };
  lastMessageReadId: string | null;
  lastReadAt: Date | null;
};

export type GroupChatInfo = {
  chat: {
    id: string | null;
    type: ChatType.GROUP;
    lastMessageId: string | null;
    lastMessageAt: Date | null;
    createdAt: Date | null;
    updatedAt: Date | null;
  };
  group: GroupInfo;
  lastMessageReadId: string | null;
  lastReadAt: Date | null;
  joinedAt: Date;
};

export type SavedChatInfo = {
  chat: {
    id: string;
    type: ChatType.SAVED;
    lastMessageId: string | null;
    lastMessageAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  };
  lastMessageReadId: string | null;
  lastReadAt: Date | null;
};

export type SearchChatItem = {
  link: string;
  type: ChatType;
  title: string;
  username: string | null;
  image: { url: string; key: string } | null;
};

export type SearchChatInfo = {
  chatType: ChatType;
  user?: UserDetails;
  group?: GroupInfo;
  alreadyCreated: boolean;
};

export type GroupInfo = {
  id: string;
  title: string;
  description: string | null;
  images: GroupImage[];
  membersCount: number;
};

export type GroupImage = {
  id: string;
  imageUrl: string;
  imageKey: string;
  createdAt: Date;
  updatedAt: Date;
};

export enum ChatType {
  PRIVATE = "private",
  GROUP = "group",
  SAVED = "saved",
}
