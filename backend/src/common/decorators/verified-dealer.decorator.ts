import { SetMetadata } from '@nestjs/common';

export const REQUIRE_VERIFIED_DEALER_KEY = 'requireVerifiedDealer';
export const RequireVerifiedDealer = () => SetMetadata(REQUIRE_VERIFIED_DEALER_KEY, true);
