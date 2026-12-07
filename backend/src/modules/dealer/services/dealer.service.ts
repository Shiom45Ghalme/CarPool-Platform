import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import {
  sanitizeStorageFileName,
  validateUploadedDocument,
} from '../../../common/utils/file-validation';
import { AuthenticatedUser, UserRole } from '../../../common/types/auth-user.type';
import { SupabaseService } from '../../../infrastructure/supabase/supabase.service';
import { PoolsRepository } from '../../pools/repositories/pools.repository';
import { PoolsService } from '../../pools/services/pools.service';
import { ZonesRepository } from '../../zones/repositories/zones.repository';
import { SubmitBulkBidDto, UpdateDealerProfileDto, UpdateMemberPdiDto } from '../dto/dealer.dto';
import { DealerRow, DealerView } from '../entities/dealer.entity';
import { DealerRepository } from '../repositories/dealer.repository';

@Injectable()
export class DealerService {
  constructor(
    private readonly dealerRepository: DealerRepository,
    private readonly poolsRepository: PoolsRepository,
    private readonly poolsService: PoolsService,
    private readonly zonesRepository: ZonesRepository,
    private readonly supabaseService: SupabaseService,
  ) {}

  async getOverview(actor: AuthenticatedUser) {
    const [dealer, pools] = await Promise.all([
      this.dealerRepository.findByOwnerUserId(actor.sub),
      this.poolsService.listPools({}, actor),
    ]);

    const allBids = pools.flatMap((p) => p.bids);
    const myBids = dealer ? allBids.filter((b) => b.dealerId === dealer.id) : allBids;
    const leadingBidsCount = myBids.filter(
      (b) => b.status === 'Leading Bid' || b.status === 'Awarded',
    ).length;
    const tokenBuyersCount = pools.reduce(
      (sum, p) => sum + p.members.filter((m) => m.tokenPaid).length,
      0,
    );

    return {
      dealer: dealer ? this.toDealerView(dealer) : null,
      metrics: {
        activePoolsCount: pools.length,
        mySubmittedBidsCount: myBids.length,
        leadingOrAwardedBidsCount: leadingBidsCount,
        verifiedTokenBuyersCount: tokenBuyersCount,
      },
    };
  }

  async getMyProfile(actor: AuthenticatedUser): Promise<DealerView | null> {
    const row = await this.dealerRepository.findByOwnerUserId(actor.sub);
    return row ? this.toDealerView(row) : null;
  }

  async updateMyProfile(
    dto: UpdateDealerProfileDto,
    actor: AuthenticatedUser,
  ): Promise<DealerView> {
    const dealer = await this.dealerRepository.findByOwnerUserId(actor.sub);
    if (!dealer) {
      throw new NotFoundException('No dealership profile linked to this account');
    }

    const zone = await this.zonesRepository.findById(dto.zoneId);
    if (!zone) {
      throw new NotFoundException(`Zone "${dto.zoneId}" does not exist`);
    }

    const updated = await this.dealerRepository.updateProfile(dealer.id, {
      name: dto.name.trim(),
      branch: (dto.branch ?? '').trim(),
      address: (dto.address ?? '').trim(),
      zoneId: dto.zoneId,
      brands: (dto.brands ?? 'Multi-Brand').trim(),
      fleetManagerName: (dto.fleetManagerName ?? '').trim(),
      fleetManagerPhone: (dto.fleetManagerPhone ?? '').trim(),
      gstNumber: (dto.gstNumber ?? '').trim().toUpperCase(),
    });
    return this.toDealerView(updated!);
  }

  async uploadKycDoc(
    actor: AuthenticatedUser,
    file: Express.Multer.File | undefined,
  ): Promise<{ objectPath: string; signedUrl: string }> {
    const dealer = await this.dealerRepository.findByOwnerUserId(actor.sub);
    if (!dealer) {
      throw new NotFoundException('No dealership profile linked to this account');
    }

    const validFile = validateUploadedDocument(file);
    const safeName = sanitizeStorageFileName(validFile.originalname);
    const objectPath = `${actor.sub}/${Date.now()}_${safeName}`;

    await this.supabaseService.uploadFile(
      'dealer-kyc-docs',
      objectPath,
      validFile.buffer,
      validFile.mimetype,
    );
    await this.dealerRepository.updateKycDocPath(dealer.id, objectPath);

    const signedUrl = await this.supabaseService.createSignedUrl(
      'dealer-kyc-docs',
      objectPath,
      3600,
    );
    return { objectPath, signedUrl };
  }

