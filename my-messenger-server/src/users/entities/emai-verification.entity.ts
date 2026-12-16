import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { User } from "./user.entity.js";

@Entity("email_verifications")
export class EmailVerification {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @OneToOne(() => User, (user) => user.emailVerification, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({
    name: "token_hash",
    type: "char",
    length: 64,
    unique: true,
  })
  tokenHash: string;

  @Column({
    name: "expires_at",
    type: "datetime",
  })
  expiresAt: Date;

  @CreateDateColumn({
    name: "created_at",
  })
  createdAt: Date;
}
