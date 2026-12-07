import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthenticatedUser } from '../../../common/types/auth-user.type';
import { ZonesRepository } from '../../zones/repositories/zones.repository';
import { CreateWeeklyLotDto, SubmitWeeklyBidDto } from '../dto/auction.dto';
import { WeeklyAuctionStateView } from '../entities/auction.entity';
import { AuctionsRepository } from '../repositories/auctions.repository';

@Injectable()
export class AuctionsService {
  constructor(
    private readonly auctionsRepository: AuctionsRepository,
    private readonly zonesRepository: ZonesRepository,
  ) {}

  async getWeeklyAuction(viewer?: AuthenticatedUser): Promise<WeeklyAuctionStateView> {
    const cycle = await this.auctionsRepository.findLatestCycle();
    if (!cycle) {
      return { cycle: null, totalBuyers: 0, lots: [] };
    }

    const { lots, participantsByLot, bidsByLot } = await this.auctionsRepository.findLotsByCycle(
      cycle.id,
    );

    let totalBuyers = 0;
    const lotViews = lots.map((lot) => {
      const participants = participantsByLot.get(lot.id) ?? [];
      const bids = bidsByLot.get(lot.id) ?? [];
      totalBuyers += participants.length;

      return {
        id: lot.id,
        cycleId: lot.cycle_id,
        zoneId: lot.zone_id,
        model: lot.model,
        variant: lot.variant,
        showroomPrice: lot.showroom_price,
        startingBidCap: lot.starting_bid_cap,
        currentLowestBid: lot.current_lowest_bid,
        savings: Math.max(0, lot.showroom_price - lot.current_lowest_bid),
        leadingDealerId: lot.leading_dealer_id,
        leadingDealerName: lot.leading_dealer_name,
        perks: lot.perks,
        status: lot.status,
        committedBuyers: participants.length,
        joined: Boolean(viewer && participants.includes(viewer.sub)),
        bids: bids.map((b) => ({
          id: b.id,
          dealerId: b.dealer_id,
          dealerName: b.dealer_name,
          bidPrice: b.bid_price,
          perks: b.perks,
          createdAt: new Date(b.created_at).toISOString(),
        })),
      };
    });

    return {
      cycle: {
        id: cycle.id,
        title: cycle.title,
        endsAt: new Date(cycle.ends_at).toISOString(),
        status: cycle.status,
      },
      totalBuyers,
      lots: lotViews,
    };
  }

  async joinLot(lotId: string, actor: AuthenticatedUser): Promise<WeeklyAuctionStateView> {
    const lot = await this.auctionsRepository.findLotById(lotId);
    if (!lot) throw new NotFoundException(`Auction lot "${lotId}" not found`);
    if (lot.status === 'Awarded') {
      throw new BadRequestException('This weekly auction lot has already been awarded');
    }

    await this.auctionsRepository.joinLot({ sub: actor.sub, email: actor.email }, lotId);
    return this.getWeeklyAuction(actor);
  }

  async submitBid(
    lotId: string,
    dto: SubmitWeeklyBidDto,
    actor: AuthenticatedUser,
  ): Promise<{ bidId: string; state: WeeklyAuctionStateView }> {
    const bidId = await this.auctionsRepository.submitBid(
      { sub: actor.sub, email: actor.email },
      lotId,
      dto.bidPrice,
      (dto.perks ?? '').trim(),
    );
    const state = await this.getWeeklyAuction(actor);
    return { bidId, state };
  }

  async awardLot(lotId: string, actor: AuthenticatedUser): Promise<WeeklyAuctionStateView> {
    const lot = await this.auctionsRepository.findLotById(lotId);
    if (!lot) throw new NotFoundException(`Auction lot "${lotId}" not found`);

    await this.auctionsRepository.awardLot({ sub: actor.sub, email: actor.email }, lotId);
    return this.getWeeklyAuction(actor);
  }

  async createLot(dto: CreateWeeklyLotDto) {
    const zone = await this.zonesRepository.findById(dto.zoneId);
    if (!zone) {
      throw new NotFoundException(`Zone "${dto.zoneId}" does not exist`);
    }
    if (dto.startingBidCap > dto.showroomPrice) {
      throw new BadRequestException('Starting bid cap cannot exceed showroom on-road price');
    }

    return this.auctionsRepository.createLot({
      cycleId: dto.cycleId,
      zoneId: dto.zoneId,
      model: dto.model.trim(),
      variant: dto.variant?.trim() || 'Weekly Fleet Batch',
      showroomPrice: dto.showroomPrice,
      startingBidCap: dto.startingBidCap,
      perks: dto.perks?.trim() || 'Priority 7-Day Delivery + Free Accessories',
    });
  }
}
