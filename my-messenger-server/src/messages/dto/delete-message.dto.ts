import { IsEnum, IsUUID, ValidateIf } from "class-validator";
import { ChatType } from "../../chats/chat.interface.js";

export class DeleteMessageDto {
  @IsUUID()
  chatId: string;

  @IsUUID()
  messageId: string;

  @IsEnum(ChatType)
  chatType: ChatType;

  @ValidateIf((o) => o.chatType === ChatType.PRIVATE)
  @IsUUID()
  receiverId?: string;

  @ValidateIf((o) => o.chatType === ChatType.GROUP)
  @IsUUID()
  groupId?: string;
}
