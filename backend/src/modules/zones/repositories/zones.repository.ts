import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../infrastructure/database/database.service';
import { ZoneRow } from '../entities/zone.entity';

@Injectable()
export class ZonesRepository {
  constructor(private readonly db: DatabaseService) {}

  async findAll(): Promise<ZoneRow[]> {
    const res = await this.db.query<ZoneRow>(
      `SELECT id, city, primary_pincode, zone_name, rto_code, covered_pincodes,
              dealers_count, avg_savings, status
       FROM public.zones
       ORDER BY city ASC, zone_name ASC`,
    );
    return res.rows;
  }

  async findById(id: string): Promise<ZoneRow | null> {
    return this.db.queryOne<ZoneRow>(
      `SELECT id, city, primary_pincode, zone_name, rto_code, covered_pincodes,
              dealers_count, avg_savings, status
       FROM public.zones
       WHERE id = $1`,
      [id],
    );
  }

  async upsert(payload: {
    id: string;
    city: string;
    primaryPincode: string;
    zoneName: string;
    rtoCode: string;
    coveredPincodes: string[];
    avgSavings: number;
    status: 'Active' | 'Paused';
  }): Promise<ZoneRow> {
    const row = await this.db.queryOne<ZoneRow>(
      `INSERT INTO public.zones (
         id, city, primary_pincode, zone_name, rto_code, covered_pincodes, avg_savings, status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (id) DO UPDATE SET
         city = excluded.city,
         primary_pincode = excluded.primary_pincode,
         zone_name = excluded.zone_name,
         rto_code = excluded.rto_code,
         covered_pincodes = excluded.covered_pincodes,
         avg_savings = excluded.avg_savings,
         status = excluded.status
       RETURNING id, city, primary_pincode, zone_name, rto_code, covered_pincodes,
                 dealers_count, avg_savings, status`,
      [
        payload.id,
        payload.city,
        payload.primaryPincode,
        payload.zoneName,
        payload.rtoCode,
        payload.coveredPincodes,
        payload.avgSavings,
        payload.status,
      ],
    );
    return row!;
  }
}
