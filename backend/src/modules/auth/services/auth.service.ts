import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import type { StringValue } from 'ms';
import { AuthenticatedUser, UserRole } from '../../../common/types/auth-user.type';
import { SupabaseService } from '../../../infrastructure/supabase/supabase.service';
import {
  DemoLoginDto,
  LoginDto,
  SignupDto,
  UpdateDefaultZoneDto,
  UpdateDreamCarDto,
} from '../dto/auth.dto';
import { ProfileRow, UserProfileView } from '../entities/profile.entity';
import { AuthRepository } from '../repositories/auth.repository';
import { TokenBlacklistService } from './token-blacklist.service';

export interface IssuedTokens {
  tokenType: 'Bearer';
  accessToken: string;
  refreshToken: string;
  accessExpiresIn: string;
  refreshExpiresIn: string;
}

export interface AuthSessionResult {
  requiresEmailConfirmation: boolean;
  user: UserProfileView | null;
  tokens: IssuedTokens | null;
}

@Injectable()
export class AuthService {
  private readonly demoEmails: Record<UserRole, string> = {
    [UserRole.BUYER]: 'rohan.kulkarni@gmail.com',
    [UserRole.DEALER]: 'fleet@garvetata.in',
    [UserRole.ADMIN]: 'admin@carpoolcoop.in',
  };

  constructor(
    private readonly authRepository: AuthRepository,
    private readonly supabaseService: SupabaseService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly blacklist: TokenBlacklistService,
  ) {}

  async login(dto: LoginDto): Promise<AuthSessionResult> {
    const email = dto.email.trim().toLowerCase();
    const { data, error } = await this.supabaseService.anonClient.auth.signInWithPassword({
      email,
      password: dto.password,
    });

    if (error || !data.user) {
      throw new UnauthorizedException(error?.message ?? 'Invalid email or password');
    }

    return this.buildSessionForUserId(data.user.id);
  }

  async signup(dto: SignupDto): Promise<AuthSessionResult> {
    const zoneId = dto.defaultZoneId ?? 'pune-west';
    if (!(await this.authRepository.ensureZoneExists(zoneId))) {
      throw new BadRequestException(`Zone "${zoneId}" does not exist`);
    }

    const { data, error } = await this.supabaseService.anonClient.auth.signUp({
      email: dto.email.trim().toLowerCase(),
      password: dto.password,
      options: {
        data: {
          full_name: dto.fullName.trim(),
          phone: (dto.phone ?? '').trim(),
          role: dto.role,
          default_zone_id: zoneId,
          dealer_name: dto.dealerName?.trim(),
          branch: dto.branch?.trim(),
          address: dto.address?.trim(),
          brands: dto.brands?.trim(),
        },
      },
    });

    if (error) {
      throw new BadRequestException(error.message);
    }

    if (!data.user || !data.session) {
      return {
        requiresEmailConfirmation: true,
        user: null,
        tokens: null,
      };
    }

    return this.buildSessionForUserId(data.user.id);
  }

  async demoLogin(dto: DemoLoginDto): Promise<AuthSessionResult> {
    const enabled = this.configService.get<string>('ENABLE_DEMO_AUTH') === 'true';
    if (!enabled) {
      throw new ForbiddenException('Demo login is disabled in this environment');
    }
    const email = this.demoEmails[dto.role];
    const password = this.configService.getOrThrow<string>('DEMO_ACCOUNT_PASSWORD');
    return this.login({ email, password });
  }

  async refresh(user: AuthenticatedUser): Promise<AuthSessionResult> {
    // Rotate refresh token so replaying the old refresh token fails.
    this.blacklist.revoke(user.jti, user.exp);
    return this.buildSessionForUserId(user.sub);
  }

