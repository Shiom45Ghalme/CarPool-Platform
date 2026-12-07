export type UserRole = 'buyer' | 'dealer' | 'admin';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  defaultZoneId: string | null;
  dreamCarModel: string | null;
  dreamCarVariant: string | null;
  dreamCarBudget: string | null;
  dreamCarUpdatedAt: string | null;
  dealerId?: string | null;
  dealerKycStatus?: string | null;
}

export interface AuthSession {
  requiresEmailConfirmation: boolean;
  user: UserProfile | null;
  tokens: {
    tokenType: 'Bearer';
    accessToken: string;
    refreshToken: string;
    accessExpiresIn: string;
    refreshExpiresIn: string;
  } | null;
}

export interface Zone {
  id: string;
  city: string;
  primaryPincode: string;
  zoneName: string;
  rtoCode: string;
  coveredPincodes: string[];
  dealersCount: number;
  avgSavings: number;
  status: 'Active' | 'Paused';
}

export interface CarCatalogItem {
  id: string;
  brand: string;
  model: string;
  variant: string;
  segment: string;
  fuel: string;
  budgetBracket: string;
  showroomPrice: number;
  colorHex: string;
  isPopularDream: boolean;
}

export interface PoolTier {
  id: string;
  tierOrder: number;
  label: string;
  minBuyers: number;
  discountAmount: number;
}

export interface PoolMember {
  id: string;
  buyerId: string;
  buyerDisplayName: string;
  areaLabel: string;
  tokenPaid: boolean;
  loanPreApproved: boolean;
  loanAmount: number | null;
  loanRate: number | null;
  loanEmi: number | null;
  pdiStatus: string;
  joinedAt: string;
}

export interface DealerBid {
  id: string;
  poolId: string;
  dealerId: string;
  fleetDiscount: number;
  waiverDiscount: number;
  totalSavings: number;
  deliveryDays: number;
  perks: string[];
  status: string;
  createdAt: string;
  dealer: {
    id: string;
    name: string;
    branch: string;
    zoneId: string;
    brands: string;
    rating: number;
    reviewsCount: number;
    fleetManagerName: string;
    fleetManagerPhone: string;
    kycStatus: string;
  } | null;
}

export interface CarPool {
  id: string;
  slug: string | null;
  type: 'model' | 'segment';
  catalogId: string | null;
  brand: string;
  model: string;
  variant: string;
  segment: string;
  fuel: string;
  budgetBracket: string;
  zoneId: string;
  showroomPrice: number;
  targetBuyers: number;
  tokenAmount: number;
  colorHex: string;
  status: string;
  closesAt: string;
  currentJoined: number;
  unlockedDiscount: number;
  maxTierDiscount: number;
  currentUnlockedPrice: number;
  targetPrice: number;
  isMember: boolean;
  hasLockedToken: boolean;
  winningBid: DealerBid | null;
  tiers: PoolTier[];
  members: PoolMember[];
  bids: DealerBid[];
}

export interface EmiPreview {
  showroomPrice: number;
  downPaymentPct: number;
  downPaymentAmount: number;
  loanPrincipal: number;
  annualRatePercent: number;
  tenureMonths: number;
  estimatedMonthlyEmi: number;
}

export interface EscrowTransaction {
  id: string;
  receiptCode: string;
  buyerId: string;
  buyerName: string;
  poolId: string;
  poolTitle: string;
  amount: number;
  paymentMethod: string;
  upiId: string | null;
  loanPreApprovedLabel: string;
  status: string;
  createdAt: string;
  refundedAt: string | null;
}

export interface DealBooking {
  id: string;
  poolId: string;
  buyerId: string;
  dealerId: string | null;
  fulfillmentMode: string;
  scheduledDate: string;
  scheduledSlot: string;
  deliveryAddress: string;
  contactPhone: string;
  proformaQuoteCode: string;
  status: string;
  createdAt: string;
}

export interface WeeklyAuctionLot {
  id: string;
  cycleId: string;
  zoneId: string;
  model: string;
  variant: string;
  showroomPrice: number;
  startingBidCap: number;
  currentLowestBid: number;
  savings: number;
  leadingDealerId: string | null;
  leadingDealerName: string;
  perks: string;
  status: string;
  committedBuyers: number;
  joined: boolean;
  bids: Array<{
    id: string;
    dealerId: string | null;
    dealerName: string;
    bidPrice: number;
    perks: string;
    createdAt: string;
  }>;
}

export interface WeeklyAuctionState {
  cycle: {
    id: string;
    title: string;
    endsAt: string;
    status: string;
  } | null;
  totalBuyers: number;
  lots: WeeklyAuctionLot[];
}

export interface DealerSummary {
  id: string;
  ownerUserId: string | null;
  name: string;
  branch: string;
  address: string;
  zoneId: string;
  brands: string;
  rating: number;
  reviewsCount: number;
  fleetManagerName: string;
  fleetManagerPhone: string;
  gstNumber: string;
  kycStatus: string;
  kycDocPath: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminOverview {
  activePoolsCount: number;
  normalUsersCount: number;
  nodalEscrowHeld: number;
  verifiedDealersCount: number;
  totalDealersCount: number;
}

export interface AdminBuyerUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  defaultZoneId: string | null;
  dreamCarModel: string | null;
  dreamCarVariant: string | null;
  dreamCarBudget: string | null;
  dreamCarUpdatedAt: string | null;
  matchedPoolId: string | null;
  joinedPoolId: string | null;
  joinedPoolModel: string | null;
  tokenLocked: boolean;
}

export interface AdminBidRow extends DealerBid {
  poolModel: string;
  poolVariant: string;
  poolZoneId: string;
}
