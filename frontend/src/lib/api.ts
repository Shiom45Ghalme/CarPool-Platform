import type {
  AdminBidRow,
  AdminBuyerUser,
  AdminOverview,
  AuthSession,
  CarCatalogItem,
  CarPool,
  DealBooking,
  DealerSummary,
  EmiPreview,
  EscrowTransaction,
  UserProfile,
  UserRole,
  WeeklyAuctionState,
  Zone,
} from './types';

const ACCESS_STORAGE_KEY = 'carpool_access_token';
const REFRESH_STORAGE_KEY = 'carpool_refresh_token';

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message?: string | string[];
  error?: string;
}

export function getStoredAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(ACCESS_STORAGE_KEY);
}

export function setStoredTokens(accessToken: string, refreshToken: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(ACCESS_STORAGE_KEY, accessToken);
  window.localStorage.setItem(REFRESH_STORAGE_KEY, refreshToken);
}

export function clearStoredTokens(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(ACCESS_STORAGE_KEY);
  window.localStorage.removeItem(REFRESH_STORAGE_KEY);
}

let refreshPromise: Promise<boolean> | null = null;

async function tryRefreshSession(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const refreshToken =
        typeof window !== 'undefined' ? window.localStorage.getItem(REFRESH_STORAGE_KEY) : null;
      const res = await fetch('/api/v1/auth/refresh', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(refreshToken ? { refreshToken } : {}),
      });
      if (!res.ok) {
        clearStoredTokens();
        return false;
      }
      const json = (await res.json()) as ApiEnvelope<AuthSession>;
      if (json.data.tokens) {
        setStoredTokens(json.data.tokens.accessToken, json.data.tokens.refreshToken);
      }
      return true;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { skipAuthRefresh?: boolean } = {},
): Promise<T> {
  const { skipAuthRefresh, headers: customHeaders, body, ...rest } = options;
  const headers = new Headers(customHeaders);

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  if (!isFormData && !headers.has('Content-Type') && body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  const token = getStoredAccessToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const url = `/api/v1${path.startsWith('/') ? path : `/${path}`}`;
  const res = await fetch(url, {
    ...rest,
    headers,
    body,
    credentials: 'include',
  });

  if (res.status === 401 && !skipAuthRefresh && !path.startsWith('/auth/')) {
    const refreshed = await tryRefreshSession();
    if (refreshed) {
      return apiFetch<T>(path, { ...options, skipAuthRefresh: true });
    }
  }

  const text = await res.text();
  const parsed = text ? (JSON.parse(text) as ApiEnvelope<T>) : null;

  if (!res.ok || !parsed?.success) {
    const msg = parsed?.message;
    const formatted = Array.isArray(msg) ? msg.join(', ') : msg;
    throw new Error(formatted || `Request failed (${res.status})`);
  }

  return parsed.data;
}

export const authApi = {
  login: async (email: string, password: string) => {
    const data = await apiFetch<AuthSession>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      skipAuthRefresh: true,
    });
    if (data.tokens) setStoredTokens(data.tokens.accessToken, data.tokens.refreshToken);
    return data;
  },
  signup: async (payload: {
    email: string;
    password: string;
    fullName: string;
    phone?: string;
    role: 'buyer' | 'dealer';
    defaultZoneId?: string;
    dealerName?: string;
    branch?: string;
    brands?: string;
  }) => {
    const data = await apiFetch<AuthSession>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuthRefresh: true,
    });
    if (data.tokens) setStoredTokens(data.tokens.accessToken, data.tokens.refreshToken);
    return data;
  },
  demoLogin: async (role: UserRole) => {
    const data = await apiFetch<AuthSession>('/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ role }),
      skipAuthRefresh: true,
    });
    if (data.tokens) setStoredTokens(data.tokens.accessToken, data.tokens.refreshToken);
    return data;
  },
  logout: async () => {
    const refreshToken =
      typeof window !== 'undefined' ? window.localStorage.getItem(REFRESH_STORAGE_KEY) : null;
    try {
      await apiFetch('/auth/logout', {
        method: 'POST',
        body: JSON.stringify(refreshToken ? { refreshToken } : {}),
        skipAuthRefresh: true,
      });
    } finally {
      clearStoredTokens();
    }
  },
  me: () => apiFetch<UserProfile>('/auth/me'),
  updateZone: (zoneId: string) =>
    apiFetch<UserProfile>('/auth/me/zone', {
      method: 'PATCH',
      body: JSON.stringify({ zoneId }),
    }),
  updateDreamCar: (payload: {
    model: string;
    variant: string;
    budget: string;
    zoneId?: string;
  }) =>
    apiFetch<UserProfile>('/auth/me/dream-car', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};

