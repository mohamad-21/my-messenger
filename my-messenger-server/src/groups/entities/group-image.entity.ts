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
import { Group } from "./group.entity.js";

@Entity("group_images")
export class GroupImage {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: "image_url" })
  imageUrl: string;

  @Column({ name: "image_key" })
  imageKey: string;

  @ManyToOne(() => Group, (group) => group.images, {
    nullable: false,
    onDelete: "CASCADE",
    onUpdate: "CASCADE",
  })
  @JoinColumn({ name: "group_id" })
  group: Relation<Group>;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
