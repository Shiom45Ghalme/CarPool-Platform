import { Injectable } from '@nestjs/common';
import { DatabaseService, DbUserContext } from '../../../infrastructure/database/database.service';
import {
  WeeklyAuctionBidRow,
  WeeklyAuctionCycleRow,
  WeeklyAuctionLotRow,
} from '../entities/auction.entity';

@Injectable()
export class AuctionsRepository {
  constructor(private readonly db: DatabaseService) {}

  async findLatestCycle(): Promise<WeeklyAuctionCycleRow | null> {
    return this.db.queryOne<WeeklyAuctionCycleRow>(
      `SELECT id, title, ends_at, status, created_at
       FROM public.weekly_auction_cycles
       ORDER BY created_at DESC
       LIMIT 1`,
    );
  }

  async findLotsByCycle(cycleId: string): Promise<{
    lots: WeeklyAuctionLotRow[];
    participantsByLot: Map<string, string[]>;
    bidsByLot: Map<string, WeeklyAuctionBidRow[]>;
  }> {
    const lotsRes = await this.db.query<WeeklyAuctionLotRow>(
      `SELECT id, cycle_id, zone_id, model, variant, showroom_price, starting_bid_cap,
              current_lowest_bid, leading_dealer_id, leading_dealer_name, perks, status, created_at
       FROM public.weekly_auction_lots
       WHERE cycle_id = $1::uuid
       ORDER BY created_at DESC`,
      [cycleId],
    );

    const lots = lotsRes.rows;
    const participantsByLot = new Map<string, string[]>();
    const bidsByLot = new Map<string, WeeklyAuctionBidRow[]>();

    if (lots.length === 0) {
      return { lots, participantsByLot, bidsByLot };
    }

    const lotIds = lots.map((l) => l.id);
    const [partRes, bidRes] = await Promise.all([
      this.db.query<{ lot_id: string; buyer_id: string }>(
        `SELECT lot_id, buyer_id
         FROM public.weekly_auction_participants
         WHERE lot_id = ANY($1::uuid[])`,
        [lotIds],
      ),
      this.db.query<WeeklyAuctionBidRow>(
        `SELECT id, lot_id, dealer_id, dealer_name, bid_price, perks, created_at
         FROM public.weekly_auction_bids
         WHERE lot_id = ANY($1::uuid[])
         ORDER BY created_at DESC`,
        [lotIds],
      ),
    ]);

    for (const p of partRes.rows) {
      const list = participantsByLot.get(p.lot_id) ?? [];
      list.push(p.buyer_id);
      participantsByLot.set(p.lot_id, list);
    }

    for (const b of bidRes.rows) {
      const list = bidsByLot.get(b.lot_id) ?? [];
      list.push(b);
      bidsByLot.set(b.lot_id, list);
    }

    return { lots, participantsByLot, bidsByLot };
  }

  async findLotById(lotId: string): Promise<WeeklyAuctionLotRow | null> {
    return this.db.queryOne<WeeklyAuctionLotRow>(
      `SELECT id, cycle_id, zone_id, model, variant, showroom_price, starting_bid_cap,
              current_lowest_bid, leading_dealer_id, leading_dealer_name, perks, status, created_at
       FROM public.weekly_auction_lots
       WHERE id = $1::uuid`,
      [lotId],
    );
  }

  async joinLot(user: DbUserContext, lotId: string): Promise<void> {
    await this.db.withUserContext(user, async (client) => {
      await client.query(`SELECT public.join_weekly_lot($1::uuid)`, [lotId]);
    });
  }

  async submitBid(
    user: DbUserContext,
    lotId: string,
    bidPrice: number,
    perks: string,
  ): Promise<string> {
    return this.db.withUserContext(user, async (client) => {
      const res = await client.query<{ submit_weekly_bid: string }>(
        `SELECT public.submit_weekly_bid($1::uuid, $2, $3) AS submit_weekly_bid`,
        [lotId, bidPrice, perks],
      );
      return res.rows[0].submit_weekly_bid;
    });
  }

  async awardLot(user: DbUserContext, lotId: string): Promise<void> {
    await this.db.withUserContext(user, async (client) => {
      await client.query(`SELECT public.award_weekly_lot($1::uuid)`, [lotId]);
    });
  }

  async createLot(payload: {
    cycleId: string;
    zoneId: string;
    model: string;
    variant: string;
    showroomPrice: number;
    startingBidCap: number;
    perks: string;
  }): Promise<WeeklyAuctionLotRow> {
    const row = await this.db.queryOne<WeeklyAuctionLotRow>(
      `INSERT INTO public.weekly_auction_lots (
         cycle_id, zone_id, model, variant, showroom_price, starting_bid_cap,
         current_lowest_bid, leading_dealer_name, perks, status
       )
       VALUES ($1::uuid, $2, $3, $4, $5, $6, $6, 'Authorized Zone Dealer', $7, 'Live Bidding')
       RETURNING id, cycle_id, zone_id, model, variant, showroom_price, starting_bid_cap,
                 current_lowest_bid, leading_dealer_id, leading_dealer_name, perks, status, created_at`,
      [
        payload.cycleId,
        payload.zoneId,
        payload.model,
        payload.variant,
        payload.showroomPrice,
        payload.startingBidCap,
        payload.perks,
      ],
    );
    return row!;
  }
}
