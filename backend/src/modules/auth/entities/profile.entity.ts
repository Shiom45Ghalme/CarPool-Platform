import { UserRole } from '../../../common/types/auth-user.type';

export interface ProfileRow {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: UserRole;
  default_zone_id: string | null;
  dream_car_model: string | null;
  dream_car_variant: string | null;
  dream_car_budget: string | null;
  dream_car_updated_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface AuthContextRow {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  default_zone_id: string | null;
  dealer_id: string | null;
  dealer_kyc_status: string | null;
}

export interface UserProfileView {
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
