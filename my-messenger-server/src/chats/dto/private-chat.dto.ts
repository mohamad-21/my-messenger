import { Expose, Type } from "class-transformer";
import { PrivateChatUserDto } from "../../users/dto/private-chat-user.dto.js";
import { ChatDto } from "./chat.dto.js";

export class PrivateChatDto {
  @Type(() => ChatDto)
  @Expose()
  chat: ChatDto;

  @Type(() => PrivateChatUserDto)
  @Expose()
  user: PrivateChatUserDto;

  @Expose()
  lastMessageReadId: string | null;

  @Expose()
  lastReadAt: Date | null;
}
