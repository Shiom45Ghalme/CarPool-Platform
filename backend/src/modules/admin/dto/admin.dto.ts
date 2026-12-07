import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdatePoolStatusDto {
  @ApiProperty({ enum: ['Active', 'Awarded', 'Closed'] })
  @IsIn(['Active', 'Awarded', 'Closed'])
  status!: 'Active' | 'Awarded' | 'Closed';
}

export class UpdateDealerKycDto {
  @ApiProperty({ enum: ['Verified', 'Pending Audit', 'Rejected'] })
  @IsIn(['Verified', 'Pending Audit', 'Rejected'])
  status!: 'Verified' | 'Pending Audit' | 'Rejected';
}

export class AdminUsersQueryDto {
  @ApiPropertyOptional({ example: 'nexon' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;
}
