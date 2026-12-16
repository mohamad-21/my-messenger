import { Expose, Type } from "class-transformer";
import { ProfileDto } from "./profile.dto.js";
import { IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class UserDto {
  id: string;

  username: string | null;

  email: string;

  createdAt: Date;
  updatedAt: Date;
}

export class UserWithProfileDto implements UserDto {
  @Expose()
  id: string;

  @Expose()
  username: string | null;

  @Expose()
  email: string;

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;

  @Expose()
  @Type(() => ProfileDto)
  profile: ProfileDto;
}

export class SearchUsersQueryDto {
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  search: string;

  @IsOptional()
  @Type(() => Number)
  limit = 20;
}

export class UserSearchDto {
  @Expose()
  id: string;

  @Expose()
  firstname: string | null;

  @Expose()
  lastname: string | null;

  @Expose()
  image: {
    url: string;
    key: string;
  } | null;
}
