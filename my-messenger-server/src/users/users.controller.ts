import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CurrentUser } from "../auth/decorators/current-user.decorator.js";
import { AuthGuard } from "../auth/guards/auth.guard.js";
import {
  UpdateProfileDto,
  UpdateProfileImageDto,
} from "./dto/update-profile.dto.js";
import { SearchUsersQueryDto } from "./dto/user.dto.js";
import { User } from "./entities/user.entity.js";
import { UsersService } from "./users.service.js";

@Controller("users")
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get("search")
  async searchUsers(
    @CurrentUser() user: User,
    @Query() query: SearchUsersQueryDto,
  ) {
    return this.usersService.searchUsers(user.id, query);
  }

  @Patch("profile")
  async updateProfile(
    @CurrentUser() user: User,
    @Body() body: UpdateProfileDto,
  ) {
    if (!body) throw new BadRequestException("cannot accept undefined body");
    return this.usersService.updateProfile(user, body);
  }

  @Post("profile/image")
  async updateProfileImage(
    @CurrentUser() user: User,
    @Body() body: UpdateProfileImageDto,
  ) {
    return this.usersService.updateProfileImage(user, body);
  }

  @Delete("profile/image/:id")
  async removeProfileImage(
    @CurrentUser() user: User,
    @Param("id") imageId: string,
  ) {
    return this.usersService.removeProfileImage(user, imageId);
  }
}
