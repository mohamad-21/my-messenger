import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  type Relation,
  UpdateDateColumn,
} from "typeorm";
import { User } from "../../users/entities/user.entity.js";
import { MemberRole } from "../groups.interface.js";
import { Group } from "./group.entity.js";

@Entity("group_members")
export class GroupMemebr {
  @PrimaryColumn({ name: "group_id" })
  groupId: string;

  @PrimaryColumn({ name: "user_id" })
  userId: string;

  @ManyToOne(() => Group, (group) => group.members, {
    nullable: false,
    onDelete: "CASCADE",
    onUpdate: "CASCADE",
  })
  @JoinColumn({ name: "group_id" })
  group: Relation<Group>;

  @ManyToOne(() => User, (user) => user.groupMemberships, {
    nullable: false,
    onDelete: "CASCADE",
    onUpdate: "CASCADE",
  })
  @JoinColumn({ name: "user_id" })
  user: Relation<User>;

  @Column({ type: "enum", enum: MemberRole, default: MemberRole.MEMBER })
  role: MemberRole;

  @Column({ name: "nick_name", nullable: true, type: "varchar" })
  nickName: string | null;

  @CreateDateColumn({ name: "joined_at" })
  joinedAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
