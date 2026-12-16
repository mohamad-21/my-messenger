import { Type } from "class-transformer";
import { IsDate, IsOptional, IsUUID, Max, Min } from "class-validator";
import { MessageListItemDto } from "./message.dto.js";

export class GetMessagesQueryDto {
  @IsOptional()
  @Type(() => Number)
  @Min(1)
  @Max(50)
  limit = 10;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  beforeCreatedAt?: Date;

  @IsOptional()
  @IsUUID()
  beforeId?: string;
}

export class MessagesResponseDto {
  messages: MessageListItemDto[];
  nextCursor: {
    createdAt: Date;
    id: string;
  } | null;
}
