import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Public } from '../../../common/decorators/public.decorator';
import { AuthenticatedUser } from '../../../common/types/auth-user.type';
import { MAX_UPLOAD_BYTES } from '../../../common/utils/file-validation';
import { BookDeliveryDto, EmiPreviewDto, LockTokenDto } from '../dto/checkout.dto';
import { CheckoutService } from '../services/checkout.service';

@ApiTags('Checkout, EMI & Escrow')
@Controller('checkout')
export class CheckoutController {
  constructor(private readonly checkoutService: CheckoutService) {}

  @Public()
  @Post('emi-preview')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Calculate monthly EMI and pre-approval principal for vehicle financing',
  })
  previewEmi(@Body() dto: EmiPreviewDto) {
    return this.checkoutService.previewEmi(dto);
  }

  @ApiBearerAuth()
  @Post('loan-doc')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_UPLOAD_BYTES },
    }),
  )
  @ApiOperation({ summary: 'Upload buyer PAN/Income slip to Supabase Storage (buyer-loan-docs)' })
  uploadLoanDoc(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    return this.checkoutService.uploadLoanDocument(user, file);
  }

  @ApiBearerAuth()
  @Post('token-lock')
  @ApiOperation({ summary: 'Atomically join cohort & lock ₹5,000 refundable nodal escrow token' })
  lockToken(@Body() dto: LockTokenDto, @CurrentUser() user: AuthenticatedUser) {
    return this.checkoutService.lockToken(dto, user);
  }

  @ApiBearerAuth()
  @Post('pools/:poolId/bookings')
  @ApiOperation({
    summary: 'Book showroom pickup or doorstep delivery slot & generate proforma code',
  })
  bookDelivery(
    @Param('poolId') poolId: string,
    @Body() dto: BookDeliveryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.checkoutService.bookDelivery(poolId, dto, user);
  }

  @ApiBearerAuth()
  @Get('pools/:poolId/booking')
  @ApiOperation({ summary: 'Fetch authenticated buyer fulfillment booking for a pool' })
  getMyBooking(@Param('poolId') poolId: string, @CurrentUser() user: AuthenticatedUser) {
    return this.checkoutService.getBookingForPool(poolId, user.sub);
  }

  @ApiBearerAuth()
  @Get('escrow/me')
  @ApiOperation({ summary: 'List authenticated buyer nodal escrow receipts' })
  getMyEscrow(@CurrentUser() user: AuthenticatedUser) {
    return this.checkoutService.getMyEscrow(user.sub);
  }
}
