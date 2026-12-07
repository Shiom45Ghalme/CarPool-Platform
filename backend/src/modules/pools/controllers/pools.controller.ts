import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Public } from '../../../common/decorators/public.decorator';
import { AuthenticatedUser } from '../../../common/types/auth-user.type';
import { CreatePoolDto, JoinPoolWatchDto, ListPoolsQueryDto } from '../dto/pool.dto';
import { PoolsService } from '../services/pools.service';

@ApiTags('Car Catalog & Pools')
@Controller('pools')
export class PoolsController {
  constructor(private readonly poolsService: PoolsService) {}

  @Public()
  @Get('catalog')
  @ApiOperation({ summary: 'List popular catalog cars & dream car models' })
  getCatalog() {
    return this.poolsService.getCatalog();
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'List geo-located and segment pools with unlocked pricing & bids' })
  listPools(@Query() filters: ListPoolsQueryDto, @CurrentUser() viewer?: AuthenticatedUser) {
    return this.poolsService.listPools(filters, viewer);
  }

  @Public()
  @Get(':idOrSlug')
  @ApiOperation({ summary: 'Get detailed live pool state by UUID or slug' })
  getPool(@Param('idOrSlug') idOrSlug: string, @CurrentUser() viewer?: AuthenticatedUser) {
    return this.poolsService.getPoolById(idOrSlug, viewer);
  }

  @Public()
  @Get(':idOrSlug/share')
  @ApiOperation({ summary: 'Generate WhatsApp pool invite copy & URL' })
  getShare(@Param('idOrSlug') idOrSlug: string, @CurrentUser() viewer?: AuthenticatedUser) {
    return this.poolsService.getWhatsAppSharePayload(idOrSlug, viewer);
  }

  @ApiBearerAuth()
  @Post()
  @ApiOperation({
    summary: 'Launch a new geo-located buyer pool with auto-calculated tier discounts',
  })
  createPool(@Body() dto: CreatePoolDto, @CurrentUser() user: AuthenticatedUser) {
    return this.poolsService.createPool(dto, user);
  }

  @ApiBearerAuth()
  @Post(':id/watch')
  @ApiOperation({ summary: 'Join pool cohort watchlist before locking escrow token' })
  joinWatchlist(
    @Param('id') poolId: string,
    @Body() dto: JoinPoolWatchDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.poolsService.joinWatchlist(poolId, dto, user);
  }
}
