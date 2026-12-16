import { IsOptional, IsString, IsUrl, IsUUID, MaxLength } from "class-validator";

const MAX_MESSAGE_LENGTH = 4000;

export class SendSavedMessageDto {
  @IsUUID()
  chatId: string;

  @IsString()
  @MaxLength(MAX_MESSAGE_LENGTH)
  text: string;

  @IsUrl()
  @IsOptional()
  imageUrl?: string;

  @IsString()
  @IsOptional()
  imageKey?: string;

  @IsUUID()
  @IsOptional()
  replyToMessageId?: string;

  @IsString()
  @IsOptional()
  clientMessageId?: string;
}

export class SendPrivateMessageDto {
  @IsUUID()
  chatId: string;

  @IsUUID()
  receiverId: string;

  @IsString()
  @MaxLength(MAX_MESSAGE_LENGTH)
  text: string;

  @IsUrl()
  @IsOptional()
  imageUrl?: string;

  @IsString()
  @IsOptional()
  imageKey?: string;

  @IsUUID()
  @IsOptional()
  replyToMessageId?: string;

  @IsString()
  @IsOptional()
  clientMessageId?: string;
}

export class SendPublicMessageDto {
  @IsUUID()
  chatId: string;

  @IsUUID()
  groupId: string;

  @IsString()
  @MaxLength(MAX_MESSAGE_LENGTH)
  text: string;

  @IsUrl()
  @IsOptional()
  imageUrl?: string;

  @IsString()
  @IsOptional()
  imageKey?: string;

  @IsUUID()
  @IsOptional()
  replyToMessageId?: string;

  @IsString()
  @IsOptional()
  clientMessageId?: string;
}
