import { IsOptional, IsString, IsUUID, MaxLength } from "class-validator";

export class EditGroupDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string | null;
}

export class TransferOwnershipDto {
  @IsUUID()
  groupId: string;

  @IsUUID()
  userId: string;
}

export class AddGroupImageDto {
  @IsString()
  imageUrl: string;

  @IsString()
  imageKey: string;
}
