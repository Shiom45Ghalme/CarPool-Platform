'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { adminApi } from '@/lib/api';
import { formatInr } from '@/lib/formatters';
import type { AdminBidRow } from '@/lib/types';
import { useCarPool } from '@/context/carpool-context';

export default function AdminBidsPage() {
  const { showToast } = useCarPool();
  const [bids, setBids] = useState<AdminBidRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [awardingId, setAwardingId] = useState<string | null>(null);

  const loadBids = useCallback(async () => {
    setLoading(true);
    try {
      const list = await adminApi.bids();
      setBids(list);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load bids', true);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadBids();
  }, [loadBids]);

  const handleAward = async (b: AdminBidRow) => {
    setAwardingId(b.id);
    try {
      await adminApi.awardBid(b.id);
      await loadBids();
      showToast(`Awarded winning allocation to ${b.dealer?.name ?? 'Dealership'}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to award bid', true);
    } finally {
      setAwardingId(null);
    }
  };

  return (
    <AppShell>
      <h1 className="font-display text-2xl font-bold">Reverse Auctions & Dealer Bids</h1>
      <p className="text-sm text-secondary mt-1 mb-5">
        Compare competing dealer quotes and award the winning bulk allocation.
      </p>

      <section className="card">
        {loading ? (
          <div>Loading dealer bids...</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Pool</th>
                  <th>Dealership</th>
                  <th>Fleet Discount</th>
                  <th>Waiver</th>
                  <th>Delivery</th>
                  <th>Status</th>
                  <th>Admin Action</th>
                </tr>
              </thead>
              <tbody>
                {bids.map((b) => (
                  <tr key={b.id}>
                    <td className="font-semibold">{b.poolModel}</td>
                    <td>{b.dealer?.name ?? 'Authorized Partner'}</td>
                    <td className="font-bold text-emerald tabular">{formatInr(b.fleetDiscount)}</td>
                    <td className="tabular">{formatInr(b.waiverDiscount)}</td>
                    <td>{b.deliveryDays} days</td>
                    <td>
                      <span
                        className={`pill ${
                          b.status === 'Leading Bid'
                            ? 'pill-emerald'
                            : b.status === 'Awarded'
                              ? 'pill-navy'
                              : 'pill-slate'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td>
                      {b.status === 'Awarded' ? (
                        <span className="pill pill-navy">Winning Deal</span>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={awardingId === b.id}
                          onClick={() => void handleAward(b)}
                        >
                          {awardingId === b.id ? 'Awarding...' : 'Award Bid'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AppShell>
  );
}
