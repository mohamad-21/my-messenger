import { IsOptional, IsString } from "class-validator";

export class CreateGroupDto {
  @IsString()
  title: string;

  @IsString()
  @IsOptional()
  description?: string;
}
