import {
  Entity,
  PrimaryColumn,
  OneToOne,
  JoinColumn,
  type Relation,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";

import { User } from "../../users/entities/user.entity.js";
import { Chat } from "./chat.entity.js";

@Entity("saved_chats")
export class SavedChat {
  @Column({ name: "chat_id", unique: true })
  chatId: string;

  @PrimaryColumn({ name: "user_id" })
  userId: string;

  @OneToOne(() => Chat, chat => chat.savedChat, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "chat_id" })
  chat: Relation<Chat>;

  @OneToOne(() => User, user => user.savedChat, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "user_id" })
  user: Relation<User>;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
