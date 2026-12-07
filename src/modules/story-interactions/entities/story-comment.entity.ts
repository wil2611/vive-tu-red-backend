import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum StoryCommentStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

// Comentario anónimo: se publica solo después de moderación.
@Entity('story_comments')
@Index('IDX_story_comments_story_status_created', [
  'storySlug',
  'status',
  'createdAt',
])
@Index('IDX_story_comments_status_created', ['status', 'createdAt'])
export class StoryComment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 80 })
  storySlug: string;

  @Column({ type: 'text' })
  message: string;

  @Column({
    type: 'enum',
    enum: StoryCommentStatus,
    enumName: 'story_comments_status_enum',
    default: StoryCommentStatus.PENDING,
  })
  status: StoryCommentStatus;

  @Column({ type: 'timestamp', nullable: true })
  reviewedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
