import { ForbiddenException } from '@nestjs/common';
import { AuthenticatedUser, UserRole } from '../../../common/types/auth-user.type';
import { SupabaseService } from '../../../infrastructure/supabase/supabase.service';
import { PoolsRepository } from '../../pools/repositories/pools.repository';
import { CheckoutRepository } from '../repositories/checkout.repository';
import { CheckoutService } from './checkout.service';

describe('CheckoutService', () => {
  const checkoutRepoMock = {
    lockToken: jest.fn(),
  } as unknown as CheckoutRepository;

  const poolsRepoMock = {
    findPoolByIdOrSlug: jest.fn(),
  } as unknown as PoolsRepository;

  const supabaseMock = {} as unknown as SupabaseService;

  const service = new CheckoutService(checkoutRepoMock, poolsRepoMock, supabaseMock);

  it('computes accurate reducing-balance EMI and loan principal', () => {
    const preview = service.previewEmi({
      showroomPrice: 1340000,
      downPaymentPct: 20,
      tenureMonths: 60,
      annualRate: 8.65,
    });
    expect(preview.downPaymentAmount).toBe(268000);
    expect(preview.loanPrincipal).toBe(1072000);
    expect(preview.estimatedMonthlyEmi).toBe(22071);
  });

  it('rejects loanDocPath belonging to another buyer', async () => {
    (poolsRepoMock.findPoolByIdOrSlug as jest.Mock).mockResolvedValue({
      pool: {
        id: '11111111-1111-1111-1111-111111111111',
        status: 'Active',
        showroom_price: 1340000,
      },
      tiers: [],
      members: [],
      bids: [],
    });

    const buyer: AuthenticatedUser = {
      sub: 'user-a',
      email: 'a@example.com',
      fullName: 'User A',
      role: UserRole.BUYER,
      zoneId: 'pune-west',
      dealerId: null,
      dealerKycStatus: null,
      jti: 'jti-1',
      tokenType: 'access',
    };

    await expect(
      service.lockToken(
        {
          poolId: '11111111-1111-1111-1111-111111111111',
          areaLabel: 'Pune',
          paymentMethod: 'CARD',
          loanPreApproved: false,
          loanDocPath: 'user-other/pan.pdf',
        },
        buyer,
      ),
    ).rejects.toThrow(ForbiddenException);
  });
});
