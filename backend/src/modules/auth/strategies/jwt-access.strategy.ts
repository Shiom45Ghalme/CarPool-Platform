import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthenticatedUser, UserRole } from '../../../common/types/auth-user.type';
import { AuthRepository } from '../repositories/auth.repository';
import { TokenBlacklistService } from '../services/token-blacklist.service';

export interface JwtTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  jti: string;
  type: 'access' | 'refresh';
  exp?: number;
}

function extractAccessToken(req: Request): string | null {
  const fromHeader = ExtractJwt.fromAuthHeaderAsBearerToken()(req);
  if (fromHeader) return fromHeader;
  const cookies = req.cookies as Record<string, unknown> | undefined;
  const cookieToken = cookies?.carpool_access_token;
  return typeof cookieToken === 'string' && cookieToken.length > 0 ? cookieToken : null;
}

@Injectable()
export class JwtAccessStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    configService: ConfigService,
    private readonly authRepository: AuthRepository,
    private readonly blacklist: TokenBlacklistService,
  ) {
    super({
      jwtFromRequest: extractAccessToken,
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
    });
  }

  async validate(payload: JwtTokenPayload): Promise<AuthenticatedUser> {
    if (payload.type !== 'access' || !payload.jti || !payload.sub) {
      throw new UnauthorizedException('Invalid access token');
    }
    if (this.blacklist.isRevoked(payload.jti)) {
      throw new UnauthorizedException('Access token has been revoked');
    }

    const ctx = await this.authRepository.findAuthContextById(payload.sub);
    if (!ctx) {
      throw new UnauthorizedException('Authenticated account no longer exists');
    }

    return {
      sub: ctx.id,
      email: ctx.email,
      fullName: ctx.full_name,
      role: ctx.role,
      zoneId: ctx.default_zone_id,
      dealerId: ctx.dealer_id,
      dealerKycStatus: ctx.dealer_kyc_status,
      jti: payload.jti,
      tokenType: 'access',
      exp: payload.exp,
    };
  }
}
