import { Injectable } from '@nestjs/common';
import { DatabaseService, DbUserContext } from '../../../infrastructure/database/database.service';
import { ListPoolsQueryDto } from '../dto/pool.dto';
import {
  CarCatalogRow,
  DealerBidWithDealerRow,
  PoolMemberRow,
  PoolRow,
  PoolTierRow,
} from '../entities/pool.entity';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface HydratedPoolAggregate {
  pool: PoolRow;
  tiers: PoolTierRow[];
  members: PoolMemberRow[];
  bids: DealerBidWithDealerRow[];
}

@Injectable()
export class PoolsRepository {
  constructor(private readonly db: DatabaseService) {}

  async findCatalog(): Promise<CarCatalogRow[]> {
    const res = await this.db.query<CarCatalogRow>(
      `SELECT id, brand, model, variant, segment, fuel, budget_bracket,
              showroom_price, color_hex, is_popular_dream
       FROM public.car_catalog
       ORDER BY model ASC`,
    );
    return res.rows;
  }

  async findPools(filters: ListPoolsQueryDto): Promise<HydratedPoolAggregate[]> {
    const clauses: string[] = [];
    const params: unknown[] = [];

    if (filters.zoneId) {
      params.push(filters.zoneId);
      clauses.push(`zone_id = $${params.length}`);
    }
    if (filters.segment) {
      params.push(filters.segment);
      clauses.push(`segment = $${params.length}`);
    }
    if (filters.fuel) {
      params.push(filters.fuel);
      clauses.push(`fuel = $${params.length}`);
    }
    if (filters.budget) {
      params.push(filters.budget);
      clauses.push(`budget_bracket = $${params.length}`);
    }
    if (filters.type) {
      params.push(filters.type);
      clauses.push(`type = $${params.length}`);
    }
    if (filters.status) {
      params.push(filters.status);
      clauses.push(`status = $${params.length}`);
    }

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const poolRes = await this.db.query<PoolRow>(
      `SELECT id, slug, type, catalog_id, brand, model, variant, segment, fuel,
              budget_bracket, zone_id, showroom_price, target_buyers, token_amount,
              color_hex, status, closes_at
       FROM public.pools
       ${whereSql}
       ORDER BY created_at DESC`,
      params,
    );

    if (poolRes.rows.length === 0) return [];
    return this.hydratePools(poolRes.rows);
  }

  async findPoolByIdOrSlug(idOrSlug: string): Promise<HydratedPoolAggregate | null> {
    const isUuid = UUID_REGEX.test(idOrSlug);
    const pool = await this.db.queryOne<PoolRow>(
      `SELECT id, slug, type, catalog_id, brand, model, variant, segment, fuel,
              budget_bracket, zone_id, showroom_price, target_buyers, token_amount,
              color_hex, status, closes_at
       FROM public.pools
       WHERE ${isUuid ? 'id = $1::uuid OR slug = $2' : 'slug = $1'}
       LIMIT 1`,
      isUuid ? [idOrSlug, idOrSlug] : [idOrSlug],
    );
    if (!pool) return null;
    const hydrated = await this.hydratePools([pool]);
    return hydrated[0] ?? null;
  }

  async createPoolWithTiers(
    user: DbUserContext,
    payload: {
      model: string;
      variant?: string;
      segment?: string;
      fuel?: string;
      zoneId: string;
      showroomPrice: number;
      targetBuyers?: number;
      type?: 'model' | 'segment';
      forBuyerId?: string;
    },
  ): Promise<string> {
    return this.db.withUserContext(user, async (client) => {
      const res = await client.query<{ create_pool_with_tiers: string }>(
        `SELECT public.create_pool_with_tiers($1, $2, $3, $4, $5, $6, $7, $8, $9) AS create_pool_with_tiers`,
        [
          payload.model.trim(),
          (payload.variant ?? 'Standard Variant').trim(),
          payload.segment ?? 'Mid-Size SUV',
          payload.fuel ?? 'Petrol',
          payload.zoneId,
          payload.showroomPrice,
          payload.targetBuyers ?? 8,
          payload.type ?? 'model',
          payload.forBuyerId ?? null,
        ],
      );
      return res.rows[0].create_pool_with_tiers;
    });
  }

  async joinPoolWatch(user: DbUserContext, poolId: string, areaLabel?: string): Promise<string> {
    return this.db.withUserContext(user, async (client) => {
      const res = await client.query<{ join_pool_watch: string }>(
        `SELECT public.join_pool_watch($1::uuid, $2) AS join_pool_watch`,
        [poolId, areaLabel?.trim() || null],
      );
      return res.rows[0].join_pool_watch;
    });
  }

  private async hydratePools(pools: PoolRow[]): Promise<HydratedPoolAggregate[]> {
    const poolIds = pools.map((p) => p.id);

    const [tiersRes, membersRes, bidsRes] = await Promise.all([
      this.db.query<PoolTierRow>(
        `SELECT id, pool_id, tier_order, label, min_buyers, discount_amount
         FROM public.pool_tiers
         WHERE pool_id = ANY($1::uuid[])
         ORDER BY tier_order ASC`,
        [poolIds],
      ),
      this.db.query<PoolMemberRow>(
        `SELECT id, pool_id, buyer_id, buyer_display_name, area_label, token_paid,
                loan_pre_approved, loan_amount, loan_rate, loan_emi, loan_doc_path,
                pdi_status, pdi_checklist, pdi_report_path, joined_at
         FROM public.pool_members
         WHERE pool_id = ANY($1::uuid[])
         ORDER BY joined_at ASC`,
        [poolIds],
      ),
      this.db.query<DealerBidWithDealerRow>(
        `SELECT db.id, db.pool_id, db.dealer_id, db.fleet_discount, db.waiver_discount,
                db.delivery_days, db.perks, db.status, db.created_at,
                d.owner_user_id AS dealer_owner_user_id,
                d.name AS dealer_name, d.branch AS dealer_branch, d.address AS dealer_address,
                d.zone_id AS dealer_zone_id, d.brands AS dealer_brands, d.rating AS dealer_rating,
                d.reviews_count AS dealer_reviews_count, d.fleet_manager_name AS dealer_fleet_manager_name,
                d.fleet_manager_phone AS dealer_fleet_manager_phone, d.gst_number AS dealer_gst_number,
                d.kyc_status AS dealer_kyc_status
         FROM public.dealer_bids db
         LEFT JOIN public.dealers d ON d.id = db.dealer_id
         WHERE db.pool_id = ANY($1::uuid[])
         ORDER BY db.created_at DESC`,
        [poolIds],
      ),
    ]);

    const tiersByPool = new Map<string, PoolTierRow[]>();
    for (const tier of tiersRes.rows) {
      const list = tiersByPool.get(tier.pool_id) ?? [];
      list.push(tier);
      tiersByPool.set(tier.pool_id, list);
    }

    const membersByPool = new Map<string, PoolMemberRow[]>();
    for (const member of membersRes.rows) {
      const list = membersByPool.get(member.pool_id) ?? [];
      list.push(member);
      membersByPool.set(member.pool_id, list);
    }

    const bidsByPool = new Map<string, DealerBidWithDealerRow[]>();
    for (const bid of bidsRes.rows) {
      const list = bidsByPool.get(bid.pool_id) ?? [];
      list.push(bid);
      bidsByPool.set(bid.pool_id, list);
    }

    return pools.map((pool) => ({
      pool,
      tiers: tiersByPool.get(pool.id) ?? [],
      members: membersByPool.get(pool.id) ?? [],
      bids: bidsByPool.get(pool.id) ?? [],
    }));
  }
}
