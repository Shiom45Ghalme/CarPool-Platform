import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class SubmitWeeklyBidDto {
  @ApiProperty({ example: 1485000, description: 'Must be strictly lower than current_lowest_bid' })
  @IsInt()
  @Min(100000)
  @Max(50000000)
  bidPrice!: number;

  @ApiPropertyOptional({ example: 'Priority 7-Day Delivery + Free Accessories' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  perks?: string;
}

export class CreateWeeklyLotDto {
  @ApiProperty()
  @IsUUID()
  cycleId!: string;

  @ApiProperty({ example: 'pune-west' })
  @IsString()
  @MinLength(2)
  @MaxLength(64)
  zoneId!: string;

  @ApiProperty({ example: 'Hyundai Creta SX(O) IVT' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  model!: string;

  @ApiPropertyOptional({ example: '1.5L Petrol IVT' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  variant?: string;

  @ApiProperty({ example: 1920000 })
  @IsInt()
  @Min(300000)
  @Max(50000000)
  showroomPrice!: number;

  @ApiProperty({ example: 1850000 })
  @IsInt()
  @Min(300000)
  @Max(50000000)
  startingBidCap!: number;

  @ApiPropertyOptional({ example: 'Free 5-Yr Warranty + Zero Handling Fee' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  perks?: string;
}
