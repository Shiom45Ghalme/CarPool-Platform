import { AuthenticatedUser, UserRole } from '../../../common/types/auth-user.type';
import { ZonesRepository } from '../../zones/repositories/zones.repository';
import { HydratedPoolAggregate, PoolsRepository } from '../repositories/pools.repository';
import { PoolsService } from './pools.service';

describe('PoolsService', () => {
  const sampleAggregate: HydratedPoolAggregate = {
    pool: {
      id: '11111111-1111-1111-1111-111111111111',
      slug: 'pool-nexon',
      type: 'model',
      catalog_id: 'cat-nexon',
      brand: 'Tata',
      model: 'Tata Nexon Creative+ S',
      variant: '1.2L Turbo DCA Petrol',
      segment: 'Compact SUV',
      fuel: 'Petrol',
      budget_bracket: '12-18',
      zone_id: 'pune-west',
      showroom_price: 1340000,
      target_buyers: 8,
      token_amount: 5000,
      color_hex: '#1E3A8A',
      status: 'Active',
      closes_at: new Date('2026-12-20T00:00:00Z'),
    },
    tiers: [
      {
        id: 't1',
        pool_id: '11111111-1111-1111-1111-111111111111',
        tier_order: 1,
        label: 'Tier 1',
        min_buyers: 2,
        discount_amount: 20000,
      },
      {
        id: 't2',
        pool_id: '11111111-1111-1111-1111-111111111111',
        tier_order: 2,
        label: 'Tier 2',
        min_buyers: 5,
        discount_amount: 50000,
      },
    ],
    members: [
      {
        id: 'm1',
        pool_id: '11111111-1111-1111-1111-111111111111',
        buyer_id: 'buyer-1',
        buyer_display_name: 'Rohan',
        area_label: 'Pune',
        token_paid: true,
        loan_pre_approved: true,
        loan_amount: 1000000,
        loan_rate: 8.65,
        loan_emi: 21000,
        loan_doc_path: null,
        pdi_status: 'Pending',
        pdi_checklist: {},
        pdi_report_path: null,
        joined_at: new Date('2026-12-01T00:00:00Z'),
      },
      {
        id: 'm2',
        pool_id: '11111111-1111-1111-1111-111111111111',
        buyer_id: 'buyer-2',
        buyer_display_name: 'Sneha',
        area_label: 'Pune',
        token_paid: false,
        loan_pre_approved: false,
        loan_amount: null,
        loan_rate: null,
        loan_emi: null,
        loan_doc_path: null,
        pdi_status: 'Pending',
        pdi_checklist: {},
        pdi_report_path: null,
        joined_at: new Date('2026-12-02T00:00:00Z'),
      },
    ],
    bids: [
      {
        id: 'b1',
        pool_id: '11111111-1111-1111-1111-111111111111',
        dealer_id: 'dealer-verified',
        fleet_discount: 45000,
        waiver_discount: 10000,
        delivery_days: 10,
        perks: ['Zero Handling Fee'],
        status: 'Leading Bid',
        created_at: new Date('2026-12-03T00:00:00Z'),
        dealer_owner_user_id: 'dealer-owner-1',
        dealer_name: 'Garve Tata Motors',
        dealer_branch: 'Baner',
        dealer_address: 'Pune',
        dealer_zone_id: 'pune-west',
        dealer_brands: 'Tata Motors',
        dealer_rating: 4.8,
        dealer_reviews_count: 820,
        dealer_fleet_manager_name: 'Vikram',
        dealer_fleet_manager_phone: '+91 98220',
        dealer_gst_number: '27AAA',
        dealer_kyc_status: 'Verified',
      },
      {
        id: 'b2',
        pool_id: '11111111-1111-1111-1111-111111111111',
        dealer_id: 'dealer-unverified',
        fleet_discount: 35000,
        waiver_discount: 5000,
        delivery_days: 14,
        perks: [],
        status: 'Outbid',
        created_at: new Date('2026-12-02T00:00:00Z'),
        dealer_owner_user_id: 'dealer-owner-2',
        dealer_name: 'Hidden Unverified Dealer',
        dealer_branch: 'Worli',
        dealer_address: 'Mumbai',
        dealer_zone_id: 'mumbai-central',
        dealer_brands: 'Multi',
        dealer_rating: 4.5,
        dealer_reviews_count: 100,
        dealer_fleet_manager_name: 'Rajesh',
        dealer_fleet_manager_phone: '+91 98200',
        dealer_gst_number: '27BBB',
        dealer_kyc_status: 'Pending Audit',
      },
    ],
  };

  const poolsRepoMock = {
    findPools: jest.fn().mockResolvedValue([sampleAggregate]),
  } as unknown as PoolsRepository;

  const zonesRepoMock = {} as unknown as ZonesRepository;
  const service = new PoolsService(poolsRepoMock, zonesRepoMock);

  it('hides cohort member PII for anonymous requests while computing unlocked discounts', async () => {
    const [pool] = await service.listPools({});
    expect(pool.currentJoined).toBe(2);
    expect(pool.unlockedDiscount).toBe(20000);
    expect(pool.currentUnlockedPrice).toBe(1320000);
    expect(pool.members).toEqual([]);
    expect(pool.bids[0].dealer?.name).toBe('Garve Tata Motors');
    expect(pool.bids[1].dealer).toBeNull();
  });

  it('reveals cohort members & personal token lock flags for authenticated buyer and reveals unverified dealers to admin', async () => {
    const buyer: AuthenticatedUser = {
      sub: 'buyer-1',
      email: 'rohan@example.com',
      fullName: 'Rohan',
      role: UserRole.BUYER,
      zoneId: 'pune-west',
      dealerId: null,
      dealerKycStatus: null,
      jti: 'j1',
      tokenType: 'access',
    };
    const [buyerPool] = await service.listPools({}, buyer);
    expect(buyerPool.members).toHaveLength(2);
    expect(buyerPool.isMember).toBe(true);
    expect(buyerPool.hasLockedToken).toBe(true);
    expect(buyerPool.bids[1].dealer).toBeNull();

    const admin: AuthenticatedUser = { ...buyer, sub: 'admin-1', role: UserRole.ADMIN };
    const [adminPool] = await service.listPools({}, admin);
    expect(adminPool.bids[1].dealer?.name).toBe('Hidden Unverified Dealer');
  });
});
