import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REQUIRE_VERIFIED_DEALER_KEY } from '../decorators/verified-dealer.decorator';
import { RequestWithContext, UserRole } from '../types/auth-user.type';

@Injectable()
export class VerifiedDealerGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requireVerified = this.reflector.getAllAndOverride<boolean>(REQUIRE_VERIFIED_DEALER_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requireVerified) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithContext>();
    const user = request.user;
    if (!user) {
      throw new ForbiddenException('Authentication required');
    }
    if (user.role === UserRole.ADMIN) {
      return true;
    }
    if (user.role !== UserRole.DEALER || !user.dealerId) {
      throw new ForbiddenException('Only registered dealerships may perform this action');
    }
    if (user.dealerKycStatus !== 'Verified') {
      throw new ForbiddenException(
        `Dealership KYC status is "${user.dealerKycStatus ?? 'Pending Audit'}"; Admin KYC verification is required before bidding`,
      );
    }
    return true;
  }
}
