'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { CarSilhouette } from '@/components/CarSilhouette';
import { Modal } from '@/components/Modal';
import { auctionsApi } from '@/lib/api';
import { formatCountdown, formatInr, relativeTimeAgo } from '@/lib/formatters';
import type { WeeklyAuctionLot, WeeklyAuctionState } from '@/lib/types';
import { useCarPool } from '@/context/carpool-context';

export default function WeeklyAuctionPage() {
  const { user, zones, showToast } = useCarPool();
  const [state, setState] = useState<WeeklyAuctionState | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  const [bidLot, setBidLot] = useState<WeeklyAuctionLot | null>(null);
  const [bidPrice, setBidPrice] = useState('');
  const [bidPerks, setBidPerks] = useState('');
  const [submittingBid, setSubmittingBid] = useState(false);

  const [newLotOpen, setNewLotOpen] = useState(false);
  const [lotModel, setLotModel] = useState('');
  const [lotVariant, setLotVariant] = useState('Top Automatic');
  const [lotZone, setLotZone] = useState('pune-west');
  const [lotShowroom, setLotShowroom] = useState('1650000');
  const [lotCap, setLotCap] = useState('1580000');
  const [lotPerks, setLotPerks] = useState('Priority 7-Day Delivery + Free Accessories');

  const loadAuction = useCallback(async () => {
    setLoading(true);
    try {
      const data = await auctionsApi.getWeekly();
      setState(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load weekly auction', true);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadAuction();
  }, [loadAuction]);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  const handleJoin = async (lot: WeeklyAuctionLot) => {
    try {
      const next = await auctionsApi.joinLot(lot.id);
      setState(next);
      showToast(`Joined Weekly Auction for ${lot.model}!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Join failed', true);
    }
  };

  const handleBidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bidLot) return;
    setSubmittingBid(true);
    try {
      const res = await auctionsApi.submitBid(bidLot.id, {
        bidPrice: Number(bidPrice),
        perks: bidPerks,
      });
      setState(res.state);
      setBidLot(null);
      showToast(`New lowest reverse bid placed for ${bidLot.model}!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Bid failed', true);
    } finally {
      setSubmittingBid(false);
    }
  };

  const handleAward = async (lot: WeeklyAuctionLot) => {
    try {
      const next = await auctionsApi.awardLot(lot.id);
      setState(next);
      showToast(`Awarded ${lot.model} lot to ${lot.leadingDealerName}!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Award failed', true);
    }
  };

  const handleCreateLot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!state?.cycle) return;
    try {
      await auctionsApi.createLot({
        cycleId: state.cycle.id,
        zoneId: lotZone,
        model: lotModel,
        variant: lotVariant,
        showroomPrice: Number(lotShowroom),
        startingBidCap: Number(lotCap),
        perks: lotPerks,
      });
      setNewLotOpen(false);
      setLotModel('');
      await loadAuction();
      showToast('Added new Weekly Auction vehicle lot!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Create lot failed', true);
    }
  };

  const role = user?.role ?? 'buyer';
  const cycle = state?.cycle;
  void tick;

  return (
    <AppShell>
      {loading ? (
        <div className="card">Loading weekly reverse auction...</div>
      ) : !cycle ? (
        <div className="card">No active weekly auction cycle scheduled yet.</div>
      ) : (
        <>
          <section className="card card-highlight-navy mb-5">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div style={{ maxWidth: 640 }}>
                <span
                  className="pill"
                  style={{
                    background: 'rgba(16,185,129,0.22)',
                    color: '#6ee7b7',
                    borderColor: 'rgba(110,231,183,0.4)',
                  }}
                >
                  Weekly Auction • Live Reverse Bidding
                </span>
                <h1 className="font-display text-2xl font-bold mt-3" style={{ color: '#fff' }}>
                  {cycle.title}
                </h1>
                <p className="text-sm mt-2" style={{ color: '#cbd5e1' }}>
                  Verified dealerships bid progressively lower prices each week for pooled demand
                  batches — buyers get guaranteed allocation with zero haggling.
                </p>
              </div>

              <div className="flex gap-3 flex-wrap items-center">
                <div className="hero-stat-box">
                  <div className="text-xs" style={{ color: '#94a3b8' }}>
                    Cycle Closes In
                  </div>
                  <div
                    className="font-display text-xl font-bold tabular mt-1"
                    style={{ color: '#6ee7b7' }}
                  >
                    {formatCountdown(cycle.endsAt, true)}
                  </div>
                </div>
                <div className="hero-stat-box">
                  <div className="text-xs" style={{ color: '#94a3b8' }}>
                    Weekly Buyers
                  </div>
                  <div className="font-display text-xl font-bold tabular mt-1" style={{ color: '#fff' }}>
                    {state.totalBuyers} Joined
                  </div>
                </div>
                {role === 'admin' ? (
                  <button
                    type="button"
                    className="btn btn-emerald"
                    onClick={() => setNewLotOpen(true)}
                  >
                    + Schedule Weekly Lot
                  </button>
                ) : null}
              </div>
            </div>
          </section>

          <div className="grid-3">
            {state.lots.map((lot) => {
              const zone = zones.find((z) => z.id === lot.zoneId);
              const isClosed = lot.status === 'Awarded';
              return (
                <article
                  key={lot.id}
                  className="card card-hover flex-col justify-between"
                  style={{ display: 'flex' }}
                >
                  <div>
                    <div className="car-visual mb-3" style={{ height: 132 }}>
                      <CarSilhouette model={lot.model} />
                      <span
                        className={`pill car-visual-badge ${
                          isClosed
                            ? 'pill-navy'
                            : lot.status === 'Closing Soon'
                              ? 'pill-amber'
                              : 'pill-emerald'
                        }`}
                      >
                        {lot.status}
                      </span>
                      <span className="pill pill-slate car-visual-timer tabular">
                        {lot.committedBuyers} Buyers
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-bold">{lot.model}</h3>
                    <div className="text-xs text-muted mt-1">
                      {lot.variant} • {zone?.zoneName ?? lot.zoneId} ({zone?.rtoCode ?? ''})
                    </div>

                    <div className="card mt-3" style={{ background: 'var(--bg-canvas)', padding: 12 }}>
                      <div className="flex justify-between text-xs">
                        <span className="text-muted">Showroom On-Road</span>
                        <span className="strike tabular">{formatInr(lot.showroomPrice)}</span>
                      </div>
                      <div className="flex justify-between items-center mt-2">
                        <span className="text-xs font-semibold text-secondary">Lowest Weekly Bid</span>
                        <strong className="font-display text-xl text-emerald tabular">
                          {formatInr(lot.currentLowestBid)}
                        </strong>
                      </div>
                      <div className="flex justify-between items-center gap-2 flex-wrap mt-2">
                        <span className="text-xs text-muted">Leading: {lot.leadingDealerName}</span>
                        <span className="pill pill-emerald tabular" style={{ fontSize: 11 }}>
                          Save {formatInr(lot.savings)}
                        </span>
                      </div>
                    </div>

                    <div className="text-xs text-secondary mt-3">🎁 {lot.perks}</div>

                    <div
                      className="mt-3 pt-2"
                      style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}
                    >
                      <div className="text-xs font-bold text-muted">
                        RECENT BIDS ({lot.bids.length})
                      </div>
                      {lot.bids.slice(0, 2).map((b) => (
                        <div key={b.id} className="flex justify-between text-xs mt-1 gap-2">
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {b.dealerName}
                          </span>
                          <span className="font-semibold tabular">
                            {formatInr(b.bidPrice)} ({relativeTimeAgo(b.createdAt)})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex-col gap-2 mt-4">
                    {role === 'buyer' || role === 'admin' ? (
                      <button
                        type="button"
                        className={`btn w-full ${lot.joined ? 'btn-emerald' : 'btn-primary'}`}
                        disabled={isClosed || lot.joined}
                        onClick={() => void handleJoin(lot)}
                      >
                        {lot.joined ? "✓ Joined This Week's Lot" : 'Join Weekly Auction Lot →'}
                      </button>
                    ) : null}

                    {role === 'dealer' || role === 'admin' ? (
                      <button
                        type="button"
                        className="btn btn-navy w-full"
                        disabled={isClosed}
                        onClick={() => {
                          setBidLot(lot);
                          setBidPrice(String(lot.currentLowestBid - 10000));
                          setBidPerks(lot.perks);
                        }}
                      >
                        Place Lower Weekly Bid →
                      </button>
                    ) : null}

                    {role === 'admin' ? (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm w-full"
                        disabled={isClosed}
                        onClick={() => void handleAward(lot)}
                      >
                        {isClosed ? '✓ Weekly Winner Awarded' : 'Award & Close Lot'}
                      </button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <Modal
        open={bidLot !== null}
        title={bidLot ? `Place Weekly Reverse Bid — ${bidLot.model}` : 'Place Bid'}
        onClose={() => setBidLot(null)}
      >
        {bidLot ? (
          <form onSubmit={(e) => void handleBidSubmit(e)} className="flex-col gap-3">
            <p className="text-sm text-secondary">
              Current lowest weekly bid is{' '}
              <strong className="tabular">{formatInr(bidLot.currentLowestBid)}</strong> by{' '}
              {bidLot.leadingDealerName}. Enter a strictly lower price to take the lead.
            </p>
            <div>
              <label className="field-label">Your Binding On-Road Bid (₹)</label>
              <input
                type="number"
                className="input"
                value={bidPrice}
                max={bidLot.currentLowestBid - 1}
                onChange={(e) => setBidPrice(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="field-label">Dealer Perks Included</label>
              <input
                className="input"
                value={bidPerks}
                onChange={(e) => setBidPerks(e.target.value)}
              />
            </div>
            <div className="flex justify-between mt-3">
              <button type="button" className="btn btn-outline" onClick={() => setBidLot(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submittingBid}>
                {submittingBid ? 'Submitting...' : 'Submit Lower Bid'}
              </button>
            </div>
          </form>
        ) : null}
      </Modal>

      <Modal
        open={newLotOpen}
        title="Schedule New Weekly Auction Lot"
        onClose={() => setNewLotOpen(false)}
      >
        <form onSubmit={(e) => void handleCreateLot(e)} className="flex-col gap-3">
          <div>
            <label className="field-label">Car Brand & Model</label>
            <input
              className="input"
              placeholder="e.g. Hyundai Creta SX(O)"
              value={lotModel}
              onChange={(e) => setLotModel(e.target.value)}
              required
            />
          </div>
          <div className="grid-2">
            <div>
              <label className="field-label">Variant</label>
              <input
                className="input"
                value={lotVariant}
                onChange={(e) => setLotVariant(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">Zone</label>
              <select className="select" value={lotZone} onChange={(e) => setLotZone(e.target.value)}>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.city} — {z.zoneName}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid-2">
            <div>
              <label className="field-label">Showroom Price (₹)</label>
              <input
                type="number"
                className="input"
                value={lotShowroom}
                onChange={(e) => setLotShowroom(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="field-label">Starting Bid Cap (₹)</label>
              <input
                type="number"
                className="input"
                value={lotCap}
                onChange={(e) => setLotCap(e.target.value)}
                required
              />
            </div>
          </div>
          <div>
            <label className="field-label">Included Perks</label>
            <input
              className="input"
              value={lotPerks}
              onChange={(e) => setLotPerks(e.target.value)}
            />
          </div>
          <div className="flex justify-between mt-3">
            <button type="button" className="btn btn-outline" onClick={() => setNewLotOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Create Weekly Lot
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
