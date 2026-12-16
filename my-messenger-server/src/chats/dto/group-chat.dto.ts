import { Expose, Type } from "class-transformer";
import { GroupDto } from "../../groups/dto/group.dto.js";
import { ChatDto } from "./chat.dto.js";

export class GroupChatDto {
  @Type(() => ChatDto)
  @Expose()
  chat: ChatDto;

  @Type(() => GroupDto)
  @Expose()
  group: GroupDto;

  @Expose()
  lastMessageReadId: string | null;

  @Expose()
  lastReadAt: Date | null;

  @Expose()
  joinedAt: Date | null;
}
