import bcrypt from "bcrypt";
import { Exclude } from "class-transformer";
import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from "typeorm";
import { GroupMemebr } from "../../groups/entities/group-member.entity.js";
import { Message } from "../../messages/entities/message.entity.js";
import { Profile } from "./profile.entity.js";
import { UserChat } from "../../chats/entities/user-chat.entity.js";
import { EmailVerification } from "./emai-verification.entity.js";
import { SavedChat } from "../../chats/entities/saved-chat.entity.js";

@Entity("users")
export class User {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ unique: true })
  email: string;

  @Column({ unique: true, nullable: true, type: "varchar" })
  username: string | null;

  @Column({ nullable: true, type: "varchar" })
  @Exclude()
  password: string | null;

  @Column({ name: "google_id", nullable: true, unique: true, type: "varchar" })
  googleId: string | null;

  @OneToOne(() => Profile, profile => profile.user, {
    cascade: ["insert"],
  })
  profile: Relation<Profile>;

  @OneToMany(() => Message, messages => messages.user)
  messages: Relation<Message>[];

  @OneToMany(() => GroupMemebr, gm => gm.user)
  groupMemberships: Relation<GroupMemebr>[];

  @OneToMany(() => UserChat, userchats => userchats.user)
  chats: Relation<UserChat>[];

  @OneToOne(() => SavedChat, savedChat => savedChat.user)
  savedChat: Relation<SavedChat>;

  @Column({
    name: "email_verified_at",
    nullable: true,
    type: "datetime",
  })
  emailVerifiedAt: Date | null;

  @OneToOne(() => EmailVerification, emailVerif => emailVerif.user)
  emailVerification: Relation<EmailVerification>;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  async comparePassword(password: string) {
    if (!this.password) return false;
    return bcrypt.compare(password, this.password);
  }
}
