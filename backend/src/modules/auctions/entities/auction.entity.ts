export interface WeeklyAuctionCycleRow {
  id: string;
  title: string;
  ends_at: Date | string;
  status: 'Live' | 'Closed';
  created_at: Date | string;
}

export interface WeeklyAuctionLotRow {
  id: string;
  cycle_id: string;
  zone_id: string;
  model: string;
  variant: string;
  showroom_price: number;
  starting_bid_cap: number;
  current_lowest_bid: number;
  leading_dealer_id: string | null;
  leading_dealer_name: string;
  perks: string;
  status: 'Live Bidding' | 'Closing Soon' | 'Awarded';
  created_at: Date | string;
}

export interface WeeklyAuctionBidRow {
  id: string;
  lot_id: string;
  dealer_id: string | null;
  dealer_name: string;
  bid_price: number;
  perks: string;
  created_at: Date | string;
}

export interface WeeklyAuctionLotView {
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

export interface WeeklyAuctionStateView {
  cycle: {
    id: string;
    title: string;
    endsAt: string;
    status: string;
  } | null;
  totalBuyers: number;
  lots: WeeklyAuctionLotView[];
}
