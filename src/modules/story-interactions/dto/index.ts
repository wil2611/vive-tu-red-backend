import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { StoryCommentStatus } from '../entities/story-comment.entity';
import {
  STORY_COMMENT_MAX_LENGTH,
  STORY_COMMENT_MIN_LENGTH,
  STORY_OPTION_ID_MAX_LENGTH,
  STORY_SLUGS,
  STORY_VOTER_TOKEN_MAX_LENGTH,
  STORY_VOTER_TOKEN_MIN_LENGTH,
} from '../story-interactions.constants';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

// Quita caracteres de control (excepto saltos de línea) y colapsa saltos excesivos.
const cleanMessage = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string'
    ? value
        // eslint-disable-next-line no-control-regex
        .replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
    : value;

export class CastVoteDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(STORY_OPTION_ID_MAX_LENGTH)
  optionId: string;

  @Transform(trim)
  @IsString()
  @MinLength(STORY_VOTER_TOKEN_MIN_LENGTH)
  @MaxLength(STORY_VOTER_TOKEN_MAX_LENGTH)
  @Matches(/^[A-Za-z0-9-]+$/)
  voterToken: string;
}

export class CreateStoryCommentDto {
  @Transform(cleanMessage)
  @IsString()
  @MinLength(STORY_COMMENT_MIN_LENGTH)
  @MaxLength(STORY_COMMENT_MAX_LENGTH)
  message: string;

  // Honeypot: las personas no ven este campo; si llega con contenido es un bot.
  @IsOptional()
  @IsString()
  @MaxLength(200)
  website?: string;
}

export class ListAdminStoryCommentsDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit?: number;

  @IsEnum(StoryCommentStatus)
  @IsOptional()
  status?: StoryCommentStatus;

  @IsIn(STORY_SLUGS)
  @IsOptional()
  story?: string;
}

export class UpdateStoryCommentStatusDto {
  @IsEnum(StoryCommentStatus)
  status: StoryCommentStatus;
}
