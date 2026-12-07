import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { formatInrLabel } from '../../../common/utils/finance';
import { AuthenticatedUser, UserRole } from '../../../common/types/auth-user.type';
import { ZonesRepository } from '../../zones/repositories/zones.repository';
import { CreatePoolDto, JoinPoolWatchDto, ListPoolsQueryDto } from '../dto/pool.dto';
import {
  CarCatalogView,
  CarPoolView,
  DealerBidView,
  DealerBidWithDealerRow,
  PoolDealerSummaryView,
} from '../entities/pool.entity';
import { HydratedPoolAggregate, PoolsRepository } from '../repositories/pools.repository';

@Injectable()
export class PoolsService {
  constructor(
    private readonly poolsRepository: PoolsRepository,
    private readonly zonesRepository: ZonesRepository,
  ) {}

  async getCatalog(): Promise<CarCatalogView[]> {
    const rows = await this.poolsRepository.findCatalog();
    return rows.map((row) => ({
      id: row.id,
      brand: row.brand,
      model: row.model,
      variant: row.variant,
      segment: row.segment,
      fuel: row.fuel,
      budgetBracket: row.budget_bracket,
      showroomPrice: row.showroom_price,
      colorHex: row.color_hex,
      isPopularDream: row.is_popular_dream,
    }));
  }

  async listPools(filters: ListPoolsQueryDto, viewer?: AuthenticatedUser): Promise<CarPoolView[]> {
    const items = await this.poolsRepository.findPools(filters);
    return items.map((item) => this.toPoolView(item, viewer));
  }

  async getPoolById(idOrSlug: string, viewer?: AuthenticatedUser): Promise<CarPoolView> {
    const item = await this.poolsRepository.findPoolByIdOrSlug(idOrSlug);
    if (!item) {
      throw new NotFoundException(`Car pool "${idOrSlug}" not found`);
    }
    return this.toPoolView(item, viewer);
  }

  async createPool(dto: CreatePoolDto, actor: AuthenticatedUser): Promise<CarPoolView> {
    if (dto.forBuyerId && dto.forBuyerId !== actor.sub && actor.role !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'Only administrators can launch a pool on behalf of another buyer',
      );
    }

    const zone = await this.zonesRepository.findById(dto.zoneId);
    if (!zone) {
      throw new NotFoundException(`Zone "${dto.zoneId}" does not exist`);
    }

