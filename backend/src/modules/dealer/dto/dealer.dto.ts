import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class SubmitBulkBidDto {
  @ApiProperty({ example: 50000 })
  @IsInt()
  @Min(1000)
  @Max(2000000)
  fleetDiscount!: number;

  @ApiProperty({ example: 10000 })
  @IsInt()
  @Min(0)
  @Max(500000)
  waiverDiscount!: number;

  @ApiProperty({ example: 10 })
  @IsInt()
  @Min(1)
  @Max(180)
  deliveryDays!: number;

  @ApiPropertyOptional({
    type: [String],
    example: ['Priority Allocation', 'Free Extended Warranty'],
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(80, { each: true })
  perks?: string[];

  @ApiPropertyOptional({
    description: 'Admin-only: act on behalf of a specific Verified dealer UUID',
  })
  @IsOptional()
  @IsUUID()
  dealerId?: string;
}

export class UpdateDealerProfileDto {
  @ApiProperty({ example: 'Garve Tata Motors' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({ example: 'Baner Highway (Western Suburbs)' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  branch?: string;

  @ApiPropertyOptional({ example: 'Mumbai-Bangalore Highway, Baner, Pune 411045' })
  @IsOptional()
  @IsString()
  @MaxLength(240)
  address?: string;

  @ApiProperty({ example: 'pune-west' })
  @IsString()
  @MinLength(2)
  @MaxLength(64)
  zoneId!: string;

  @ApiPropertyOptional({ example: 'Tata Motors' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  brands?: string;

  @ApiPropertyOptional({ example: 'Vikram Joshi' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  fleetManagerName?: string;

  @ApiPropertyOptional({ example: '+91 98220 44110' })
  @IsOptional()
  @IsString()
  @MaxLength(24)
  fleetManagerPhone?: string;

  @ApiPropertyOptional({ example: '27AAACG1234F1Z5' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  gstNumber?: string;
}

export class UpdateMemberPdiDto {
  @ApiProperty({ enum: ['Pending', 'PDI Scheduled', '40-Pt PDI Passed'] })
  @IsIn(['Pending', 'PDI Scheduled', '40-Pt PDI Passed'])
  status!: 'Pending' | 'PDI Scheduled' | '40-Pt PDI Passed';

  @ApiPropertyOptional({ example: { exterior: true, vinMatch: true, electronics: true } })
  @IsOptional()
  @IsObject()
  checklist?: Record<string, boolean>;

  @ApiPropertyOptional({ description: 'Storage object path from PDI report upload' })
  @IsOptional()
  @IsString()
  @MaxLength(250)
  reportPath?: string;
}
