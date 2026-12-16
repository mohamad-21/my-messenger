import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from "typeorm";
import { Chat } from "../../chats/entities/chat.entity.js";
import { GroupImage } from "./group-image.entity.js";
import { GroupMemebr } from "./group-member.entity.js";

@Entity("groups")
export class Group {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  title: string;

  @Column({ nullable: true, type: "varchar", length: 80 })
  description: string | null;

  @Column({ nullable: true, type: "varchar", length: 80 })
  link: string | null;

  @OneToMany(() => GroupImage, images => images.group)
  images: Relation<GroupImage>[];

  @OneToMany(() => GroupMemebr, member => member.group, {
    cascade: ["insert"],
  })
  members: Relation<GroupMemebr>[];

  @OneToOne(() => Chat, chat => chat.group, {
    nullable: false,
    onDelete: "CASCADE",
    onUpdate: "CASCADE",
  })
  @JoinColumn({ name: "chat_id" })
  chat: Relation<Chat>;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
