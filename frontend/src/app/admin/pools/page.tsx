'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { StartPoolModal } from '@/components/StartPoolModal';
import { adminApi } from '@/lib/api';
import { formatInr } from '@/lib/formatters';
import type { CarPool } from '@/lib/types';
import { useCarPool } from '@/context/carpool-context';

export default function AdminPoolsPage() {
  const router = useRouter();
  const { zones, setSelectedPoolId, showToast } = useCarPool();
  const [pools, setPools] = useState<CarPool[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const loadPools = useCallback(async () => {
    setLoading(true);
    try {
      const list = await adminApi.pools();
      setPools(list);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load pools', true);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadPools();
  }, [loadPools]);

  const toggleStatus = async (p: CarPool) => {
    const next = p.status === 'Active' ? 'Closed' : 'Active';
    setBusyId(p.id);
    try {
      await adminApi.updatePoolStatus(p.id, next);
      await loadPools();
      showToast(`Pool status updated to ${next}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Status update failed', true);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AppShell>
      <div className="flex items-center justify-between gap-4 flex-wrap mb-5">
        <div>
          <h1 className="font-display text-2xl font-bold">Geo-Pools & Segment Fallbacks</h1>
          <p className="text-sm text-secondary mt-1">
            Configure model pools, low-density segment fallbacks, and inspect any pool in Buyer
            View.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
          + Create Pool
        </button>
      </div>

      <section className="card">
        {loading ? (
          <div>Loading pools...</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Pool Name</th>
                  <th>Type</th>
                  <th>Zone</th>
                  <th>Progress</th>
                  <th>Max Discount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pools.map((p) => {
                  const zoneName = zones.find((z) => z.id === p.zoneId)?.zoneName ?? p.zoneId;
                  return (
                    <tr key={p.id}>
                      <td>
                        <div className="font-bold">{p.model}</div>
                        <div className="text-xs text-muted">{p.variant}</div>
                      </td>
                      <td>
                        <span
                          className={`pill ${p.type === 'segment' ? 'pill-emerald' : 'pill-navy'}`}
                        >
                          {p.type === 'segment' ? 'Segment Fallback' : 'Model Pool'}
                        </span>
                      </td>
                      <td>{zoneName}</td>
                      <td className="font-semibold tabular">
                        {p.currentJoined}/{p.targetBuyers}
                      </td>
                      <td className="font-bold text-emerald tabular">
                        {formatInr(p.maxTierDiscount)}
                      </td>
                      <td>
                        <span className={`pill ${p.status === 'Active' ? 'pill-emerald' : 'pill-slate'}`}>
                          {p.status}
                        </span>
                      </td>
                      <td>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              setSelectedPoolId(p.id);
                              router.push(`/buyer/pool/${p.id}`);
                            }}
                          >
                            Inspect
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            disabled={busyId === p.id}
                            onClick={() => void toggleStatus(p)}
                          >
                            {p.status === 'Active' ? 'Close' : 'Reopen'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <StartPoolModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        navigateOnCreate={false}
        onCreated={() => void loadPools()}
      />
    </AppShell>
  );
}
