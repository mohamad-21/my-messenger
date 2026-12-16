import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { CurrentUser } from "../auth/decorators/current-user.decorator.js";
import { AuthGuard } from "../auth/guards/auth.guard.js";
import { User } from "../users/entities/user.entity.js";
import { CreateGroupDto } from "./dto/create-group.dto.js";
import {
  GetGroupMembersQueryDto,
  JoinGroupDto,
  RemoveMemberDto,
} from "./dto/member.dto.js";
import { GroupsService } from "./groups.service.js";
import {
  AddGroupImageDto,
  EditGroupDto,
  TransferOwnershipDto,
} from "./dto/update-group.dto.js";

@Controller("groups")
@UseGuards(AuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class GroupsController {
  constructor(private groupService: GroupsService) {}

  @Get("/:id")
  async getGroupInfo(@Param("id", ParseUUIDPipe) id: string) {
    return this.groupService.getGroupInfo(id);
  }

  @Get("/:id/members")
  async getGroupMembersList(
    @Param("id", ParseUUIDPipe) id: string,
    @Query() query: GetGroupMembersQueryDto,
  ) {
    return this.groupService.getMembers(id, query);
  }

  @Post()
  async createGroup(
    @CurrentUser() user: User,
    @Body() createGroupDto: CreateGroupDto,
  ) {
    return this.groupService.createGroup(user, createGroupDto);
  }

  @Post("/join")
  async joinToGroup(
    @CurrentUser() user: User,
    @Body() joinGroupDto: JoinGroupDto,
  ) {
    return this.groupService.joinGroup(user, joinGroupDto.groupId);
  }

  @Post("/transfer-ownership")
  async transferOwnership(
    @CurrentUser() user: User,
    @Body() body: TransferOwnershipDto,
  ) {
    return this.groupService.transferOwnership(user, body);
  }

  @Patch("/:id")
  async editGroup(
    @CurrentUser() user: User,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: EditGroupDto,
  ) {
    return this.groupService.editGroup(user, id, body);
  }

  @Post("/:id/image")
  async addImage(
    @CurrentUser() user: User,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: AddGroupImageDto,
  ) {
    return this.groupService.addGroupImage(user, id, body);
  }

  @Delete("/:id/image/:imageId")
  async removeImage(
    @CurrentUser() user: User,
    @Param("id") id: string,
    @Param("imageId") imageId: string,
  ) {
    return this.groupService.removeGroupImage(user, id, imageId);
  }

  @Delete("/:id/leave")
  async leaveGroup(
    @CurrentUser() user: User,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.groupService.leave(user, id);
  }

  @Delete("/member")
  async removeMemberFromGroup(
    @CurrentUser() user: User,
    @Body() removeMemberDto: RemoveMemberDto,
  ) {
    return this.groupService.removeMember(user, removeMemberDto);
  }

  @Delete("/:id")
  async removeGroup(
    @CurrentUser() user: User,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.groupService.removeGroup(user, id);
  }
}
