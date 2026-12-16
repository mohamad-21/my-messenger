import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from "typeorm";
import { Group } from "../../groups/entities/group.entity.js";
import { Message } from "../../messages/entities/message.entity.js";
import { ChatType } from "../chat.interface.js";
import { PrivateChat } from "./private-chat.entity.js";
import { SavedChat } from "./saved-chat.entity.js";

@Index("IDX_chats_last_message_at", ["lastMessageAt"])
@Entity("chats")
export class Chat {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "enum", enum: ChatType })
  type: ChatType;

  @OneToMany(() => Message, message => message.chat)
  messages: Relation<Message>[];

  @OneToOne(() => Group, group => group.chat)
  group: Relation<Group>;

  @OneToOne(() => PrivateChat, privateChat => privateChat.chat)
  privateChat: Relation<PrivateChat>;

  @OneToOne(() => SavedChat, savedChat => savedChat.chat)
  savedChat: Relation<SavedChat>;

  @OneToOne(() => Message, {
    nullable: true,
    onDelete: "SET NULL",
  })
  @JoinColumn({ name: "last_message_id" })
  lastMessage: Relation<Message> | null;

  @Column({ name: "last_message_id", type: "uuid", nullable: true })
  lastMessageId: string | null;

  @Column({ name: "last_message_at", type: "datetime", nullable: true })
  lastMessageAt: Date | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
