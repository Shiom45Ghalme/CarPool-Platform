'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { CarSilhouette } from '@/components/CarSilhouette';
import { poolsApi } from '@/lib/api';
import { formatInr } from '@/lib/formatters';
import type { CarPool } from '@/lib/types';
import { useCarPool } from '@/context/carpool-context';

export default function BuyerMyPoolsPage() {
  const router = useRouter();
  const { zones, setSelectedPoolId, showToast } = useCarPool();
  const [pools, setPools] = useState<CarPool[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    poolsApi
      .list()
      .then((p) => {
        setPools(p.filter((item) => item.isMember));
      })
      .catch((err) => showToast(err instanceof Error ? err.message : 'Load failed', true))
      .finally(() => setLoading(false));
  }, [showToast]);

  return (
    <AppShell>
      <h1 className="font-display text-2xl font-bold">My Joined Pools</h1>
      <p className="text-sm text-secondary mt-1 mb-5">
        Track active cohorts you joined, monitor group savings tiers, and review winning dealer bids.
      </p>

      {loading ? (
        <div className="card">Loading your joined pools...</div>
      ) : pools.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 28 }}>
          <p className="text-secondary">You have not joined any CarPool groups yet.</p>
          <button
            type="button"
            className="btn btn-primary mt-3"
            onClick={() => router.push('/buyer/discover')}
          >
            Explore Active Pools →
          </button>
        </div>
      ) : (
        <div className="grid-2">
          {pools.map((p) => {
            const z = zones.find((zn) => zn.id === p.zoneId);
            return (
              <div key={p.id} className="card card-hover flex-col justify-between">
                <div>
                  <div className="car-visual mb-3">
                    <CarSilhouette model={p.model} />
                    <span className="pill pill-emerald car-visual-badge">Joined Cohort</span>
                    <span className="pill pill-slate car-visual-timer tabular">
                      {p.currentJoined}/{p.targetBuyers} Buyers
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold">{p.model}</h3>
                  <div className="text-xs text-muted mt-1">
                    {z?.zoneName ?? p.zoneId} • {p.variant}
                  </div>
                  <div className="text-sm font-semibold text-emerald mt-2 tabular">
                    Unlocked Savings: {formatInr(p.unlockedDiscount)}
                  </div>
                </div>
                <div className="flex gap-2 flex-wrap mt-4">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setSelectedPoolId(p.id);
                      router.push(`/buyer/pool/${p.id}`);
                    }}
                  >
                    Open Dashboard
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => router.push(`/buyer/unlock/${p.id}`)}
                  >
                    View Winning Bid
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
