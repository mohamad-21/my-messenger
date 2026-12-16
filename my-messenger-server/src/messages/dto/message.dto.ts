import { Expose } from "class-transformer";
import { ChatType } from "../../chats/chat.interface.js";

export class MessageDto {
  @Expose()
  id: string;

  @Expose()
  chatId: string;

  @Expose()
  userId: string;

  @Expose()
  chatType: ChatType;

  @Expose()
  text: string;

  @Expose()
  imageUrl: string | null;

  @Expose()
  imageKey: string | null;

  @Expose()
  replyTo: string | null;

  @Expose()
  clientMessageId: string | null;

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;
}

export class MessageListItemDto {
  @Expose()
  id: string;

  @Expose()
  chatId: string;

  @Expose()
  user: {
    id: string;
    firstname: string;
    lastname: string | null;
    image: { url: string; key: string } | null;
  };

  @Expose()
  chatType: ChatType;

  @Expose()
  text: string;

  @Expose()
  imageUrl: string | null;

  @Expose()
  imageKey: string | null;

  @Expose()
  replyTo: string | null;

  @Expose()
  isEdited: boolean;

  @Expose()
  clientMessageId: string | null;

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;
}
