export interface DealerRow {
  id: string;
  owner_user_id: string | null;
  name: string;
  branch: string;
  address: string;
  zone_id: string;
  brands: string;
  rating: string | number;
  reviews_count: number;
  fleet_manager_name: string;
  fleet_manager_phone: string;
  gst_number: string;
  kyc_status: 'Pending Audit' | 'Verified' | 'Rejected';
  kyc_doc_path: string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface DealerView {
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
