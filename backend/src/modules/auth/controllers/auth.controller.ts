import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Public } from '../../../common/decorators/public.decorator';
import { AuthenticatedUser } from '../../../common/types/auth-user.type';
import {
  DemoLoginDto,
  LoginDto,
  RefreshTokenDto,
  SignupDto,
  UpdateDefaultZoneDto,
  UpdateDreamCarDto,
} from '../dto/auth.dto';
import { JwtRefreshGuard } from '../guards/jwt-auth.guard';
import { AuthService, AuthSessionResult } from '../services/auth.service';

@ApiTags('Auth & Profile')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate via Supabase Auth and mint NestJS Access + Refresh JWTs' })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthSessionResult> {
    const result = await this.authService.login(dto);
    this.setAuthCookies(res, result);
    return result;
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('signup')
  @ApiOperation({ summary: 'Register a new Buyer or Dealership account' })
  async signup(
    @Body() dto: SignupDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthSessionResult> {
    const result = await this.authService.signup(dto);
    this.setAuthCookies(res, result);
    return result;
  }

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Post('demo-login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '1-click demo login for Buyer, Dealer, or Admin when enabled' })
  async demoLogin(
    @Body() dto: DemoLoginDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthSessionResult> {
    const result = await this.authService.demoLogin(dto);
    this.setAuthCookies(res, result);
    return result;
  }

  @Public()
  @UseGuards(JwtRefreshGuard)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate Access + Refresh JWT pair using Refresh token' })
  async refresh(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthSessionResult> {
    const result = await this.authService.refresh(user);
    this.setAuthCookies(res, result);
    return result;
  }

  @ApiBearerAuth()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke active Access/Refresh JTIs and clear auth cookies' })
  logout(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: RefreshTokenDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const cookies = req.cookies as Record<string, unknown> | undefined;
    const refreshCookie =
      typeof cookies?.carpool_refresh_token === 'string'
        ? cookies.carpool_refresh_token
        : undefined;
    const out = this.authService.logout(user, body.refreshToken ?? refreshCookie);
    res.clearCookie('carpool_access_token', { path: '/' });
    res.clearCookie('carpool_refresh_token', { path: '/' });
    return out;
  }

  @ApiBearerAuth()
  @Get('me')
  @ApiOperation({ summary: 'Get authenticated user profile and dealer/role context' })
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.getMe(user.sub);
  }

  @ApiBearerAuth()
  @Patch('me/zone')
  @ApiOperation({ summary: 'Update user default RTO zone' })
  updateZone(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateDefaultZoneDto) {
    return this.authService.updateDefaultZone(user.sub, dto);
  }

  @ApiBearerAuth()
  @Patch('me/dream-car')
  @ApiOperation({ summary: 'Save or update buyer Dream Car preference' })
  updateDreamCar(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateDreamCarDto) {
    return this.authService.updateDreamCar(user.sub, dto);
  }

  private setAuthCookies(res: Response, session: AuthSessionResult): void {
    if (!session.tokens) return;
    const secure = this.configService.get<string>('AUTH_COOKIE_SECURE') === 'true';
    res.cookie('carpool_access_token', session.tokens.accessToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure,
      path: '/',
      maxAge: 15 * 60 * 1000,
    });
    res.cookie('carpool_refresh_token', session.tokens.refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure,
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }
}
