import { Type } from "class-transformer";
import { IsDate, IsOptional, IsUUID, Max, Min } from "class-validator";

import { Expose } from "class-transformer";
import { MemberRole } from "../groups.interface.js";

export class GroupMemberDto {
  @Expose()
  user: {
    id: string;
    firstname: string | null;
    lastname: string | null;
    image: {
      url: string;
      key: string;
    } | null;
  };

  @Expose()
  role: MemberRole;

  @Expose()
  nickName: string | null;

  @Expose()
  joinedAt: Date;
}

export class GroupMembersResponseDto {
  @Expose()
  @Type(() => GroupMemberDto)
  members: GroupMemberDto[];

  @Expose()
  nextCursor: {
    joinedAt: Date;
    userId: string;
  } | null;
}

export class GetGroupMembersQueryDto {
  @IsOptional()
  @Type(() => Number)
  @Min(1)
  @Max(50)
  limit = 30;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  beforeJoinedAt?: Date;

  @IsOptional()
  @IsUUID()
  beforeUserId?: string;
}

export class JoinGroupDto {
  @IsUUID()
  groupId: string;
}

export class RemoveMemberDto {
  @IsUUID()
  groupId: string;

  @IsUUID()
  userId: string;
}
