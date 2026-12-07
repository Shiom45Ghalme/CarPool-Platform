'use client';

import React, { useState } from 'react';
import { authApi } from '@/lib/api';
import { formatInr } from '@/lib/formatters';
import { useCarPool } from '@/context/carpool-context';
import { Modal } from './Modal';

export function ZoneSwitchModal() {
  const {
    zones,
    selectedZoneId,
    setSelectedZoneId,
    user,
    setUser,
    zoneModalOpen,
    setZoneModalOpen,
    showToast,
  } = useCarPool();
  const [savingId, setSavingId] = useState<string | null>(null);

  const chooseZone = async (zoneId: string) => {
    setSelectedZoneId(zoneId);
    const chosen = zones.find((z) => z.id === zoneId);
    if (user) {
      setSavingId(zoneId);
      try {
        const updated = await authApi.updateZone(zoneId);
        setUser(updated);
      } catch {
        // Keep local selection even if update fails silently
      } finally {
        setSavingId(null);
      }
    }
    setZoneModalOpen(false);
    if (chosen) {
      showToast(`Zone switched to ${chosen.zoneName} (${chosen.rtoCode})`);
    }
  };

  return (
    <Modal
      open={zoneModalOpen}
      title="Switch Active City / RTO Cluster"
      onClose={() => setZoneModalOpen(false)}
    >
      <p className="text-sm text-secondary mb-4">
        Nearby pincodes share one RTO delivery zone so local buyers pool demand together.
      </p>
      <div className="flex-col gap-3">
        {zones.map((z) => {
          const active = z.id === selectedZoneId;
          return (
            <div
              key={z.id}
              className={`card ${active ? 'card-highlight-emerald' : ''}`}
              style={{ padding: 14 }}
            >
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <div className="font-bold">
                    {z.city} — {z.zoneName} ({z.rtoCode})
                  </div>
                  <div className="text-xs text-muted mt-1">
                    PIN {z.primaryPincode} • {z.dealersCount} Dealers • Avg Savings{' '}
                    {formatInr(z.avgSavings)}
                  </div>
                </div>
                <button
                  type="button"
                  className={`btn btn-sm ${active ? 'btn-emerald' : 'btn-outline'}`}
                  disabled={savingId === z.id}
                  onClick={() => void chooseZone(z.id)}
                >
                  {active ? 'Active' : savingId === z.id ? 'Saving...' : 'Select'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
