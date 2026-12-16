import { Expose } from "class-transformer";
import { ChatType } from "../chat.interface.js";

export class ChatListItemDto {
  @Expose()
  id: string;

  @Expose()
  type: ChatType;

  @Expose()
  link: string;

  @Expose()
  title: string;

  @Expose()
  image: { url: string; key: string } | null;

  @Expose()
  isOnline?: boolean;

  @Expose()
  lastMessage: {
    id: string;

    text: string;

    imageUrl: string | null;

    imageKey: string | null;

    user: {
      id: string;
      firstname: string;
      lastname: string | null;
    };

    createdAt: Date;

    updatedAt: Date;
  } | null;

  @Expose()
  isMuted: boolean;

  @Expose()
  lastMessageAt: Date | null;

  @Expose()
  unreadCount: number;
}

export class SearchChatListDto {
  @Expose()
  link: string;

  @Expose()
  title: string;

  @Expose()
  type: ChatType;

  @Expose()
  username: string | null;

  @Expose()
  image: { url: string; key: string } | null;
}
