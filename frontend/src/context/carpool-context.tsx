'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { authApi, getStoredAccessToken, zonesApi } from '@/lib/api';
import type { UserProfile, UserRole, Zone } from '@/lib/types';

interface ToastState {
  text: string;
  isError: boolean;
}

interface CarPoolContextValue {
  user: UserProfile | null;
  authReady: boolean;
  zones: Zone[];
  selectedZoneId: string;
  currentZone: Zone | null;
  selectedPoolId: string | null;
  toast: ToastState | null;
  zoneModalOpen: boolean;
  setZoneModalOpen: (open: boolean) => void;
  setSelectedZoneId: (zoneId: string) => void;
  setSelectedPoolId: (poolId: string | null) => void;
  setUser: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  refreshUser: () => Promise<UserProfile | null>;
  refreshZones: () => Promise<void>;
  showToast: (text: string, isError?: boolean) => void;
}

const CarPoolContext = createContext<CarPoolContextValue | null>(null);

export function getHomeRouteForRole(role: UserRole): string {
  switch (role) {
    case 'buyer':
      return '/buyer/location';
    case 'dealer':
      return '/dealer/overview';
    case 'admin':
      return '/admin/overview';
  }
}

export function CarPoolProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [zones, setZones] = useState<Zone[]>([]);
  const [selectedZoneId, setSelectedZoneId] = useState('pune-west');
  const [selectedPoolId, setSelectedPoolId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [zoneModalOpen, setZoneModalOpen] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((text: string, isError = false) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast({ text, isError });
    timerRef.current = setTimeout(() => setToast(null), 3500);
  }, []);

  const refreshZones = useCallback(async () => {
    try {
      const list = await zonesApi.list();
      setZones(list);
    } catch {
      // Backend might be warming up on first load
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const me = await authApi.me();
      setUser(me);
      if (me.defaultZoneId) {
        setSelectedZoneId(me.defaultZoneId);
      }
      return me;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      await refreshZones();
      const hasToken = getStoredAccessToken();
      if (hasToken || typeof document !== 'undefined') {
        try {
          const me = await authApi.me();
          if (active) {
            setUser(me);
            if (me.defaultZoneId) setSelectedZoneId(me.defaultZoneId);
          }
        } catch {
          if (active) setUser(null);
        }
      }
      if (active) setAuthReady(true);
    })();
    return () => {
      active = false;
    };
  }, [refreshZones]);

  const currentZone = useMemo(() => {
    if (zones.length === 0) return null;
    return zones.find((z) => z.id === selectedZoneId) ?? zones[0];
  }, [zones, selectedZoneId]);

  const value = useMemo<CarPoolContextValue>(
    () => ({
      user,
      authReady,
      zones,
      selectedZoneId,
      currentZone,
      selectedPoolId,
      toast,
      zoneModalOpen,
      setZoneModalOpen,
      setSelectedZoneId,
      setSelectedPoolId,
      setUser,
      refreshUser,
      refreshZones,
      showToast,
    }),
    [
      user,
      authReady,
      zones,
      selectedZoneId,
      currentZone,
      selectedPoolId,
      toast,
      zoneModalOpen,
      refreshUser,
      refreshZones,
      showToast,
    ],
  );

  return (
    <CarPoolContext.Provider value={value}>
      {children}
      {toast ? (
        <div className={`toast ${toast.isError ? 'toast-error' : ''}`} role="status">
          <span>{toast.text}</span>
        </div>
      ) : null}
    </CarPoolContext.Provider>
  );
}

export function useCarPool(): CarPoolContextValue {
  const ctx = useContext(CarPoolContext);
  if (!ctx) {
    throw new Error('useCarPool must be used inside CarPoolProvider');
  }
  return ctx;
}
