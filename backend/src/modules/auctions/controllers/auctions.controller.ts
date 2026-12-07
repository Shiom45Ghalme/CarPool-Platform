import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Public } from '../../../common/decorators/public.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { RequireVerifiedDealer } from '../../../common/decorators/verified-dealer.decorator';
import { AuthenticatedUser, UserRole } from '../../../common/types/auth-user.type';
import { CreateWeeklyLotDto, SubmitWeeklyBidDto } from '../dto/auction.dto';
import { AuctionsService } from '../services/auctions.service';

@ApiTags('Weekly Reverse Auctions')
@Controller('auctions/weekly')
export class AuctionsController {
  constructor(private readonly auctionsService: AuctionsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Get active weekly reverse auction cycle, lots, participants & bids' })
  getWeeklyAuction(@CurrentUser() viewer?: AuthenticatedUser) {
    return this.auctionsService.getWeeklyAuction(viewer);
  }

  @ApiBearerAuth()
  @Post('lots/:lotId/join')
  @ApiOperation({ summary: 'Buyer/Admin: Join weekly fleet auction lot demand batch' })
  joinLot(
    @Param('lotId', new ParseUUIDPipe()) lotId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.auctionsService.joinLot(lotId, user);
  }

  @ApiBearerAuth()
  @Roles(UserRole.DEALER, UserRole.ADMIN)
  @RequireVerifiedDealer()
  @Post('lots/:lotId/bids')
  @ApiOperation({
    summary: 'Verified Dealer/Admin: Place strictly lower reverse bid on weekly lot',
  })
  submitBid(
    @Param('lotId', new ParseUUIDPipe()) lotId: string,
    @Body() dto: SubmitWeeklyBidDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.auctionsService.submitBid(lotId, dto, user);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Post('lots')
  @ApiOperation({ summary: 'Admin: Schedule a new weekly auction vehicle lot' })
  createLot(@Body() dto: CreateWeeklyLotDto) {
    return this.auctionsService.createLot(dto);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Post('lots/:lotId/award')
  @ApiOperation({ summary: 'Admin: Award and close weekly auction lot to lowest bidder' })
  awardLot(
    @Param('lotId', new ParseUUIDPipe()) lotId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.auctionsService.awardLot(lotId, user);
  }
}
