import { Expose, Transform, Type } from "class-transformer";
import { IsString, IsUrl } from "class-validator";

export class ProfileDto {
  @Expose()
  id: string;

  @Expose()
  biography: string | null;

  @Expose()
  firstname: string | null;

  @Expose()
  lastname: string | null;

  @Expose()
  isOnline: boolean;

  @Expose()
  @Type(() => ProfileImageDto)
  images: ProfileImageDto[];

  @Expose()
  lastSeenAt: Date | null;
}

export class NotifyProfilePhotoChangeDto {
  @IsUrl()
  imageUrl: string;

  @IsString()
  imageKey: string;
}

export class ProfileImageDto {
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
