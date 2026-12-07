import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { StoryInteractionsService } from './story-interactions.service';
import {
  CastVoteDto,
  CreateStoryCommentDto,
  ListAdminStoryCommentsDto,
  UpdateStoryCommentStatusDto,
} from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CsrfGuard } from '../auth/guards/csrf.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';

@Controller('story-interactions')
export class StoryInteractionsController {
  constructor(private readonly service: StoryInteractionsService) {}

  // ── Moderación (admin/editor) ── declarada antes de las rutas con :slug

  @Get('admin/comments')
  @UseGuards(JwtAuthGuard, CsrfGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  listAdminComments(@Query() query: ListAdminStoryCommentsDto) {
    return this.service.listAdminComments(query);
  }

  @Patch('admin/comments/:id/status')
  @UseGuards(JwtAuthGuard, CsrfGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.EDITOR)
  updateCommentStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateStoryCommentStatusDto,
  ) {
    return this.service.updateCommentStatus(id, dto.status);
  }

  @Delete('admin/comments/:id')
  @UseGuards(JwtAuthGuard, CsrfGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  removeComment(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.service.removeComment(id);
  }

  // ── Público y anónimo ──

  @Get(':slug/poll')
  getPollResults(@Param('slug') slug: string) {
    return this.service.getPollResults(slug);
  }

  @Post(':slug/poll')
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  castVote(@Param('slug') slug: string, @Body() dto: CastVoteDto) {
    return this.service.castVote(slug, dto);
  }

  @Get(':slug/comments')
  listPublicComments(@Param('slug') slug: string) {
    return this.service.listPublicComments(slug);
  }

  @Post(':slug/comments')
  @Throttle({ default: { ttl: 60_000, limit: 3 } })
  createComment(
    @Param('slug') slug: string,
    @Body() dto: CreateStoryCommentDto,
  ) {
    return this.service.createComment(slug, dto);
  }
}
