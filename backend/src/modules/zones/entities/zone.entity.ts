export interface ZoneRow {
  id: string;
  city: string;
  primary_pincode: string;
  zone_name: string;
  rto_code: string;
  covered_pincodes: string[];
  dealers_count: number;
  avg_savings: number;
  status: 'Active' | 'Paused';
}

export interface ZoneView {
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
