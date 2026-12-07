import { Injectable } from '@nestjs/common';
import { DatabaseService, DbUserContext } from '../../../infrastructure/database/database.service';
import { ProfileRow } from '../../auth/entities/profile.entity';
import { EscrowTransactionRow } from '../../checkout/entities/checkout.entity';

@Injectable()
export class AdminRepository {
  constructor(private readonly db: DatabaseService) {}

  async findBuyerUsers(searchQuery?: string): Promise<ProfileRow[]> {
    const q = searchQuery?.trim();
    if (q) {
      const like = `%${q}%`;
      const res = await this.db.query<ProfileRow>(
        `SELECT id, full_name, email, phone, role, default_zone_id,
                dream_car_model, dream_car_variant, dream_car_budget,
                dream_car_updated_at, created_at, updated_at
         FROM public.profiles
         WHERE role = 'buyer'
           AND (
             full_name ILIKE $1
             OR email ILIKE $1
             OR COALESCE(dream_car_model, '') ILIKE $1
           )
         ORDER BY dream_car_updated_at DESC NULLS LAST, created_at DESC`,
        [like],
      );
      return res.rows;
    }

    const res = await this.db.query<ProfileRow>(
      `SELECT id, full_name, email, phone, role, default_zone_id,
              dream_car_model, dream_car_variant, dream_car_budget,
              dream_car_updated_at, created_at, updated_at
       FROM public.profiles
       WHERE role = 'buyer'
       ORDER BY dream_car_updated_at DESC NULLS LAST, created_at DESC`,
    );
    return res.rows;
  }

  async findAllEscrow(): Promise<EscrowTransactionRow[]> {
    const res = await this.db.query<EscrowTransactionRow>(
      `SELECT id, receipt_code, buyer_id, buyer_name, pool_id, pool_title, amount,
              payment_method, upi_id, loan_pre_approved_label, status, created_at, refunded_at
       FROM public.escrow_transactions
       ORDER BY created_at DESC`,
    );
    return res.rows;
  }

  async updatePoolStatus(poolId: string, status: string): Promise<boolean> {
    const res = await this.db.query(`UPDATE public.pools SET status = $2 WHERE id = $1::uuid`, [
      poolId,
      status,
    ]);
    return (res.rowCount ?? 0) > 0;
  }

  async awardBid(user: DbUserContext, bidId: string): Promise<void> {
    await this.db.withUserContext(user, async (client) => {
      await client.query(`SELECT public.award_pool_bid($1::uuid)`, [bidId]);
    });
  }

  async refundEscrow(user: DbUserContext, escrowId: string): Promise<void> {
    await this.db.withUserContext(user, async (client) => {
      await client.query(`SELECT public.refund_escrow($1::uuid)`, [escrowId]);
    });
  }

  async approveDealerKyc(user: DbUserContext, dealerId: string, status: string): Promise<void> {
    await this.db.withUserContext(user, async (client) => {
      await client.query(`SELECT public.approve_dealer_kyc($1::uuid, $2)`, [dealerId, status]);
    });
  }
}
