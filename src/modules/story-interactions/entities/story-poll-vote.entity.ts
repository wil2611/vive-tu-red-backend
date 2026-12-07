import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

// Voto anónimo: solo se guarda un hash del token del navegador, nunca IP ni datos personales.
@Entity('story_poll_votes')
@Index('UQ_story_poll_votes_story_voter', ['storySlug', 'voterHash'], {
  unique: true,
})
@Index('IDX_story_poll_votes_story_option', ['storySlug', 'optionId'])
export class StoryPollVote {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 80 })
  storySlug: string;

  @Column({ length: 20 })
  optionId: string;

  @Column({ length: 64 })
  voterHash: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
