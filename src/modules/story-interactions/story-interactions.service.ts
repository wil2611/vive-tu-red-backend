import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash } from 'node:crypto';
import { MoreThanOrEqual, Repository } from 'typeorm';
import { StoryPollVote } from './entities/story-poll-vote.entity';
import {
  StoryComment,
  StoryCommentStatus,
} from './entities/story-comment.entity';
import {
  CastVoteDto,
  CreateStoryCommentDto,
  ListAdminStoryCommentsDto,
} from './dto';
import {
  STORY_POLL_OPTIONS,
  STORY_PUBLIC_COMMENTS_LIMIT,
} from './story-interactions.constants';

export type PollResults = {
  storySlug: string;
  total: number;
  counts: Record<string, number>;
};

export type PublicStoryComment = {
  id: string;
  message: string;
  createdAt: Date;
};

export type AdminStoryCommentsPage = {
  items: StoryComment[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  statusTotals: Record<StoryCommentStatus, number>;
};

@Injectable()
export class StoryInteractionsService {
  private static readonly DUPLICATE_WINDOW_MS = 10 * 60 * 1000;
  private readonly voterSalt: string;

  constructor(
    @InjectRepository(StoryPollVote)
    private readonly voteRepository: Repository<StoryPollVote>,
    @InjectRepository(StoryComment)
    private readonly commentRepository: Repository<StoryComment>,
    configService: ConfigService,
  ) {
    this.voterSalt =
      configService.get<string>('STORY_VOTER_SALT') ??
      configService.get<string>('JWT_SECRET') ??
      '';
  }

  private assertStory(storySlug: string): readonly string[] {
    const options = STORY_POLL_OPTIONS[storySlug];
    if (!options) throw new NotFoundException('Cuento no encontrado');
    return options;
  }

  private hashVoter(token: string): string {
    return createHash('sha256')
      .update(`${this.voterSalt}:${token}`)
      .digest('hex');
  }

  async getPollResults(storySlug: string): Promise<PollResults> {
    const options = this.assertStory(storySlug);
    const rows = await this.voteRepository
      .createQueryBuilder('vote')
      .select('vote.optionId', 'optionId')
      .addSelect('COUNT(*)', 'count')
      .where('vote.storySlug = :storySlug', { storySlug })
      .groupBy('vote.optionId')
      .getRawMany<{ optionId: string; count: string }>();

    const counts = Object.fromEntries(options.map((id) => [id, 0]));
    for (const row of rows) {
      if (row.optionId in counts) counts[row.optionId] = Number(row.count);
    }
    const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
    return { storySlug, total, counts };
  }

  async castVote(storySlug: string, dto: CastVoteDto): Promise<PollResults> {
    const options = this.assertStory(storySlug);
    if (!options.includes(dto.optionId)) {
      throw new BadRequestException('Opción no válida');
    }

    // Un voto por navegador y cuento; volver a votar cambia la elección.
    await this.voteRepository.upsert(
      {
        storySlug,
        optionId: dto.optionId,
        voterHash: this.hashVoter(dto.voterToken),
      },
      ['storySlug', 'voterHash'],
    );

    return this.getPollResults(storySlug);
  }

  async listPublicComments(storySlug: string): Promise<PublicStoryComment[]> {
    this.assertStory(storySlug);
    return this.commentRepository.find({
      select: { id: true, message: true, createdAt: true },
      where: { storySlug, status: StoryCommentStatus.APPROVED },
      order: { createdAt: 'DESC' },
      take: STORY_PUBLIC_COMMENTS_LIMIT,
    });
  }

  async createComment(
    storySlug: string,
    dto: CreateStoryCommentDto,
  ): Promise<{ message: string }> {
    this.assertStory(storySlug);
    const accepted = {
      message:
        'Gracias. Tu mensaje será revisado por el equipo antes de publicarse.',
    };

    // Respuesta idéntica para no dar pistas al bot.
    if (dto.website) return accepted;

    const duplicate = await this.commentRepository.exists({
      where: {
        storySlug,
        message: dto.message,
        createdAt: MoreThanOrEqual(
          new Date(Date.now() - StoryInteractionsService.DUPLICATE_WINDOW_MS),
        ),
      },
    });
    if (duplicate) {
      throw new HttpException(
        'Ya recibimos este mismo mensaje hace poco.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    await this.commentRepository.save(
      this.commentRepository.create({
        storySlug,
        message: dto.message,
        status: StoryCommentStatus.PENDING,
        reviewedAt: null,
      }),
    );
    return accepted;
  }

  async listAdminComments(
    query: ListAdminStoryCommentsDto,
  ): Promise<AdminStoryCommentsPage> {
    const limit = Math.min(100, Math.max(1, query.limit ?? 20));
    const base = this.commentRepository.createQueryBuilder('comment');
    if (query.story) {
      base.andWhere('comment.storySlug = :story', { story: query.story });
    }

    const statusRows = await base
      .clone()
      .select('comment.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('comment.status')
      .getRawMany<{ status: StoryCommentStatus; count: string }>();
    const statusTotals: Record<StoryCommentStatus, number> = {
      pending: 0,
      approved: 0,
      rejected: 0,
    };
    for (const row of statusRows) statusTotals[row.status] = Number(row.count);

    const list = base.clone();
    if (query.status) {
      list.andWhere('comment.status = :status', { status: query.status });
    }
    const total = await list.getCount();
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const page = Math.min(Math.max(1, query.page ?? 1), totalPages);
    const items = await list
      .orderBy('comment.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();

    return { items, total, page, limit, totalPages, statusTotals };
  }

  async updateCommentStatus(
    id: string,
    status: StoryCommentStatus,
  ): Promise<StoryComment> {
    const comment = await this.commentRepository.findOne({ where: { id } });
    if (!comment) throw new NotFoundException('Comentario no encontrado');
    comment.status = status;
    comment.reviewedAt =
      status === StoryCommentStatus.PENDING ? null : new Date();
    return this.commentRepository.save(comment);
  }

  async removeComment(id: string): Promise<{ message: string }> {
    const result = await this.commentRepository.delete({ id });
    if (!result.affected)
      throw new NotFoundException('Comentario no encontrado');
    return { message: 'Comentario eliminado' };
  }
}
