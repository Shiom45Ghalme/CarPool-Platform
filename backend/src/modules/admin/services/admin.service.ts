import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthenticatedUser } from '../../../common/types/auth-user.type';
import { SupabaseService } from '../../../infrastructure/supabase/supabase.service';
import { CheckoutService } from '../../checkout/services/checkout.service';
import { DealerRepository } from '../../dealer/repositories/dealer.repository';
import { DealerService } from '../../dealer/services/dealer.service';
import { PoolsService } from '../../pools/services/pools.service';
import { AdminRepository } from '../repositories/admin.repository';

@Injectable()
export class AdminService {
  constructor(
    private readonly adminRepository: AdminRepository,
    private readonly poolsService: PoolsService,
    private readonly dealerRepository: DealerRepository,
    private readonly dealerService: DealerService,
    private readonly checkoutService: CheckoutService,
    private readonly supabaseService: SupabaseService,
  ) {}

  async getOverview(actor: AuthenticatedUser) {
    const [pools, buyers, dealers, escrowRows] = await Promise.all([
      this.poolsService.listPools({}, actor),
      this.adminRepository.findBuyerUsers(),
      this.dealerRepository.findAll(),
      this.adminRepository.findAllEscrow(),
    ]);

    const nodalEscrowHeld = escrowRows
      .filter((e) => !e.status.toLowerCase().includes('refunded'))
      .reduce((sum, e) => sum + e.amount, 0);
    const verifiedDealersCount = dealers.filter((d) => d.kyc_status === 'Verified').length;

    return {
      activePoolsCount: pools.length,
      normalUsersCount: buyers.length,
      nodalEscrowHeld,
      verifiedDealersCount,
      totalDealersCount: dealers.length,
    };
  }

  async listPools(actor: AuthenticatedUser) {
    return this.poolsService.listPools({}, actor);
  }

  async updatePoolStatus(poolId: string, status: string) {
    const updated = await this.adminRepository.updatePoolStatus(poolId, status);
    if (!updated) {
      throw new NotFoundException(`Car pool "${poolId}" not found`);
    }
    return { poolId, status };
  }

  async listAllBids(actor: AuthenticatedUser) {
    const pools = await this.poolsService.listPools({}, actor);
    return pools
      .flatMap((p) =>
        p.bids.map((b) => ({
          ...b,
          poolModel: p.model,
          poolVariant: p.variant,
          poolZoneId: p.zoneId,
        })),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async awardBid(bidId: string, actor: AuthenticatedUser) {
    await this.adminRepository.awardBid({ sub: actor.sub, email: actor.email }, bidId);
    return { bidId, status: 'Awarded' };
  }

  async listAllEscrow() {
    const rows = await this.adminRepository.findAllEscrow();
    return rows.map((row) => this.checkoutService.toEscrowView(row));
  }

  async refundEscrow(escrowId: string, actor: AuthenticatedUser) {
    await this.adminRepository.refundEscrow({ sub: actor.sub, email: actor.email }, escrowId);
    return { escrowId, status: 'Refunded to Source' };
  }

  async listUsersWithDreamCars(actor: AuthenticatedUser, searchQuery?: string) {
    const [buyers, pools] = await Promise.all([
      this.adminRepository.findBuyerUsers(searchQuery),
      this.poolsService.listPools({}, actor),
    ]);

    return buyers.map((u) => {
      const dreamCar = u.dream_car_model?.trim() ?? null;
      const matchedPool = dreamCar
        ? pools.find((p) => p.model.toLowerCase() === dreamCar.toLowerCase())
        : undefined;
      const joinedPool = pools.find((p) => p.members.some((m) => m.buyerId === u.id));
      const tokenLocked = joinedPool
        ? joinedPool.members.some((m) => m.buyerId === u.id && m.tokenPaid)
        : false;

      return {
        id: u.id,
        fullName: u.full_name,
        email: u.email,
        phone: u.phone,
        defaultZoneId: u.default_zone_id,
        dreamCarModel: u.dream_car_model,
        dreamCarVariant: u.dream_car_variant,
        dreamCarBudget: u.dream_car_budget,
        dreamCarUpdatedAt: u.dream_car_updated_at
          ? new Date(u.dream_car_updated_at).toISOString()
          : null,
        matchedPoolId: matchedPool?.id ?? null,
        joinedPoolId: joinedPool?.id ?? null,
        joinedPoolModel: joinedPool?.model ?? null,
        tokenLocked,
      };
    });
  }

  async listDealers() {
    const rows = await this.dealerRepository.findAll();
    return rows.map((r) => this.dealerService.toDealerView(r));
  }

  async updateDealerKyc(dealerId: string, status: string, actor: AuthenticatedUser) {
    const dealer = await this.dealerRepository.findById(dealerId);
    if (!dealer) {
      throw new NotFoundException(`Dealership "${dealerId}" not found`);
    }
    await this.adminRepository.approveDealerKyc(
      { sub: actor.sub, email: actor.email },
      dealerId,
      status,
    );
    return { dealerId, kycStatus: status };
  }

  async getDealerKycSignedUrl(dealerId: string) {
    const dealer = await this.dealerRepository.findById(dealerId);
    if (!dealer) {
      throw new NotFoundException(`Dealership "${dealerId}" not found`);
    }
    if (!dealer.kyc_doc_path) {
      throw new NotFoundException('This dealership has not uploaded a KYC document');
    }
    const signedUrl = await this.supabaseService.createSignedUrl(
      'dealer-kyc-docs',
      dealer.kyc_doc_path,
      3600,
    );
    return {
      dealerId,
      objectPath: dealer.kyc_doc_path,
      signedUrl,
    };
  }
}
