import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StoryPollVote } from './entities/story-poll-vote.entity';
import { StoryComment } from './entities/story-comment.entity';
import { StoryInteractionsService } from './story-interactions.service';
import { StoryInteractionsController } from './story-interactions.controller';

@Module({
  imports: [TypeOrmModule.forFeature([StoryPollVote, StoryComment])],
  controllers: [StoryInteractionsController],
  providers: [StoryInteractionsService],
})
export class StoryInteractionsModule {}
