import {
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
} from "class-validator";
import { ChatType } from "../../chats/chat.interface.js";

export class MarkAsReadMessageDto {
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

export class EditMessageDto {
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

  @IsObject()
  @IsOptional()
  image?: {
    key: string;
    url: string;
  }

  @ValidateIf(o => o.image === undefined)
  @IsString()
  @MaxLength(4000)
  text?: string;
}