export const zonesApi = {
  list: () => apiFetch<Zone[]>('/zones'),
  match: (q: string) =>
    apiFetch<{ matched: Zone | null; all: Zone[] }>(`/zones/match?q=${encodeURIComponent(q)}`),
  upsert: (payload: {
    id?: string;
    city: string;
    primaryPincode: string;
    zoneName: string;
    rtoCode: string;
    coveredPincodes: string[];
    avgSavings: number;
    status: 'Active' | 'Paused';
  }) =>
    apiFetch<Zone>('/zones', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};

export const poolsApi = {
  catalog: () => apiFetch<CarCatalogItem[]>('/pools/catalog'),
  list: (filters?: { zoneId?: string; segment?: string; fuel?: string; budget?: string }) => {
    const qs = new URLSearchParams();
    if (filters?.zoneId) qs.set('zoneId', filters.zoneId);
    if (filters?.segment) qs.set('segment', filters.segment);
    if (filters?.fuel) qs.set('fuel', filters.fuel);
    if (filters?.budget) qs.set('budget', filters.budget);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<CarPool[]>(`/pools${suffix}`);
  },
  get: (idOrSlug: string) => apiFetch<CarPool>(`/pools/${encodeURIComponent(idOrSlug)}`),
  create: (payload: {
    model: string;
    variant?: string;
    segment?: string;
    fuel?: string;
    zoneId: string;
    showroomPrice: number;
    targetBuyers: number;
    forBuyerId?: string;
  }) =>
    apiFetch<CarPool>('/pools', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  watch: (poolId: string, areaLabel: string) =>
    apiFetch<CarPool>(`/pools/${encodeURIComponent(poolId)}/watch`, {
      method: 'POST',
      body: JSON.stringify({ areaLabel }),
    }),
  share: (poolId: string) =>
    apiFetch<{ poolId: string; message: string; whatsappUrl: string }>(
      `/pools/${encodeURIComponent(poolId)}/share`,
    ),
};

export const checkoutApi = {
  previewEmi: (payload: {
    showroomPrice: number;
    downPaymentPct: number;
    tenureMonths: number;
  }) =>
    apiFetch<EmiPreview>('/checkout/emi-preview', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  uploadLoanDoc: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiFetch<{ objectPath: string; signedUrl: string }>('/checkout/loan-doc', {
      method: 'POST',
      body: fd,
    });
  },
  lockToken: (payload: {
    poolId: string;
    areaLabel: string;
    paymentMethod: 'UPI' | 'NETBANKING' | 'CARD';
    upiId?: string;
    loanPreApproved: boolean;
    downPaymentPct?: number;
    tenureMonths?: number;
    loanDocPath?: string;
  }) =>
    apiFetch<{ receiptCode: string; poolId: string }>('/checkout/token-lock', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  bookDelivery: (
    poolId: string,
    payload: {
      fulfillmentMode: 'Showroom Pickup' | 'Doorstep Delivery';
      scheduledDate: string;
      scheduledSlot: string;
      deliveryAddress?: string;
      contactPhone?: string;
    },
  ) =>
    apiFetch<{ proformaQuoteCode: string; booking: DealBooking | null }>(
      `/checkout/pools/${encodeURIComponent(poolId)}/bookings`,
      { method: 'POST', body: JSON.stringify(payload) },
    ),
  getMyBooking: (poolId: string) =>
    apiFetch<DealBooking | null>(`/checkout/pools/${encodeURIComponent(poolId)}/booking`),
  getMyEscrow: () => apiFetch<EscrowTransaction[]>('/checkout/escrow/me'),
};

export const auctionsApi = {
  getWeekly: () => apiFetch<WeeklyAuctionState>('/auctions/weekly'),
  joinLot: (lotId: string) =>
    apiFetch<WeeklyAuctionState>(`/auctions/weekly/lots/${lotId}/join`, { method: 'POST' }),
  submitBid: (lotId: string, payload: { bidPrice: number; perks: string }) =>
    apiFetch<{ bidId: string; state: WeeklyAuctionState }>(
      `/auctions/weekly/lots/${lotId}/bids`,
      { method: 'POST', body: JSON.stringify(payload) },
    ),
  createLot: (payload: {
    cycleId: string;
    zoneId: string;
    model: string;
    variant: string;
    showroomPrice: number;
    startingBidCap: number;
    perks: string;
  }) =>
    apiFetch('/auctions/weekly/lots', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  awardLot: (lotId: string) =>
    apiFetch<WeeklyAuctionState>(`/auctions/weekly/lots/${lotId}/award`, { method: 'POST' }),
};

export const dealerApi = {
  overview: () =>
    apiFetch<{
      dealer: DealerSummary | null;
      metrics: {
        activePoolsCount: number;
        mySubmittedBidsCount: number;
        leadingOrAwardedBidsCount: number;
        verifiedTokenBuyersCount: number;
      };
    }>('/dealer/overview'),
  profile: () => apiFetch<DealerSummary | null>('/dealer/profile'),
  updateProfile: (payload: {
    name: string;
    branch: string;
    address: string;
    zoneId: string;
    brands: string;
    fleetManagerName: string;
    fleetManagerPhone: string;
    gstNumber: string;
  }) =>
    apiFetch<DealerSummary>('/dealer/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  uploadKycDoc: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiFetch<{ objectPath: string; signedUrl: string }>('/dealer/profile/kyc-doc', {
      method: 'POST',
      body: fd,
    });
  },
  rfqs: () => apiFetch<CarPool[]>('/dealer/rfqs'),
  submitBid: (
    poolId: string,
    payload: {
      fleetDiscount: number;
      waiverDiscount: number;
      deliveryDays: number;
      perks: string[];
    },
  ) =>
    apiFetch<{ bidId: string; pool: CarPool }>(`/dealer/rfqs/${poolId}/bids`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  allocations: () => apiFetch<CarPool[]>('/dealer/allocations'),
  uploadPdiReport: (memberId: string, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiFetch<{ objectPath: string; signedUrl: string }>(
      `/dealer/allocations/${memberId}/pdi-report`,
      { method: 'POST', body: fd },
    );
  },
  updateMemberPdi: (
    memberId: string,
    payload: {
      status: 'Pending' | 'PDI Scheduled' | '40-Pt PDI Passed';
      checklist?: Record<string, boolean>;
      reportPath?: string;
    },
  ) =>
    apiFetch(`/dealer/allocations/${memberId}/pdi`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};

export const adminApi = {
  overview: () => apiFetch<AdminOverview>('/admin/overview'),
  pools: () => apiFetch<CarPool[]>('/admin/pools'),
  updatePoolStatus: (poolId: string, status: 'Active' | 'Closed' | 'Awarded') =>
    apiFetch(`/admin/pools/${poolId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  bids: () => apiFetch<AdminBidRow[]>('/admin/bids'),
  awardBid: (bidId: string) =>
    apiFetch(`/admin/bids/${bidId}/award`, { method: 'POST' }),
  escrow: () => apiFetch<EscrowTransaction[]>('/admin/escrow'),
  refundEscrow: (escrowId: string) =>
    apiFetch(`/admin/escrow/${escrowId}/refund`, { method: 'POST' }),
  users: (q = '') =>
    apiFetch<AdminBuyerUser[]>(
      `/admin/users${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`,
    ),
  dealers: () => apiFetch<DealerSummary[]>('/admin/dealers'),
  updateDealerKyc: (dealerId: string, status: 'Verified' | 'Pending Audit' | 'Rejected') =>
    apiFetch(`/admin/dealers/${dealerId}/kyc`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  getDealerKycDoc: (dealerId: string) =>
    apiFetch<{ dealerId: string; objectPath: string; signedUrl: string }>(
      `/admin/dealers/${dealerId}/kyc-doc`,
    ),
};