  logout(user: AuthenticatedUser, refreshToken?: string): { loggedOut: true } {
    this.blacklist.revoke(user.jti, user.exp);

    if (refreshToken) {
      try {
        const refreshSecret = this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');
        const decoded = this.jwtService.verify<{ jti?: string; exp?: number }>(refreshToken, {
          secret: refreshSecret,
        });
        if (decoded.jti) {
          this.blacklist.revoke(decoded.jti, decoded.exp);
        }
      } catch {
        // Ignore malformed/expired refresh token during logout.
      }
    }
    return { loggedOut: true };
  }

  async getMe(userId: string): Promise<UserProfileView> {
    const [profile, ctx] = await Promise.all([
      this.authRepository.findProfileById(userId),
      this.authRepository.findAuthContextById(userId),
    ]);
    if (!profile) {
      throw new UnauthorizedException('User profile not found');
    }
    return this.toProfileView(profile, ctx?.dealer_id ?? null, ctx?.dealer_kyc_status ?? null);
  }

  async updateDefaultZone(userId: string, dto: UpdateDefaultZoneDto): Promise<UserProfileView> {
    const updated = await this.authRepository.updateDefaultZone(userId, dto.zoneId.trim());
    const ctx = await this.authRepository.findAuthContextById(userId);
    return this.toProfileView(updated, ctx?.dealer_id ?? null, ctx?.dealer_kyc_status ?? null);
  }

  async updateDreamCar(userId: string, dto: UpdateDreamCarDto): Promise<UserProfileView> {
    const updated = await this.authRepository.updateDreamCar(userId, dto);
    const ctx = await this.authRepository.findAuthContextById(userId);
    return this.toProfileView(updated, ctx?.dealer_id ?? null, ctx?.dealer_kyc_status ?? null);
  }

  private async buildSessionForUserId(userId: string): Promise<AuthSessionResult> {
    const [profile, ctx] = await Promise.all([
      this.authRepository.findProfileById(userId),
      this.authRepository.findAuthContextById(userId),
    ]);

    if (!profile || !ctx) {
      throw new UnauthorizedException('User profile record not found in Supabase');
    }

    const accessSecret = this.configService.getOrThrow<string>('JWT_ACCESS_SECRET');
    const refreshSecret = this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');
    const accessExpiresIn = this.configService.get<string>('JWT_ACCESS_TTL', '15m') as StringValue;
    const refreshExpiresIn = this.configService.get<string>('JWT_REFRESH_TTL', '7d') as StringValue;

    const accessToken = await this.jwtService.signAsync(
      {
        sub: ctx.id,
        email: ctx.email,
        role: ctx.role,
        jti: randomUUID(),
        type: 'access' as const,
      },
      { secret: accessSecret, expiresIn: accessExpiresIn },
    );

    const refreshToken = await this.jwtService.signAsync(
      {
        sub: ctx.id,
        email: ctx.email,
        role: ctx.role,
        jti: randomUUID(),
        type: 'refresh' as const,
      },
      { secret: refreshSecret, expiresIn: refreshExpiresIn },
    );

    return {
      requiresEmailConfirmation: false,
      user: this.toProfileView(profile, ctx.dealer_id, ctx.dealer_kyc_status),
      tokens: {
        tokenType: 'Bearer',
        accessToken,
        refreshToken,
        accessExpiresIn,
        refreshExpiresIn,
      },
    };
  }

  private toProfileView(
    row: ProfileRow,
    dealerId: string | null,
    dealerKycStatus: string | null,
  ): UserProfileView {
    return {
      id: row.id,
      fullName: row.full_name,
      email: row.email,
      phone: row.phone,
      role: row.role,
      defaultZoneId: row.default_zone_id,
      dreamCarModel: row.dream_car_model,
      dreamCarVariant: row.dream_car_variant,
      dreamCarBudget: row.dream_car_budget,
      dreamCarUpdatedAt: row.dream_car_updated_at
        ? new Date(row.dream_car_updated_at).toISOString()
        : null,
      dealerId,
      dealerKycStatus,
    };
  }
}
