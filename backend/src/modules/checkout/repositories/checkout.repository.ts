import { Injectable } from '@nestjs/common';
import { DatabaseService, DbUserContext } from '../../../infrastructure/database/database.service';
import { DealBookingRow, EscrowTransactionRow } from '../entities/checkout.entity';

@Injectable()
export class CheckoutRepository {
  constructor(private readonly db: DatabaseService) {}

  async lockToken(
    user: DbUserContext,
    payload: {
      poolId: string;
      areaLabel: string;
      paymentMethod: string;
      upiId: string | null;
      loanPreApproved: boolean;
      loanAmount: number | null;
      loanRate: number | null;
      loanEmi: number | null;
      loanDocPath: string | null;
    },
  ): Promise<string> {
    return this.db.withUserContext(user, async (client) => {
      const res = await client.query<{ join_pool_and_lock_token: string }>(
        `SELECT public.join_pool_and_lock_token(
           $1::uuid, $2, $3, $4, $5, $6, $7, $8, $9
         ) AS join_pool_and_lock_token`,
        [
          payload.poolId,
          payload.areaLabel,
          payload.paymentMethod,
          payload.upiId,
          payload.loanPreApproved,
          payload.loanAmount,
          payload.loanRate,
          payload.loanEmi,
          payload.loanDocPath,
        ],
      );
      return res.rows[0].join_pool_and_lock_token;
    });
  }

  async bookDelivery(
    user: DbUserContext,
    payload: {
      poolId: string;
      fulfillmentMode: string;
      scheduledDate: string;
      scheduledSlot: string;
      deliveryAddress: string;
      contactPhone: string;
    },
  ): Promise<string> {
    return this.db.withUserContext(user, async (client) => {
      const res = await client.query<{ book_deal_delivery: string }>(
        `SELECT public.book_deal_delivery($1::uuid, $2, $3, $4, $5, $6) AS book_deal_delivery`,
        [
          payload.poolId,
          payload.fulfillmentMode,
          payload.scheduledDate,
          payload.scheduledSlot,
          payload.deliveryAddress,
          payload.contactPhone,
        ],
      );
      return res.rows[0].book_deal_delivery;
    });
  }

  async findBookingForPool(poolId: string, buyerId: string): Promise<DealBookingRow | null> {
    return this.db.queryOne<DealBookingRow>(
      `SELECT id, pool_id, buyer_id, dealer_id, fulfillment_mode, scheduled_date,
              scheduled_slot, delivery_address, contact_phone, proforma_quote_code,
              status, created_at
       FROM public.deal_bookings
       WHERE pool_id = $1::uuid AND buyer_id = $2::uuid
       LIMIT 1`,
      [poolId, buyerId],
    );
  }

  async findEscrowByBuyer(buyerId: string): Promise<EscrowTransactionRow[]> {
    const res = await this.db.query<EscrowTransactionRow>(
      `SELECT id, receipt_code, buyer_id, buyer_name, pool_id, pool_title, amount,
              payment_method, upi_id, loan_pre_approved_label, status, created_at, refunded_at
       FROM public.escrow_transactions
       WHERE buyer_id = $1::uuid
       ORDER BY created_at DESC`,
      [buyerId],
    );
    return res.rows;
  }
}
