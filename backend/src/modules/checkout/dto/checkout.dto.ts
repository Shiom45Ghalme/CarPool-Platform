import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class EmiPreviewDto {
  @ApiProperty({ example: 1340000 })
  @IsInt()
  @Min(300000)
  @Max(50000000)
  showroomPrice!: number;

  @ApiProperty({ example: 20, minimum: 10, maximum: 80 })
  @IsNumber()
  @Min(10)
  @Max(80)
  downPaymentPct!: number;

  @ApiPropertyOptional({ example: 60, minimum: 12, maximum: 84, default: 60 })
  @IsOptional()
  @IsInt()
  @Min(12)
  @Max(84)
  tenureMonths?: number;

  @ApiPropertyOptional({ example: 8.65, default: 8.65 })
  @IsOptional()
  @IsNumber()
  @Min(5)
  @Max(24)
  annualRate?: number;
}

export class LockTokenDto {
  @ApiProperty()
  @IsUUID()
  poolId!: string;

  @ApiProperty({ example: 'Pune Western Suburbs (411036)' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  areaLabel!: string;

  @ApiProperty({ enum: ['UPI', 'NETBANKING', 'CARD'], example: 'UPI' })
  @IsIn(['UPI', 'NETBANKING', 'CARD'])
  paymentMethod!: 'UPI' | 'NETBANKING' | 'CARD';

  @ApiPropertyOptional({ example: 'rohan@okhdfcbank' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  upiId?: string;

  @ApiProperty({ default: true })
  @IsBoolean()
  loanPreApproved!: boolean;

  @ApiPropertyOptional({ example: 20, minimum: 10, maximum: 80, default: 20 })
  @IsOptional()
  @IsNumber()
  @Min(10)
  @Max(80)
  downPaymentPct?: number;

  @ApiPropertyOptional({ example: 60, minimum: 12, maximum: 84, default: 60 })
  @IsOptional()
  @IsInt()
  @Min(12)
  @Max(84)
  tenureMonths?: number;

  @ApiPropertyOptional({ description: 'Storage object path returned from POST /checkout/loan-doc' })
  @IsOptional()
  @IsString()
  @MaxLength(250)
  loanDocPath?: string;
}

export class BookDeliveryDto {
  @ApiProperty({ enum: ['Showroom Pickup', 'Doorstep Delivery'], example: 'Showroom Pickup' })
  @IsIn(['Showroom Pickup', 'Doorstep Delivery'])
  fulfillmentMode!: 'Showroom Pickup' | 'Doorstep Delivery';

  @ApiProperty({ example: '2026-12-15' })
  @IsString()
  @MinLength(4)
  @MaxLength(40)
  scheduledDate!: string;

  @ApiProperty({ example: '11:00 AM - 01:00 PM' })
  @IsString()
  @MinLength(3)
  @MaxLength(64)
  scheduledSlot!: string;

  @ApiPropertyOptional({ example: 'Baner Road, Pune 411045' })
  @IsOptional()
  @IsString()
  @MaxLength(240)
  deliveryAddress?: string;

  @ApiPropertyOptional({ example: '+91 98230 11223' })
  @IsOptional()
  @IsString()
  @MaxLength(24)
  contactPhone?: string;
}
