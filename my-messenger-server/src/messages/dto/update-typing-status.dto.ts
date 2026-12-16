import { IsBoolean, IsEnum, IsUUID, ValidateIf } from "class-validator";
import { ChatType } from "../../chats/chat.interface.js";

export class UpdateTypingStatusDto {
  @IsUUID()
  chatId: string;

  @IsBoolean()
  isTyping: boolean;

  @IsEnum(ChatType)
  chatType: ChatType;

  @ValidateIf((o) => o.chatType === ChatType.PRIVATE)
  @IsUUID()
  receiverId?: string;

  @ValidateIf((o) => o.chatType === ChatType.GROUP)
  @IsUUID()
  groupId?: string;
}
