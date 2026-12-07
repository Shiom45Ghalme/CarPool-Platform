import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class ListPoolsQueryDto {
  @ApiPropertyOptional({ example: 'pune-west' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  zoneId?: string;

  @ApiPropertyOptional({ example: 'Compact SUV' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  segment?: string;

  @ApiPropertyOptional({ example: 'Petrol' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  fuel?: string;

  @ApiPropertyOptional({ enum: ['under-12', '12-18', 'above-18'] })
  @IsOptional()
  @IsIn(['under-12', '12-18', 'above-18'])
  budget?: string;

  @ApiPropertyOptional({ enum: ['model', 'segment'] })
  @IsOptional()
  @IsIn(['model', 'segment'])
  type?: 'model' | 'segment';

  @ApiPropertyOptional({ enum: ['Active', 'Awarded', 'Closed'] })
  @IsOptional()
  @IsIn(['Active', 'Awarded', 'Closed'])
  status?: 'Active' | 'Awarded' | 'Closed';
}

export class CreatePoolDto {
  @ApiProperty({ example: 'Kia Seltos HTX' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  model!: string;

  @ApiPropertyOptional({ example: '1.5L IVT Automatic' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  variant?: string;

  @ApiPropertyOptional({ example: 'Mid-Size SUV', default: 'Mid-Size SUV' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  segment?: string;

  @ApiPropertyOptional({ example: 'Petrol', default: 'Petrol' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  fuel?: string;

  @ApiProperty({ example: 'pune-west' })
  @IsString()
  @MinLength(2)
  @MaxLength(64)
  zoneId!: string;

  @ApiProperty({ example: 1580000 })
  @IsInt()
  @Min(300000)
  @Max(50000000)
  showroomPrice!: number;

  @ApiPropertyOptional({ example: 8, minimum: 3, maximum: 25, default: 8 })
  @IsOptional()
  @IsInt()
  @Min(3)
  @Max(25)
  targetBuyers?: number;

  @ApiPropertyOptional({ enum: ['model', 'segment'], default: 'model' })
  @IsOptional()
  @IsIn(['model', 'segment'])
  type?: 'model' | 'segment';

  @ApiPropertyOptional({ description: 'Admin-only: launch pool on behalf of a buyer UUID' })
  @IsOptional()
  @IsUUID()
  forBuyerId?: string;
}

export class JoinPoolWatchDto {
  @ApiPropertyOptional({ example: 'Pune Western Suburbs (411036)' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  areaLabel?: string;
}
