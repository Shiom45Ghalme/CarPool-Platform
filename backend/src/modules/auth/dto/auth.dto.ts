import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { UserRole } from '../../../common/types/auth-user.type';

export class LoginDto {
  @ApiProperty({ example: 'rohan.kulkarni@gmail.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'CarPoolDemo@2026' })
  @IsString()
  @MinLength(6)
  @MaxLength(128)
  password!: string;
}

export class SignupDto {
  @ApiProperty({ example: 'aarav.deshmukh@gmail.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'StrongPass@2026' })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @ApiProperty({ example: 'Aarav Deshmukh' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  fullName!: string;

  @ApiPropertyOptional({ example: '+91 98230 11223' })
  @IsOptional()
  @IsString()
  @MaxLength(24)
  phone?: string;

  @ApiProperty({ enum: [UserRole.BUYER, UserRole.DEALER], default: UserRole.BUYER })
  @IsIn([UserRole.BUYER, UserRole.DEALER])
  role!: UserRole.BUYER | UserRole.DEALER;

  @ApiPropertyOptional({ example: 'pune-west' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  defaultZoneId?: string;

  @ApiPropertyOptional({ example: 'Sahyadri Elite Motors' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  dealerName?: string;

  @ApiPropertyOptional({ example: 'Baner Highway' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  branch?: string;

  @ApiPropertyOptional({ example: 'Baner Road, Pune' })
  @IsOptional()
  @IsString()
  @MaxLength(240)
  address?: string;

  @ApiPropertyOptional({ example: 'Tata, Mahindra' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  brands?: string;
}

export class DemoLoginDto {
  @ApiProperty({ enum: UserRole, example: UserRole.BUYER })
  @IsEnum(UserRole)
  role!: UserRole;
}

export class RefreshTokenDto {
  @ApiPropertyOptional({ description: 'Refresh JWT when not sent via HttpOnly cookie' })
  @IsOptional()
  @IsString()
  @MinLength(20)
  refreshToken?: string;
}

export class UpdateDefaultZoneDto {
  @ApiProperty({ example: 'pune-west' })
  @IsString()
  @MinLength(2)
  @MaxLength(64)
  zoneId!: string;
}

export class UpdateDreamCarDto {
  @ApiProperty({ example: 'Tata Nexon Creative+ S' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  model!: string;

  @ApiProperty({ example: '1.2L Turbo DCA Petrol' })
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  variant!: string;

  @ApiProperty({ example: '₹12L–₹14L' })
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  budget!: string;

  @ApiPropertyOptional({ example: 'pune-west' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  zoneId?: string;
}
