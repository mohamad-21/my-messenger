import { Expose, Type } from "class-transformer";
import { IsBoolean, IsUUID } from "class-validator";

export class GroupDto {
  @Expose()
  id: string;

  @Expose()
  title: string;

  @Expose()
  description: string | null;

  @Expose()
  link: string | null;

  @Type(() => GroupImageDto)
  @Expose()
  images: GroupImageDto[];

  @Expose()
  membersCount: number;
}

export class GroupImageDto {
  @Expose()
  id: string;

  @Expose()
  imageUrl: string;

  @Expose()
  imageKey: string;

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;
}

export class UpdateWsInGroupDto {
  @IsUUID()
  groupId: string;

  @IsBoolean()
  isOpened: boolean;
}
