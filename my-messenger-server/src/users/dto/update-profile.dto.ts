import {
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
} from "class-validator";

export class UpdateProfileDto {
  @IsString()
  @IsOptional()
  @Matches(/^[A-Za-z][A-Za-z0-9_]{3,19}$/, {
    message:
      "username must be 4-20 characters, start with a letter, and contain only letters, numbers, and underscores",
  })
  username?: string;

  @IsString()
  @IsOptional()
  firstname?: string;

  @IsString()
  @IsOptional()
  lastname?: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  biography?: string;
}

export class UpdateProfileImageDto {
  @IsUrl()
  imageUrl: string;

  @IsString()
  imageKey: string;
}
