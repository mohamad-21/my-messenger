import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
  type Relation,
} from "typeorm";
import { User } from "../../users/entities/user.entity.js";
import { Chat } from "./chat.entity.js";

@Entity("user_chats")
export class UserChat {
  @PrimaryColumn({ name: "chat_id" })
  chatId: string;

  @PrimaryColumn({ name: "user_id" })
  userId: string;

  @ManyToOne(() => User, (user) => user.chats, {
    nullable: false,
    onDelete: "CASCADE",
    onUpdate: "CASCADE",
  })
  @JoinColumn({ name: "user_id" })
  user: Relation<User>;

  @ManyToOne(() => Chat, {
    nullable: false,
    onDelete: "CASCADE",
    onUpdate: "CASCADE",
  })
  @JoinColumn({ name: "chat_id" })
  chat: Relation<Chat>;

  @Column({ name: "last_message_read_id", type: "uuid", nullable: true })
  lastMessageReadId: string | null;

  @Column({
    name: "last_message_read_at",
    type: "datetime",
    precision: 6,
    nullable: true,
  })
  lastReadAt: Date | null;

  @Column({
    name: "is_muted",
    type: "tinyint",
    default: false
  })
  isMuted: boolean;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
