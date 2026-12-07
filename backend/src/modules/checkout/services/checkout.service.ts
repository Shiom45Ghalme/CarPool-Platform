import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  sanitizeStorageFileName,
  validateUploadedDocument,
} from '../../../common/utils/file-validation';
import { calcMonthlyEmi } from '../../../common/utils/finance';
import { AuthenticatedUser } from '../../../common/types/auth-user.type';
import { SupabaseService } from '../../../infrastructure/supabase/supabase.service';
import { PoolsRepository } from '../../pools/repositories/pools.repository';
import { BookDeliveryDto, EmiPreviewDto, LockTokenDto } from '../dto/checkout.dto';
import {
  DealBookingRow,
  DealBookingView,
  EmiPreviewView,
  EscrowTransactionRow,
  EscrowTransactionView,
} from '../entities/checkout.entity';
import { CheckoutRepository } from '../repositories/checkout.repository';

const DEFAULT_LOAN_ANNUAL_RATE = 8.65;

@Injectable()
export class CheckoutService {
  constructor(
    private readonly checkoutRepository: CheckoutRepository,
    private readonly poolsRepository: PoolsRepository,
    private readonly supabaseService: SupabaseService,
  ) {}

  previewEmi(dto: EmiPreviewDto): EmiPreviewView {
    const tenureMonths = dto.tenureMonths ?? 60;
    const annualRatePercent = dto.annualRate ?? DEFAULT_LOAN_ANNUAL_RATE;
    const downPaymentAmount = Math.round(dto.showroomPrice * (dto.downPaymentPct / 100));
    const loanPrincipal = Math.max(0, dto.showroomPrice - downPaymentAmount);
    const estimatedMonthlyEmi = calcMonthlyEmi(loanPrincipal, annualRatePercent, tenureMonths);

    return {
      showroomPrice: dto.showroomPrice,
      downPaymentPct: dto.downPaymentPct,
      downPaymentAmount,
      loanPrincipal,
      annualRatePercent,
      tenureMonths,
      estimatedMonthlyEmi,
    };
  }

  async uploadLoanDocument(
    actor: AuthenticatedUser,
    file: Express.Multer.File | undefined,
  ): Promise<{ objectPath: string; signedUrl: string }> {
    const validFile = validateUploadedDocument(file);
    const safeName = sanitizeStorageFileName(validFile.originalname);
    const objectPath = `${actor.sub}/${Date.now()}_${safeName}`;

    await this.supabaseService.uploadFile(
      'buyer-loan-docs',
      objectPath,
      validFile.buffer,
      validFile.mimetype,
    );
    const signedUrl = await this.supabaseService.createSignedUrl(
      'buyer-loan-docs',
      objectPath,
      3600,
    );

    return { objectPath, signedUrl };
  }

  async lockToken(
    dto: LockTokenDto,
    actor: AuthenticatedUser,
  ): Promise<{ receiptCode: string; poolId: string }> {
    const agg = await this.poolsRepository.findPoolByIdOrSlug(dto.poolId);
    if (!agg) {
      throw new NotFoundException(`Car pool "${dto.poolId}" not found`);
    }
    if (agg.pool.status === 'Closed') {
      throw new ForbiddenException('Cannot lock an escrow token for a closed pool');
    }
    if (dto.paymentMethod === 'UPI') {
      const upi = dto.upiId?.trim() ?? '';
      if (!upi.includes('@') || upi.length < 5) {
        throw new BadRequestException(
          'A valid UPI ID (e.g. name@bank) is required for UPI payment',
        );
      }
    }

    // Ensure loan doc paths uploaded by users remain scoped to their own folder
    if (dto.loanDocPath && !dto.loanDocPath.startsWith(`${actor.sub}/`)) {
      throw new ForbiddenException('Invalid loan document path ownership');
    }

    // Server-side authoritative EMI & loan calculation
    let loanAmount: number | null = null;
    let loanRate: number | null = null;
    let loanEmi: number | null = null;
    if (dto.loanPreApproved) {
      const emi = this.previewEmi({
        showroomPrice: agg.pool.showroom_price,
        downPaymentPct: dto.downPaymentPct ?? 20,
        tenureMonths: dto.tenureMonths ?? 60,
        annualRate: DEFAULT_LOAN_ANNUAL_RATE,
      });
      loanAmount = emi.loanPrincipal;
      loanRate = emi.annualRatePercent;
      loanEmi = emi.estimatedMonthlyEmi;
    }

    const receiptCode = await this.checkoutRepository.lockToken(
      { sub: actor.sub, email: actor.email },
      {
        poolId: agg.pool.id,
        areaLabel: dto.areaLabel.trim(),
        paymentMethod: dto.paymentMethod,
        upiId: dto.paymentMethod === 'UPI' ? dto.upiId!.trim() : null,
        loanPreApproved: dto.loanPreApproved,
        loanAmount,
        loanRate,
        loanEmi,
        loanDocPath: dto.loanDocPath ?? null,
      },
    );

    return { receiptCode, poolId: agg.pool.id };
  }

