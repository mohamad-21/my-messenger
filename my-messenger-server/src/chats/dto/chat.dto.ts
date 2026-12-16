import { Expose, Type } from "class-transformer";
import { ValidateIf } from "class-validator";
import { GroupDto } from "../../groups/dto/group.dto.js";
import { PrivateChatUserDto } from "../../users/dto/private-chat-user.dto.js";
import { ChatType } from "../chat.interface.js";

export class ChatDto {
  @Expose()
  id: string | null;

  @Expose()
  type: ChatType;

  @Expose()
  lastMessageId: string | null;

  @Expose()
  lastMessageAt: Date | null;

  @Expose()
  createdAt: Date | null;

  @Expose()
  updatedAt: Date | null;
}

export class SearchChatDto {
  @Expose()
  chatType: ChatType;

  @ValidateIf(o => o.chatType === ChatType.PRIVATE)
  @Type(() => PrivateChatUserDto)
  @Expose()
  user?: PrivateChatUserDto;

  @ValidateIf(o => o.chatType === ChatType.GROUP)
  @Type(() => GroupDto)
  @Expose()
  group?: GroupDto;

  @Expose()
  alreadyCreated: boolean;
}

export class SavedChatDto {
  @Type(() => ChatDto)
  @Expose()
  chat: ChatDto;

  @Expose()
  lastMessageReadId: string | null;

  @Expose()
  lastReadAt: Date | null;
}
