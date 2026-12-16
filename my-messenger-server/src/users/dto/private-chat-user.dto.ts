import { Expose, Type } from "class-transformer";
import { ProfileDto } from "./profile.dto.js";
import { UserDto } from "./user.dto.js";

export class PrivateChatUserDto implements UserDto {
  @Expose()
  id: string;

  @Expose()
  username: string | null;

  @Expose()
  email: string;

  @Expose()
  @Type(() => ProfileDto)
  profile: ProfileDto;

  @Expose()
  lastReadAt: Date | null;

  @Expose()
  lastMessageReadId: string | null;

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;
}
