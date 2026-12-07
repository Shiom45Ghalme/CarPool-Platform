import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { RequireVerifiedDealer } from '../../../common/decorators/verified-dealer.decorator';
import { AuthenticatedUser, UserRole } from '../../../common/types/auth-user.type';
import { MAX_UPLOAD_BYTES } from '../../../common/utils/file-validation';
import { SubmitBulkBidDto, UpdateDealerProfileDto, UpdateMemberPdiDto } from '../dto/dealer.dto';
import { DealerService } from '../services/dealer.service';

@ApiTags('Dealer Portal')
@ApiBearerAuth()
@Roles(UserRole.DEALER, UserRole.ADMIN)
@Controller('dealer')
export class DealerController {
  constructor(private readonly dealerService: DealerService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Dealer dashboard metrics & KYC status' })
  getOverview(@CurrentUser() user: AuthenticatedUser) {
    return this.dealerService.getOverview(user);
  }

  @Get('profile')
  @ApiOperation({ summary: 'Get authenticated dealer showroom & KYC profile' })
  getProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.dealerService.getMyProfile(user);
  }

  @Patch('profile')
  @ApiOperation({ summary: 'Update dealership showroom metadata (non-KYC fields)' })
  updateProfile(@Body() dto: UpdateDealerProfileDto, @CurrentUser() user: AuthenticatedUser) {
    return this.dealerService.updateMyProfile(dto, user);
  }

  @Post('profile/kyc-doc')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_UPLOAD_BYTES },
    }),
  )
  @ApiOperation({ summary: 'Upload dealership KYC verification file to dealer-kyc-docs bucket' })
  uploadKycDoc(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    return this.dealerService.uploadKycDoc(user, file);
  }

  @Get('rfqs')
  @ApiOperation({ summary: 'List live regional pool RFQs & competing dealer bids' })
  listRfqs(@CurrentUser() user: AuthenticatedUser) {
    return this.dealerService.listRfqs(user);
  }

  @RequireVerifiedDealer()
  @Post('rfqs/:poolId/bids')
  @ApiOperation({
    summary: 'Verified Dealer/Admin: Submit competitive fleet bulk quote on pool RFQ',
  })
  submitBid(
    @Param('poolId') poolId: string,
    @Body() dto: SubmitBulkBidDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.dealerService.submitBulkBid(poolId, dto, user);
  }

  @Get('allocations')
  @ApiOperation({ summary: 'List won/leading pools & buyer delivery cohorts assigned to dealer' })
  listAllocations(@CurrentUser() user: AuthenticatedUser) {
    return this.dealerService.listAllocations(user);
  }

  @RequireVerifiedDealer()
  @Post('allocations/:memberId/pdi-report')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_UPLOAD_BYTES },
    }),
  )
  @ApiOperation({
    summary: 'Verified Dealer/Admin: Upload 40-Pt PDI certificate to pdi-reports bucket',
  })
  uploadPdiReport(
    @Param('memberId', new ParseUUIDPipe()) memberId: string,
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    return this.dealerService.uploadPdiReport(memberId, user, file);
  }

  @RequireVerifiedDealer()
  @Patch('allocations/:memberId/pdi')
  @ApiOperation({
    summary: 'Verified Dealer/Admin: Update cohort member 40-Pt PDI checklist & status',
  })
  updateMemberPdi(
    @Param('memberId', new ParseUUIDPipe()) memberId: string,
    @Body() dto: UpdateMemberPdiDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.dealerService.updateMemberPdi(memberId, dto, user);
  }
}
