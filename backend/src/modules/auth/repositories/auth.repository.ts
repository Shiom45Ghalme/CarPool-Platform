import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../../infrastructure/database/database.service';
import { AuthContextRow, ProfileRow } from '../entities/profile.entity';

@Injectable()
export class AuthRepository {
  constructor(private readonly db: DatabaseService) {}

  async findAuthContextById(userId: string): Promise<AuthContextRow | null> {
    return this.db.queryOne<AuthContextRow>(
      `SELECT p.id, p.email, p.full_name, p.role, p.default_zone_id,
              d.id AS dealer_id, d.kyc_status AS dealer_kyc_status
       FROM public.profiles p
       LEFT JOIN public.dealers d ON d.owner_user_id = p.id
       WHERE p.id = $1`,
      [userId],
    );
  }

  async findProfileById(userId: string): Promise<ProfileRow | null> {
    return this.db.queryOne<ProfileRow>(
      `SELECT id, full_name, email, phone, role, default_zone_id,
              dream_car_model, dream_car_variant, dream_car_budget,
              dream_car_updated_at, created_at, updated_at
       FROM public.profiles
       WHERE id = $1`,
      [userId],
    );
  }

  async ensureZoneExists(zoneId: string): Promise<boolean> {
    const row = await this.db.queryOne<{ id: string }>(
      `SELECT id FROM public.zones WHERE id = $1`,
      [zoneId],
    );
    return row !== null;
  }

  async updateDefaultZone(userId: string, zoneId: string): Promise<ProfileRow> {
    const exists = await this.ensureZoneExists(zoneId);
    if (!exists) {
      throw new NotFoundException(`Zone "${zoneId}" does not exist`);
    }
    const row = await this.db.queryOne<ProfileRow>(
      `UPDATE public.profiles
       SET default_zone_id = $2, updated_at = now()
       WHERE id = $1
       RETURNING id, full_name, email, phone, role, default_zone_id,
                 dream_car_model, dream_car_variant, dream_car_budget,
                 dream_car_updated_at, created_at, updated_at`,
      [userId, zoneId],
    );
    if (!row) throw new NotFoundException('Profile not found');
    return row;
  }

  async updateDreamCar(
    userId: string,
    payload: { model: string; variant: string; budget: string; zoneId?: string },
  ): Promise<ProfileRow> {
    if (payload.zoneId && !(await this.ensureZoneExists(payload.zoneId))) {
      throw new NotFoundException(`Zone "${payload.zoneId}" does not exist`);
    }
    const row = await this.db.queryOne<ProfileRow>(
      `UPDATE public.profiles
       SET dream_car_model = $2,
           dream_car_variant = $3,
           dream_car_budget = $4,
           default_zone_id = COALESCE($5, default_zone_id),
           dream_car_updated_at = now(),
           updated_at = now()
       WHERE id = $1
       RETURNING id, full_name, email, phone, role, default_zone_id,
                 dream_car_model, dream_car_variant, dream_car_budget,
                 dream_car_updated_at, created_at, updated_at`,
      [
        userId,
        payload.model.trim(),
        payload.variant.trim(),
        payload.budget.trim(),
        payload.zoneId ?? null,
      ],
    );
    if (!row) throw new NotFoundException('Profile not found');
    return row;
  }
}
