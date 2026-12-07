import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class UpsertZoneDto {
  @ApiPropertyOptional({ example: 'pune-west' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  id?: string;

  @ApiProperty({ example: 'Pune' })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  city!: string;

  @ApiProperty({ example: '411036' })
  @IsString()
  @Matches(/^\d{6}$/, { message: 'primaryPincode must be a 6-digit Indian pincode' })
  primaryPincode!: string;

  @ApiProperty({ example: 'Pune Western Suburbs' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  zoneName!: string;

  @ApiProperty({ example: 'MH-12' })
  @IsString()
  @MinLength(3)
  @MaxLength(16)
  rtoCode!: string;

  @ApiProperty({ type: [String], example: ['411036', '411045', '411021'] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @IsString({ each: true })
  @Matches(/^\d{6}$/, { each: true, message: 'Each covered pincode must be 6 digits' })
  coveredPincodes!: string[];

  @ApiProperty({ example: 58000 })
  @IsInt()
  @Min(0)
  avgSavings!: number;

  @ApiPropertyOptional({ enum: ['Active', 'Paused'], default: 'Active' })
  @IsOptional()
  @IsIn(['Active', 'Paused'])
  status?: 'Active' | 'Paused';
}

export class MatchZoneQueryDto {
  @ApiProperty({ example: '411045' })
  @IsString()
  @MinLength(2)
  @MaxLength(64)
  q!: string;
}
