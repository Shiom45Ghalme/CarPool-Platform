import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Request } from 'express';
import { Strategy } from 'passport-jwt';
import { AuthenticatedUser } from '../../../common/types/auth-user.type';
import { AuthRepository } from '../repositories/auth.repository';
import { TokenBlacklistService } from '../services/token-blacklist.service';
import { JwtTokenPayload } from './jwt-access.strategy';

function extractRefreshToken(req: Request): string | null {
  const body = req.body as Record<string, unknown> | undefined;
  if (body && typeof body.refreshToken === 'string' && body.refreshToken.length > 0) {
    return body.refreshToken;
  }
  const cookies = req.cookies as Record<string, unknown> | undefined;
  const cookieToken = cookies?.carpool_refresh_token;
  return typeof cookieToken === 'string' && cookieToken.length > 0 ? cookieToken : null;
}

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(
    configService: ConfigService,
    private readonly authRepository: AuthRepository,
    private readonly blacklist: TokenBlacklistService,
  ) {
    super({
      jwtFromRequest: extractRefreshToken,
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
    });
  }

  async validate(payload: JwtTokenPayload): Promise<AuthenticatedUser> {
    if (payload.type !== 'refresh' || !payload.jti || !payload.sub) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    if (this.blacklist.isRevoked(payload.jti)) {
      throw new UnauthorizedException('Refresh token has been revoked');
    }

    const ctx = await this.authRepository.findAuthContextById(payload.sub);
    if (!ctx) {
      throw new UnauthorizedException('Account no longer exists');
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
      tokenType: 'refresh',
      exp: payload.exp,
    };
  }
}
