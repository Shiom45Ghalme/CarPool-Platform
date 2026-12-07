export interface CarCatalogRow {
  id: string;
  brand: string;
  model: string;
  variant: string;
  segment: string;
  fuel: string;
  budget_bracket: string;
  showroom_price: number;
  color_hex: string;
  is_popular_dream: boolean;
}

export interface CarCatalogView {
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

export interface PoolRow {
  id: string;
  slug: string | null;
  type: 'model' | 'segment';
  catalog_id: string | null;
  brand: string;
  model: string;
  variant: string;
  segment: string;
  fuel: string;
  budget_bracket: string;
  zone_id: string;
  showroom_price: number;
  target_buyers: number;
  token_amount: number;
  color_hex: string;
  status: 'Active' | 'Awarded' | 'Closed';
  closes_at: Date | string;
}

export interface PoolTierRow {
  id: string;
  pool_id: string;
  tier_order: number;
  label: string;
  min_buyers: number;
  discount_amount: number;
}

export interface PoolMemberRow {
  id: string;
  pool_id: string;
  buyer_id: string;
  buyer_display_name: string;
  area_label: string;
  token_paid: boolean;
  loan_pre_approved: boolean;
  loan_amount: number | null;
  loan_rate: string | number | null;
  loan_emi: number | null;
  loan_doc_path: string | null;
  pdi_status: string;
  pdi_checklist: Record<string, unknown>;
  pdi_report_path: string | null;
  joined_at: Date | string;
}

export interface DealerBidWithDealerRow {
  id: string;
  pool_id: string;
  dealer_id: string;
  fleet_discount: number;
  waiver_discount: number;
  delivery_days: number;
  perks: string[];
  status: string;
  created_at: Date | string;
  dealer_owner_user_id: string | null;
  dealer_name: string | null;
  dealer_branch: string | null;
  dealer_address: string | null;
  dealer_zone_id: string | null;
  dealer_brands: string | null;
  dealer_rating: string | number | null;
  dealer_reviews_count: number | null;
  dealer_fleet_manager_name: string | null;
  dealer_fleet_manager_phone: string | null;
  dealer_gst_number: string | null;
  dealer_kyc_status: string | null;
}

export interface PoolTierView {
  id: string;
  tierOrder: number;
  label: string;
  minBuyers: number;
  discountAmount: number;
}

export interface PoolMemberView {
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

export interface PoolDealerSummaryView {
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
}

export interface DealerBidView {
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
  dealer: PoolDealerSummaryView | null;
}

export interface CarPoolView {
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
  winningBid: DealerBidView | null;
  tiers: PoolTierView[];
  members: PoolMemberView[];
  bids: DealerBidView[];
}