  async bookDelivery(
    poolId: string,
    dto: BookDeliveryDto,
    actor: AuthenticatedUser,
  ): Promise<{ proformaQuoteCode: string; booking: DealBookingView | null }> {
    const agg = await this.poolsRepository.findPoolByIdOrSlug(poolId);
    if (!agg) {
      throw new NotFoundException(`Car pool "${poolId}" not found`);
    }
    if (
      dto.fulfillmentMode === 'Doorstep Delivery' &&
      (!dto.deliveryAddress || dto.deliveryAddress.trim().length < 5)
    ) {
      throw new BadRequestException('Delivery address is required for Doorstep Delivery');
    }

    const proformaQuoteCode = await this.checkoutRepository.bookDelivery(
      { sub: actor.sub, email: actor.email },
      {
        poolId: agg.pool.id,
        fulfillmentMode: dto.fulfillmentMode,
        scheduledDate: dto.scheduledDate.trim(),
        scheduledSlot: dto.scheduledSlot.trim(),
        deliveryAddress: (dto.deliveryAddress ?? '').trim(),
        contactPhone: (dto.contactPhone ?? '').trim(),
      },
    );

    const booking = await this.getBookingForPool(agg.pool.id, actor.sub);
    return { proformaQuoteCode, booking };
  }

  async getBookingForPool(poolIdOrSlug: string, buyerId: string): Promise<DealBookingView | null> {
    const agg = await this.poolsRepository.findPoolByIdOrSlug(poolIdOrSlug);
    if (!agg) {
      throw new NotFoundException(`Car pool "${poolIdOrSlug}" not found`);
    }
    const row = await this.checkoutRepository.findBookingForPool(agg.pool.id, buyerId);
    return row ? this.toBookingView(row) : null;
  }

  async getMyEscrow(buyerId: string): Promise<EscrowTransactionView[]> {
    const rows = await this.checkoutRepository.findEscrowByBuyer(buyerId);
    return rows.map((row) => this.toEscrowView(row));
  }

  toEscrowView(row: EscrowTransactionRow): EscrowTransactionView {
    return {
      id: row.id,
      receiptCode: row.receipt_code,
      buyerId: row.buyer_id,
      buyerName: row.buyer_name,
      poolId: row.pool_id,
      poolTitle: row.pool_title,
      amount: row.amount,
      paymentMethod: row.payment_method,
      upiId: row.upi_id,
      loanPreApprovedLabel: row.loan_pre_approved_label,
      status: row.status,
      createdAt: new Date(row.created_at).toISOString(),
      refundedAt: row.refunded_at ? new Date(row.refunded_at).toISOString() : null,
    };
  }

  private toBookingView(row: DealBookingRow): DealBookingView {
    return {
      id: row.id,
      poolId: row.pool_id,
      buyerId: row.buyer_id,
      dealerId: row.dealer_id,
      fulfillmentMode: row.fulfillment_mode,
      scheduledDate: row.scheduled_date,
      scheduledSlot: row.scheduled_slot,
      deliveryAddress: row.delivery_address,
      contactPhone: row.contact_phone,
      proformaQuoteCode: row.proforma_quote_code,
      status: row.status,
      createdAt: new Date(row.created_at).toISOString(),
    };
  }
}