    const poolId = await this.poolsRepository.createPoolWithTiers(
      { sub: actor.sub, email: actor.email },
      dto,
    );
    return this.getPoolById(poolId, actor);
  }

  async joinWatchlist(
    poolId: string,
    dto: JoinPoolWatchDto,
    actor: AuthenticatedUser,
  ): Promise<CarPoolView> {
    const existing = await this.poolsRepository.findPoolByIdOrSlug(poolId);
    if (!existing) {
      throw new NotFoundException(`Car pool "${poolId}" not found`);
    }
    if (existing.pool.status === 'Closed') {
      throw new ForbiddenException('Cannot join a closed pool');
    }

    await this.poolsRepository.joinPoolWatch(
      { sub: actor.sub, email: actor.email },
      existing.pool.id,
      dto.areaLabel,
    );
    return this.getPoolById(existing.pool.id, actor);
  }

  async getWhatsAppSharePayload(
    poolIdOrSlug: string,
    viewer?: AuthenticatedUser,
  ): Promise<{ poolId: string; message: string; whatsappUrl: string }> {
    const pool = await this.getPoolById(poolIdOrSlug, viewer);
    const zone = await this.zonesRepository.findById(pool.zoneId);
    const zoneLabel = zone ? `${zone.zone_name} (${zone.rto_code})` : pool.zoneId;
    const message =
      `Join my CarPool buyer group for the ${pool.model} in ${zoneLabel}! ` +
      `We already have ${pool.currentJoined}/${pool.targetBuyers} local buyers unlocking up to ` +
      `${formatInrLabel(pool.maxTierDiscount)} fleet discount.`;
    return {
      poolId: pool.id,
      message,
      whatsappUrl: `https://wa.me/?text=${encodeURIComponent(message)}`,
    };
  }

  private toPoolView(agg: HydratedPoolAggregate, viewer?: AuthenticatedUser): CarPoolView {
    const { pool, tiers, members, bids } = agg;
    const currentJoined = members.length;

    let unlockedDiscount = 0;
    for (const t of tiers) {
      if (currentJoined >= t.min_buyers) {
        unlockedDiscount = t.discount_amount;
      }
    }
    const maxTierDiscount =
      tiers.length === 0
        ? 0
        : tiers.reduce((max, t) => (t.discount_amount > max ? t.discount_amount : max), 0);

    const mappedBids = bids.map((b) => this.toBidView(b, viewer));
    const winningBid = this.pickWinningBid(mappedBids);

    const isMember = Boolean(viewer && members.some((m) => m.buyer_id === viewer.sub));
    const hasLockedToken = Boolean(
      viewer && members.some((m) => m.buyer_id === viewer.sub && m.token_paid),
    );

    // Match Supabase RLS `pool_members_read_auth`: hide member rows from unauthenticated callers
    const visibleMembers = viewer
      ? members.map((m) => ({
          id: m.id,
          buyerId: m.buyer_id,
          buyerDisplayName: m.buyer_display_name,
          areaLabel: m.area_label,
          tokenPaid: m.token_paid,
          loanPreApproved: m.loan_pre_approved,
          loanAmount: m.loan_amount,
          loanRate: m.loan_rate !== null ? Number(m.loan_rate) : null,
          loanEmi: m.loan_emi,
          pdiStatus: m.pdi_status,
          joinedAt: new Date(m.joined_at).toISOString(),
        }))
      : [];

    return {
      id: pool.id,
      slug: pool.slug,
      type: pool.type,
      catalogId: pool.catalog_id,
      brand: pool.brand,
      model: pool.model,
      variant: pool.variant,
      segment: pool.segment,
      fuel: pool.fuel,
      budgetBracket: pool.budget_bracket,
      zoneId: pool.zone_id,
      showroomPrice: pool.showroom_price,
      targetBuyers: pool.target_buyers,
      tokenAmount: pool.token_amount,
      colorHex: pool.color_hex,
      status: pool.status,
      closesAt: new Date(pool.closes_at).toISOString(),
      currentJoined,
      unlockedDiscount,
      maxTierDiscount,
      currentUnlockedPrice: Math.max(0, pool.showroom_price - unlockedDiscount),
      targetPrice: Math.max(0, pool.showroom_price - maxTierDiscount),
      isMember,
      hasLockedToken,
      winningBid,
      tiers: tiers.map((t) => ({
        id: t.id,
        tierOrder: t.tier_order,
        label: t.label,
        minBuyers: t.min_buyers,
        discountAmount: t.discount_amount,
      })),
      members: visibleMembers,
      bids: mappedBids,
    };
  }

  private toBidView(row: DealerBidWithDealerRow, viewer?: AuthenticatedUser): DealerBidView {
    const canSeeDealer =
      row.dealer_name !== null &&
      (row.dealer_kyc_status === 'Verified' ||
        viewer?.role === UserRole.ADMIN ||
        (viewer?.sub !== undefined && row.dealer_owner_user_id === viewer.sub));

    const dealer: PoolDealerSummaryView | null = canSeeDealer
      ? {
          id: row.dealer_id,
          name: row.dealer_name!,
          branch: row.dealer_branch ?? '',
          zoneId: row.dealer_zone_id ?? '',
          brands: row.dealer_brands ?? 'Multi-Brand',
          rating: Number(row.dealer_rating ?? 4.7),
          reviewsCount: row.dealer_reviews_count ?? 0,
          fleetManagerName: row.dealer_fleet_manager_name ?? '',
          fleetManagerPhone: row.dealer_fleet_manager_phone ?? '',
          kycStatus: row.dealer_kyc_status ?? 'Pending Audit',
        }
      : null;

    return {
      id: row.id,
      poolId: row.pool_id,
      dealerId: row.dealer_id,
      fleetDiscount: row.fleet_discount,
      waiverDiscount: row.waiver_discount,
      totalSavings: row.fleet_discount + row.waiver_discount,
      deliveryDays: row.delivery_days,
      perks: row.perks ?? [],
      status: row.status,
      createdAt: new Date(row.created_at).toISOString(),
      dealer,
    };
  }

  private pickWinningBid(bids: DealerBidView[]): DealerBidView | null {
    if (bids.length === 0) return null;
    const awarded = bids.find((b) => b.status === 'Awarded');
    if (awarded) return awarded;
    const leading = bids.find((b) => b.status === 'Leading Bid');
    if (leading) return leading;
    return [...bids].sort((a, b) => b.totalSavings - a.totalSavings)[0] ?? null;
  }
}
