import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Repository } from 'typeorm';
import { StoryInteractionsService } from './story-interactions.service';
import type { StoryPollVote } from './entities/story-poll-vote.entity';
import type { StoryComment } from './entities/story-comment.entity';

function buildService(rows: Array<{ optionId: string; count: string }> = []) {
  const qb = {
    select: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    groupBy: jest.fn().mockReturnThis(),
    getRawMany: jest.fn().mockResolvedValue(rows),
  };
  const votes = {
    createQueryBuilder: jest.fn(() => qb),
    upsert: jest.fn<Promise<void>, [StoryPollVote, string[]]>(),
  };
  const comments = {
    exists: jest.fn().mockResolvedValue(false),
    create: jest.fn((value: unknown) => value),
    save: jest.fn().mockResolvedValue(undefined),
  };
  const config = { get: jest.fn(() => 'salt') };
  const service = new StoryInteractionsService(
    votes as unknown as Repository<StoryPollVote>,
    comments as unknown as Repository<StoryComment>,
    config as unknown as ConfigService,
  );
  return { service, votes, comments };
}

const token = 'abcdef0123456789abcdef';

describe('StoryInteractionsService', () => {
  it('rechaza cuentos y opciones desconocidas', async () => {
    const { service } = buildService();
    await expect(service.getPollResults('otro')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(
      service.castVote('con-seguro', { optionId: 'z', voterToken: token }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('guarda el voto con hash y devuelve totales con todas las opciones', async () => {
    const { service, votes } = buildService([{ optionId: 'b', count: '2' }]);
    const result = await service.castVote('con-seguro', {
      optionId: 'b',
      voterToken: token,
    });
    const saved = votes.upsert.mock.calls[0][0];
    expect(saved.voterHash).toMatch(/^[a-f0-9]{64}$/);
    expect(saved.voterHash).not.toContain(token);
    expect(result).toEqual({
      storySlug: 'con-seguro',
      total: 2,
      counts: { a: 0, b: 2, c: 0 },
    });
  });

  it('descarta en silencio los envíos del honeypot y guarda los reales como pendientes', async () => {
    const { service, comments } = buildService();
    await service.createComment('de-los-buenos', {
      message: 'spam',
      website: 'http://x',
    });
    expect(comments.save).not.toHaveBeenCalled();

    await service.createComment('de-los-buenos', { message: 'Hola, ánimo.' });
    expect(comments.save).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'pending' }),
    );
  });
});
