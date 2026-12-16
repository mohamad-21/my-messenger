import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from "typeorm";
import { Chat } from "../../chats/entities/chat.entity.js";
import { User } from "../../users/entities/user.entity.js";

@Index("IDX_messages_chat_created_at", ["chat", "createdAt"])
@Entity("messages")
export class Message {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "varchar", length: 4000 })
  text: string;

  @Column({ name: "file_url", nullable: true, type: "varchar" })
  imageUrl: string | null;

  @Column({ name: "file_key", nullable: true, type: "varchar" })
  imageKey: string | null;

  @ManyToOne(() => Chat, chat => chat.messages, {
    nullable: false,
    onDelete: "CASCADE",
    onUpdate: "CASCADE",
  })
  @JoinColumn({ name: "chat_id" })
  chat: Relation<Chat>;

  @ManyToOne(() => User, user => user.messages, {
    nullable: false,
    onDelete: "CASCADE",
    onUpdate: "CASCADE",
  })
  @JoinColumn({ name: "user_id" })
  user: Relation<User>;

  @ManyToOne(() => Message, message => message.replies, {
    onDelete: "SET NULL",
  })
  @JoinColumn({ name: "reply_to" })
  replyTo: Message | null;

  @OneToMany(() => Message, message => message.replyTo)
  replies: Relation<Message>[];

  @Column({ name: "is_edited", type: "tinyint", default: false })
  isEdited: boolean;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
