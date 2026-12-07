'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { Modal } from '@/components/Modal';
import { dealerApi } from '@/lib/api';
import { formatCountdown, formatInr } from '@/lib/formatters';
import type { CarPool } from '@/lib/types';
import { useCarPool } from '@/context/carpool-context';

export default function DealerRfqsPage() {
  const { zones, showToast } = useCarPool();
  const [pools, setPools] = useState<CarPool[]>([]);
  const [loading, setLoading] = useState(true);

  const [bidPool, setBidPool] = useState<CarPool | null>(null);
  const [fleetDiscount, setFleetDiscount] = useState('');
  const [waiverDiscount, setWaiverDiscount] = useState('');
  const [deliveryDays, setDeliveryDays] = useState('');
  const [perks, setPerks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadRfqs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await dealerApi.rfqs();
      setPools(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load RFQs', true);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadRfqs();
  }, [loadRfqs]);

  const handleBidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bidPool) return;
    setSubmitting(true);
    try {
      await dealerApi.submitBid(bidPool.id, {
        fleetDiscount: Number(fleetDiscount),
        waiverDiscount: Number(waiverDiscount),
        deliveryDays: Number(deliveryDays),
        perks: perks
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setBidPool(null);
      await loadRfqs();
      showToast(`Competitive fleet quote submitted for ${bidPool.model}!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Bid submission failed', true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <h1 className="font-display text-2xl font-bold">Live Pool RFQs & Reverse Bids</h1>
      <p className="text-sm text-secondary mt-1 mb-5">
        Bid on aggregated demand across active RTO zones. Winning bids lock the entire verified
        buyer cohort.
      </p>

      {loading ? (
        <div className="card">Loading pool RFQs...</div>
      ) : (
        <div className="grid-2">
          {pools.map((p) => {
            const z = zones.find((zn) => zn.id === p.zoneId);
            const best = p.winningBid;
            return (
              <div
                key={p.id}
                className="card flex-col justify-between"
                style={{ display: 'flex' }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`pill ${p.type === 'segment' ? 'pill-emerald' : 'pill-navy'}`}>
                      {p.type === 'segment' ? 'Segment Pool RFQ' : 'Model Pool RFQ'}
                    </span>
                    <span className="text-xs text-muted tabular">
                      ⏱ Closes in {formatCountdown(p.closesAt)}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold mt-2">{p.model}</h3>
                  <div className="text-xs text-muted">
                    {p.variant} • {z?.zoneName ?? p.zoneId}
                  </div>
                </div>

                <div>
                  <div className="grid-3 mt-4">
                    <div className="card" style={{ padding: 10 }}>
                      <div className="text-xs text-muted">Buyers</div>
                      <div className="font-bold tabular mt-1">
                        {p.currentJoined}/{p.targetBuyers}
                      </div>
                    </div>
                    <div className="card" style={{ padding: 10 }}>
                      <div className="text-xs text-muted">Current Best</div>
                      <div className="font-bold text-emerald tabular mt-1">
                        {best ? formatInr(best.fleetDiscount) : 'No bids'}
                      </div>
                    </div>
                    <div className="card" style={{ padding: 10 }}>
                      <div className="text-xs text-muted">Delivery SLA</div>
                      <div className="font-bold mt-1">
                        {best ? `${best.deliveryDays} days` : 'TBD'}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn btn-primary w-full mt-4"
                    onClick={() => {
                      setBidPool(p);
                      setFleetDiscount(String((best?.fleetDiscount ?? 45000) + 5000));
                      setWaiverDiscount(String(best?.waiverDiscount ?? 10000));
                      setDeliveryDays(String(best?.deliveryDays ?? 10));
                      setPerks(
                        best?.perks.length
                          ? best.perks.join(', ')
                          : 'Priority Delivery, Free Extended Warranty',
                      );
                    }}
                  >
                    Submit / Update Bulk Bid →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={bidPool !== null}
        title={bidPool ? `Submit Bulk Bid — ${bidPool.model}` : 'Submit Bid'}
        onClose={() => setBidPool(null)}
      >
        {bidPool ? (
          <form onSubmit={(e) => void handleBidSubmit(e)} className="flex-col gap-3">
            <div className="grid-2">
              <div>
                <label className="field-label">Fleet Discount (₹)</label>
                <input
                  type="number"
                  className="input"
                  value={fleetDiscount}
                  min={1000}
                  onChange={(e) => setFleetDiscount(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="field-label">Handling / Fee Waiver (₹)</label>
                <input
                  type="number"
                  className="input"
                  value={waiverDiscount}
                  min={0}
                  onChange={(e) => setWaiverDiscount(e.target.value)}
                  required
                />
              </div>
            </div>
            <div>
              <label className="field-label">Guaranteed Delivery SLA (Days)</label>
              <input
                type="number"
                className="input"
                value={deliveryDays}
                min={1}
                onChange={(e) => setDeliveryDays(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="field-label">Deal Perks (comma-separated)</label>
              <input className="input" value={perks} onChange={(e) => setPerks(e.target.value)} />
            </div>
            <div className="flex justify-between mt-3">
              <button type="button" className="btn btn-outline" onClick={() => setBidPool(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Binding Quote'}
              </button>
            </div>
          </form>
        ) : null}
      </Modal>
    </AppShell>
  );
}
