import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from "typeorm";
import { Profile } from "./profile.entity.js";

@Entity("profile_images")
export class ProfileImage {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: "image_url" })
  imageUrl: string;

  @Column({ name: "image_key" })
  imageKey: string;

  @ManyToOne(() => Profile, (profile) => profile.images, {
    nullable: false,
    onDelete: "CASCADE",
    onUpdate: "CASCADE",
  })
  @JoinColumn({ name: "profile_id" })
  profile: Relation<Profile>;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
