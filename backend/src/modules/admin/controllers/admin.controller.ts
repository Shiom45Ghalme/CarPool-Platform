import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { AuthenticatedUser, UserRole } from '../../../common/types/auth-user.type';
import { AdminUsersQueryDto, UpdateDealerKycDto, UpdatePoolStatusDto } from '../dto/admin.dto';
import { AdminService } from '../services/admin.service';

@ApiTags('Admin Control Tower')
@ApiBearerAuth()
@Roles(UserRole.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Control Tower KPI metrics' })
  getOverview(@CurrentUser() user: AuthenticatedUser) {
    return this.adminService.getOverview(user);
  }

  @Get('pools')
  @ApiOperation({ summary: 'List all geo & segment pools' })
  listPools(@CurrentUser() user: AuthenticatedUser) {
    return this.adminService.listPools(user);
  }

  @Patch('pools/:poolId/status')
  @ApiOperation({ summary: 'Open or close a vehicle group pool' })
  updatePoolStatus(
    @Param('poolId', new ParseUUIDPipe()) poolId: string,
    @Body() dto: UpdatePoolStatusDto,
  ) {
    return this.adminService.updatePoolStatus(poolId, dto.status);
  }

  @Get('bids')
  @ApiOperation({ summary: 'Inspect all reverse-auction dealer bids' })
  listBids(@CurrentUser() user: AuthenticatedUser) {
    return this.adminService.listAllBids(user);
  }

  @Post('bids/:bidId/award')
  @ApiOperation({ summary: 'Award winning dealership fleet allocation for a pool' })
  awardBid(
    @Param('bidId', new ParseUUIDPipe()) bidId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.adminService.awardBid(bidId, user);
  }

  @Get('escrow')
  @ApiOperation({ summary: 'Audit all buyer nodal escrow token transactions' })
  listEscrow() {
    return this.adminService.listAllEscrow();
  }

  @Post('escrow/:escrowId/refund')
  @ApiOperation({ summary: 'Trigger instant refund of ₹5,000 nodal escrow hold' })
  refundEscrow(
    @Param('escrowId', new ParseUUIDPipe()) escrowId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.adminService.refundEscrow(escrowId, user);
  }

  @Get('users')
  @ApiOperation({ summary: 'List buyers, chosen Dream Cars, and pool matching status' })
  listUsers(@Query() query: AdminUsersQueryDto, @CurrentUser() user: AuthenticatedUser) {
    return this.adminService.listUsersWithDreamCars(user, query.q);
  }

  @Get('dealers')
  @ApiOperation({ summary: 'List all registered dealerships & KYC verification state' })
  listDealers() {
    return this.adminService.listDealers();
  }

  @Patch('dealers/:dealerId/kyc')
  @ApiOperation({ summary: 'Approve, suspend, or reject dealership KYC' })
  updateDealerKyc(
    @Param('dealerId', new ParseUUIDPipe()) dealerId: string,
    @Body() dto: UpdateDealerKycDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.adminService.updateDealerKyc(dealerId, dto.status, user);
  }

  @Get('dealers/:dealerId/kyc-doc')
  @ApiOperation({ summary: 'Get signed Storage URL for a dealership KYC document' })
  getDealerKycDoc(@Param('dealerId', new ParseUUIDPipe()) dealerId: string) {
    return this.adminService.getDealerKycSignedUrl(dealerId);
  }
}
