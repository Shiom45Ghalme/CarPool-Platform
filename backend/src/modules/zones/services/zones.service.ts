import { Injectable, NotFoundException } from '@nestjs/common';
import { UpsertZoneDto } from '../dto/zone.dto';
import { ZoneRow, ZoneView } from '../entities/zone.entity';
import { ZonesRepository } from '../repositories/zones.repository';

@Injectable()
export class ZonesService {
  constructor(private readonly zonesRepository: ZonesRepository) {}

  async findAll(): Promise<ZoneView[]> {
    const rows = await this.zonesRepository.findAll();
    return rows.map((row) => this.toView(row));
  }

  async findById(id: string): Promise<ZoneView> {
    const row = await this.zonesRepository.findById(id);
    if (!row) {
      throw new NotFoundException(`Zone "${id}" not found`);
    }
    return this.toView(row);
  }

  async matchByQuery(query: string): Promise<{ matched: ZoneView | null; all: ZoneView[] }> {
    const zones = await this.findAll();
    const q = query.trim().toLowerCase();
    if (!q || zones.length === 0) {
      return { matched: null, all: zones };
    }

    const pincodeMatch = zones.find(
      (z) =>
        z.primaryPincode.toLowerCase() === q ||
        z.coveredPincodes.some((pc) => {
          const p = pc.toLowerCase();
          return p === q || q.includes(p);
        }),
    );
    if (pincodeMatch) return { matched: pincodeMatch, all: zones };

    if (q.length >= 3) {
      const prefixMatch = zones.find(
        (z) =>
          z.primaryPincode.toLowerCase().startsWith(q) ||
          z.coveredPincodes.some((pc) => pc.toLowerCase().startsWith(q)),
      );
      if (prefixMatch) return { matched: prefixMatch, all: zones };
    }

    const textMatch = zones.find(
      (z) =>
        q.includes(z.city.toLowerCase()) ||
        z.city.toLowerCase().includes(q) ||
        z.zoneName.toLowerCase().includes(q) ||
        z.rtoCode.toLowerCase().includes(q),
    );
    return { matched: textMatch ?? null, all: zones };
  }

  async upsert(dto: UpsertZoneDto): Promise<ZoneView> {
    const rawId = dto.id && dto.id.trim().length > 0 ? dto.id : `${dto.city}-${dto.zoneName}`;
    const id = rawId
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/(^-+|-+$)/g, '');

    const row = await this.zonesRepository.upsert({
      id,
      city: dto.city.trim(),
      primaryPincode: dto.primaryPincode.trim(),
      zoneName: dto.zoneName.trim(),
      rtoCode: dto.rtoCode.trim().toUpperCase(),
      coveredPincodes: Array.from(new Set(dto.coveredPincodes.map((p) => p.trim()))),
      avgSavings: dto.avgSavings,
      status: dto.status ?? 'Active',
    });

    return this.toView(row);
  }

  private toView(row: ZoneRow): ZoneView {
    return {
      id: row.id,
      city: row.city,
      primaryPincode: row.primary_pincode,
      zoneName: row.zone_name,
      rtoCode: row.rto_code,
      coveredPincodes: row.covered_pincodes ?? [],
      dealersCount: row.dealers_count,
      avgSavings: row.avg_savings,
      status: row.status,
    };
  }
}
