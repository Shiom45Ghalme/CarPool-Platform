import { Injectable } from '@nestjs/common';
import { DatabaseService, DbUserContext } from '../../../infrastructure/database/database.service';
import { DealerRow } from '../entities/dealer.entity';

@Injectable()
export class DealerRepository {
  constructor(private readonly db: DatabaseService) {}

  async findByOwnerUserId(ownerUserId: string): Promise<DealerRow | null> {
    return this.db.queryOne<DealerRow>(
      `SELECT id, owner_user_id, name, branch, address, zone_id, brands, rating,
              reviews_count, fleet_manager_name, fleet_manager_phone, gst_number,
              kyc_status, kyc_doc_path, created_at, updated_at
       FROM public.dealers
       WHERE owner_user_id = $1::uuid
       LIMIT 1`,
      [ownerUserId],
    );
  }

  async findById(dealerId: string): Promise<DealerRow | null> {
    return this.db.queryOne<DealerRow>(
      `SELECT id, owner_user_id, name, branch, address, zone_id, brands, rating,
              reviews_count, fleet_manager_name, fleet_manager_phone, gst_number,
              kyc_status, kyc_doc_path, created_at, updated_at
       FROM public.dealers
       WHERE id = $1::uuid`,
      [dealerId],
    );
  }

  async findAll(): Promise<DealerRow[]> {
    const res = await this.db.query<DealerRow>(
      `SELECT id, owner_user_id, name, branch, address, zone_id, brands, rating,
              reviews_count, fleet_manager_name, fleet_manager_phone, gst_number,
              kyc_status, kyc_doc_path, created_at, updated_at
       FROM public.dealers
       ORDER BY created_at DESC`,
    );
    return res.rows;
  }

  async updateProfile(
    dealerId: string,
    payload: {
      name: string;
      branch: string;
      address: string;
      zoneId: string;
      brands: string;
      fleetManagerName: string;
      fleetManagerPhone: string;
      gstNumber: string;
    },
  ): Promise<DealerRow | null> {
    return this.db.queryOne<DealerRow>(
      `UPDATE public.dealers
       SET name = $2,
           branch = $3,
           address = $4,
           zone_id = $5,
           brands = $6,
           fleet_manager_name = $7,
           fleet_manager_phone = $8,
           gst_number = $9,
           updated_at = now()
       WHERE id = $1::uuid
       RETURNING id, owner_user_id, name, branch, address, zone_id, brands, rating,
                 reviews_count, fleet_manager_name, fleet_manager_phone, gst_number,
                 kyc_status, kyc_doc_path, created_at, updated_at`,
      [
        dealerId,
        payload.name,
        payload.branch,
        payload.address,
        payload.zoneId,
        payload.brands,
        payload.fleetManagerName,
        payload.fleetManagerPhone,
        payload.gstNumber,
      ],
    );
  }

  async updateKycDocPath(dealerId: string, objectPath: string): Promise<void> {
    await this.db.query(
      `UPDATE public.dealers SET kyc_doc_path = $2, updated_at = now() WHERE id = $1::uuid`,
      [dealerId, objectPath],
    );
  }

  async submitBulkBid(
    user: DbUserContext,
    payload: {
      poolId: string;
      fleetDiscount: number;
      waiverDiscount: number;
      deliveryDays: number;
      perks: string[];
      dealerId?: string;
    },
  ): Promise<string> {
    return this.db.withUserContext(user, async (client) => {
      const res = await client.query<{ submit_dealer_bid: string }>(
        `SELECT public.submit_dealer_bid($1::uuid, $2, $3, $4, $5::text[], $6::uuid) AS submit_dealer_bid`,
        [
          payload.poolId,
          payload.fleetDiscount,
          payload.waiverDiscount,
          payload.deliveryDays,
          payload.perks,
          payload.dealerId ?? null,
        ],
      );
      return res.rows[0].submit_dealer_bid;
    });
  }

  async findMemberContext(
    memberId: string,
  ): Promise<{ id: string; pool_id: string; pdi_report_path: string | null } | null> {
    return this.db.queryOne<{ id: string; pool_id: string; pdi_report_path: string | null }>(
      `SELECT id, pool_id, pdi_report_path FROM public.pool_members WHERE id = $1::uuid`,
      [memberId],
    );
  }

  async updateMemberPdi(
    user: DbUserContext,
    payload: {
      memberId: string;
      status: string;
      checklist: Record<string, boolean>;
      reportPath?: string;
    },
  ): Promise<void> {
    await this.db.withUserContext(user, async (client) => {
      await client.query(`SELECT public.update_member_pdi($1::uuid, $2, $3::jsonb, $4)`, [
        payload.memberId,
        payload.status,
        JSON.stringify(payload.checklist),
        payload.reportPath ?? null,
      ]);
    });
  }
}
