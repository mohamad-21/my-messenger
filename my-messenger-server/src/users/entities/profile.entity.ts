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
import { User } from "./user.entity.js";
import { ProfileImage } from "./profile-image.entity.js";

@Entity("profiles")
export class Profile {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ nullable: true, type: "varchar" })
  biography: string | null;

  @Column({ name: "first_name" })
  firstname: string;

  @Column({ name: "last_name", nullable: true, type: "varchar" })
  lastname: string | null;

  @Column({ name: "is_online", type: "tinyint", default: false })
  isOnline: boolean;

  @OneToOne(() => User, (user) => user.profile, {
    nullable: false,
    onDelete: "CASCADE",
    onUpdate: "CASCADE",
  })
  @JoinColumn({ name: "user_id" })
  user: Relation<User>;

  @OneToMany(() => ProfileImage, (images) => images.profile)
  images: Relation<ProfileImage>[];

  @Column({
    name: "last_seen_at",
    type: "datetime",
    default: null,
    nullable: true,
  })
  lastSeenAt: Date | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