  async listRfqs(actor: AuthenticatedUser) {
    return this.poolsService.listPools({}, actor);
  }

  async submitBulkBid(poolId: string, dto: SubmitBulkBidDto, actor: AuthenticatedUser) {
    const agg = await this.poolsRepository.findPoolByIdOrSlug(poolId);
    if (!agg) {
      throw new NotFoundException(`Car pool "${poolId}" not found`);
    }
    if (agg.pool.status === 'Closed') {
      throw new ForbiddenException('Cannot submit bid on a closed pool');
    }

    if (dto.dealerId && actor.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only admins can submit bids on behalf of another dealer');
    }

    const bidId = await this.dealerRepository.submitBulkBid(
      { sub: actor.sub, email: actor.email },
      {
        poolId: agg.pool.id,
        fleetDiscount: dto.fleetDiscount,
        waiverDiscount: dto.waiverDiscount,
        deliveryDays: dto.deliveryDays,
        perks: (dto.perks ?? []).map((p) => p.trim()).filter(Boolean),
        dealerId: dto.dealerId,
      },
    );

    const pool = await this.poolsService.getPoolById(agg.pool.id, actor);
    return { bidId, pool };
  }

  async listAllocations(actor: AuthenticatedUser) {
    const [dealer, pools] = await Promise.all([
      this.dealerRepository.findByOwnerUserId(actor.sub),
      this.poolsService.listPools({}, actor),
    ]);

    return pools.filter((p) => {
      if (actor.role === UserRole.ADMIN || !dealer) return p.winningBid !== null;
      return p.bids.some(
        (b) => b.dealerId === dealer.id && (b.status === 'Leading Bid' || b.status === 'Awarded'),
      );
    });
  }

  async uploadPdiReport(
    memberId: string,
    actor: AuthenticatedUser,
    file: Express.Multer.File | undefined,
  ): Promise<{ objectPath: string; signedUrl: string }> {
    const member = await this.dealerRepository.findMemberContext(memberId);
    if (!member) {
      throw new NotFoundException(`Cohort member "${memberId}" not found`);
    }

    if (actor.role !== UserRole.ADMIN) {
      const pool = await this.poolsService.getPoolById(member.pool_id, actor);
      const isLeadingOrWinner = pool.bids.some(
        (b) =>
          b.dealerId === actor.dealerId && (b.status === 'Leading Bid' || b.status === 'Awarded'),
      );
      if (!isLeadingOrWinner) {
        throw new ForbiddenException(
          'Only the leading or awarded dealership may upload PDI reports for this cohort member',
        );
      }
    }

    const validFile = validateUploadedDocument(file);
    const safeName = sanitizeStorageFileName(validFile.originalname);
    const objectPath = `${memberId}/${Date.now()}_${safeName}`;

    await this.supabaseService.uploadFile(
      'pdi-reports',
      objectPath,
      validFile.buffer,
      validFile.mimetype,
    );
    const signedUrl = await this.supabaseService.createSignedUrl('pdi-reports', objectPath, 3600);

    return { objectPath, signedUrl };
  }

  async updateMemberPdi(memberId: string, dto: UpdateMemberPdiDto, actor: AuthenticatedUser) {
    if (dto.reportPath && !dto.reportPath.startsWith(`${memberId}/`)) {
      throw new ForbiddenException('PDI report path must belong to this cohort member');
    }

    await this.dealerRepository.updateMemberPdi(
      { sub: actor.sub, email: actor.email },
      {
        memberId,
        status: dto.status,
        checklist: dto.checklist ?? {},
        reportPath: dto.reportPath,
      },
    );

    return { memberId, pdiStatus: dto.status, reportPath: dto.reportPath ?? null };
  }

  toDealerView(row: DealerRow): DealerView {
    return {
      id: row.id,
      ownerUserId: row.owner_user_id,
      name: row.name,
      branch: row.branch,
      address: row.address,
      zoneId: row.zone_id,
      brands: row.brands,
      rating: Number(row.rating),
      reviewsCount: row.reviews_count,
      fleetManagerName: row.fleet_manager_name,
      fleetManagerPhone: row.fleet_manager_phone,
      gstNumber: row.gst_number,
      kycStatus: row.kyc_status,
      kycDocPath: row.kyc_doc_path,
      createdAt: new Date(row.created_at).toISOString(),
      updatedAt: new Date(row.updated_at).toISOString(),
    };
  }
}
