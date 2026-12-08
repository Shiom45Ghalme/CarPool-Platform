'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Copy, MapPin, UserCheck } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { BuyerFlowStepper } from '@/components/BuyerFlowStepper';
import { CarSilhouette } from '@/components/CarSilhouette';
import { Modal } from '@/components/Modal';
import { poolsApi } from '@/lib/api';
import { formatCountdown, formatInr } from '@/lib/formatters';
import type { CarPool } from '@/lib/types';
import { useCarPool } from '@/context/carpool-context';

export default function BuyerPoolDetailPage() {
  const params = useParams<{ poolId: string }>();
  const router = useRouter();
  const { zones, setSelectedPoolId, showToast } = useCarPool();

  const [pool, setPool] = useState<CarPool | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [shareModal, setShareModal] = useState<{ message: string; whatsappUrl: string } | null>(
    null,
  );

  const loadPool = useCallback(async () => {
    setLoading(true);
    try {
      const data = await poolsApi.get(params.poolId);
      setPool(data);
      setSelectedPoolId(data.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load pool', true);
    } finally {
      setLoading(false);
    }
  }, [params.poolId, setSelectedPoolId, showToast]);

  useEffect(() => {
    void loadPool();
  }, [loadPool]);

  const handleJoinWatch = async () => {
    if (!pool) return;
    setJoining(true);
    try {
      const zone = zones.find((z) => z.id === pool.zoneId);
      const areaLabel = zone ? `${zone.zoneName} (${zone.primaryPincode})` : pool.zoneId;
      const updated = await poolsApi.watch(pool.id, areaLabel);
      setPool(updated);
      showToast(`Joined ${pool.model} watchlist! Lock ₹5,000 token to secure your spot.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not join pool', true);
    } finally {
      setJoining(false);
    }
  };

  const handleShare = async () => {
    if (!pool) return;
    try {
      const payload = await poolsApi.share(pool.id);
      setShareModal(payload);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to generate share text', true);
    }
  };

  if (loading || !pool) {
    return (
      <AppShell>
        <BuyerFlowStepper activeStep={3} poolId={params.poolId} />
        <div className="card">{loading ? 'Loading live pool...' : 'Pool not found.'}</div>
      </AppShell>
    );
  }

  const zone = zones.find((z) => z.id === pool.zoneId);
  const pct =
    pool.targetBuyers > 0
      ? Math.min(100, Math.round((pool.currentJoined / pool.targetBuyers) * 100))
      : 0;
  const spotsLeft = Math.max(0, pool.targetBuyers - pool.currentJoined);
  const sortedBids = [...pool.bids].sort((a, b) => {
    if (a.status === 'Awarded' && b.status !== 'Awarded') return -1;
    if (b.status === 'Awarded' && a.status !== 'Awarded') return 1;
    return b.totalSavings - a.totalSavings;
  });

  return (
    <AppShell>
      <BuyerFlowStepper activeStep={3} poolId={pool.id} />

      <div className="grid-split">
        <div className="flex-col gap-5">
          {/* Header Card */}
          <section className="card">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-4" style={{ minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    background: 'var(--bg-muted)',
                    borderRadius: 10,
                    overflow: 'hidden',
                    width: 140,
                    height: 86,
                    flexShrink: 0,
                    border: '1px solid var(--border)',
                  }}
                >
                  <CarSilhouette model={pool.model} color={pool.colorHex} width={140} height={86} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div className="flex gap-2 flex-wrap">
                    <span className="pill pill-navy">
                      <MapPin size={12} />
                      {zone?.zoneName ?? pool.zoneId} ({zone?.rtoCode ?? 'RTO'})
                    </span>
                    <span className="pill pill-amber tabular">
                      ⏱ Closes in {formatCountdown(pool.closesAt)}
                    </span>
                  </div>
                  <h1 className="font-display text-xl font-bold mt-2">{pool.model}</h1>
                  <div className="text-xs text-muted">
                    {pool.variant} • {pool.fuel}
                  </div>
                </div>
              </div>

              <button
                type="button"
                className={`btn btn-sm ${pool.isMember ? 'btn-emerald' : 'btn-outline'}`}
                disabled={pool.isMember || joining}
                onClick={() => void handleJoinWatch()}
              >
                {pool.isMember
                  ? '✓ Joined Pool Watchlist'
                  : joining
                    ? 'Joining...'
                    : '+ Join Pool Watchlist'}
              </button>
            </div>
          </section>

          {/* Capacity & Tiers */}
          <section className="card">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <div className="text-xs font-bold text-muted">POOL CAPACITY TRACKER</div>
                <div className="font-display text-2xl font-bold tabular mt-1">
                  {pool.currentJoined} / {pool.targetBuyers} Buyers Joined
                </div>
              </div>
              <span className={`pill ${spotsLeft === 0 ? 'pill-emerald' : 'pill-navy'}`}>
                {spotsLeft === 0
                  ? 'Target Reached! Max Tier Unlocked'
                  : `${spotsLeft} spots left for max tier`}
              </span>
            </div>

            <div className="progress-track mt-4" style={{ height: 14 }}>
              <div className="progress-fill" style={{ width: `${pct}%` }} />
            </div>

            <div className="text-xs font-bold text-muted mt-5">
              DYNAMIC DISCOUNT TIERS (MILESTONE STEPPER)
            </div>
            <div className="stepper">
              {pool.tiers.map((t, idx) => {
                const reached = pool.currentJoined >= t.minBuyers;
                const nextGoal =
                  !reached && (idx === 0 || pool.currentJoined >= pool.tiers[idx - 1].minBuyers);
                return (
                  <div
                    key={t.id}
                    className={`step-box ${reached ? 'unlocked' : nextGoal ? 'active-goal' : ''}`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>{t.label}</span>
                      <span className={reached ? 'text-emerald' : 'text-secondary'}>
                        {reached ? '✓ Unlocked' : nextGoal ? 'Next Goal' : 'Locked'}
                      </span>
                    </div>
                    <div
                      className={`font-display text-lg font-bold tabular mt-2 ${
                        reached ? 'text-emerald' : ''
                      }`}
                    >
                      {formatInr(t.discountAmount)} off
                    </div>
                    <div className="text-xs text-muted mt-1">At {t.minBuyers} buyers</div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Cohort Members */}
          <section className="card">
            <h2 className="font-display text-lg font-bold">
              Verified Local Buyers in This Cohort ({pool.members.length})
            </h2>
            <div className="flex gap-2 flex-wrap mt-3">
              {pool.members.map((m) => (
                <span
                  key={m.id}
                  className="pill pill-emerald"
                >
                  <UserCheck size={12} />
                  {m.buyerDisplayName} • {m.areaLabel}
                </span>
              ))}
            </div>
          </section>

          {/* Competing Dealer Offers */}
          <section className="card">
            <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
              <h2 className="font-display text-lg font-bold">
                Competing Dealer Reverse-Auction Bids ({sortedBids.length})
              </h2>
              {sortedBids.length > 0 ? (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => router.push(`/buyer/unlock/${pool.id}`)}
                >
                  Deal Summary →
                </button>
              ) : null}
            </div>

            {sortedBids.length === 0 ? (
              <p className="text-sm text-secondary">
                Dealers in {zone?.zoneName ?? 'your zone'} are currently preparing binding fleet
                quotes for this cohort.
              </p>
            ) : (
              <div className="flex-col gap-3">
                {sortedBids.map((bid) => {
                  const highlight = bid.status === 'Leading Bid' || bid.status === 'Awarded';
                  return (
                    <div
                      key={bid.id}
                      className={`card ${highlight ? 'card-highlight-emerald' : ''}`}
                      style={{ padding: 14 }}
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <strong>{bid.dealer?.name ?? 'Verified Zone Dealership'}</strong>
                          {bid.dealer ? (
                            <span className="text-xs text-muted tabular">
                              ⭐ {bid.dealer.rating.toFixed(1)}
                            </span>
                          ) : null}
                        </div>
                        <span
                          className={`pill ${
                            bid.status === 'Awarded'
                              ? 'pill-navy'
                              : bid.status === 'Leading Bid'
                                ? 'pill-emerald'
                                : 'pill-slate'
                          }`}
                        >
                          {bid.status}
                        </span>
                      </div>

                      <div className="flex gap-4 flex-wrap mt-2 text-sm">
                        <strong className="text-emerald tabular">
                          Total Savings: {formatInr(bid.totalSavings)}
                        </strong>
                        <span className="text-secondary tabular">
                          Delivery: {bid.deliveryDays} days
                        </span>
                      </div>

                      {bid.perks.length > 0 ? (
                        <div className="flex gap-2 flex-wrap mt-2">
                          {bid.perks.map((perk) => (
                            <span key={perk} className="pill pill-slate" style={{ fontSize: 11 }}>
                              {perk}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Price Breakdown Panel */}
        <aside className="card">
          <span className="pill pill-emerald">Live Group Pricing</span>
          <h2 className="font-display text-lg font-bold mt-2">Estimated Price Breakdown</h2>

          <div
            className="flex-col gap-3 mt-4 pb-3"
            style={{ borderBottom: '1px solid var(--border)', paddingBottom: 14 }}
          >
            <div className="flex justify-between text-sm">
              <span className="text-secondary">Showroom On-Road Price</span>
              <span className="strike tabular">{formatInr(pool.showroomPrice)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-secondary">Currently Unlocked Discount</span>
              <strong className="text-emerald tabular">
                -{formatInr(pool.unlockedDiscount)}
              </strong>
            </div>
            <div className="flex justify-between text-base font-bold">
              <span>Current Unlocked Price</span>
              <span className="tabular">{formatInr(pool.currentUnlockedPrice)}</span>
            </div>
          </div>

          <div className="card card-highlight-emerald mt-4" style={{ padding: 14 }}>
            <div className="text-xs font-bold text-emerald">
              IF POOL HITS {pool.targetBuyers} BUYERS
            </div>
            <div className="flex items-center justify-between gap-2 mt-2">
              <span className="font-display text-xl font-bold tabular">
                {formatInr(pool.targetPrice)}
              </span>
              <span className="pill pill-emerald tabular">
                Save {formatInr(pool.maxTierDiscount)}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-emerald btn-lg w-full mt-5"
            onClick={() => void handleShare()}
          >
            Share Pool on WhatsApp
          </button>

          <button
            type="button"
            className="btn btn-primary btn-lg w-full mt-2"
            onClick={() => router.push(`/buyer/checkout/${pool.id}`)}
          >
            Confirm Spot &amp; Financing →
          </button>

          <p className="text-xs text-muted mt-3" style={{ textAlign: 'center' }}>
            Zero booking fee • Zero dealership spam until bid wins
          </p>
        </aside>
      </div>

      <Modal
        open={Boolean(shareModal)}
        title="Invite Local Buyers to Unlock Max Discount"
        onClose={() => setShareModal(null)}
      >
        {shareModal ? (
          <div>
            <p className="text-sm text-secondary mb-3">
              Share this pool link with neighbors, housing society groups, and workplace car
              communities:
            </p>
            <div
              className="card text-sm"
              style={{ background: 'var(--bg-muted)', padding: 14 }}
            >
              {shareModal.message}
            </div>
            <div className="flex gap-2 mt-4 flex-wrap">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  void navigator.clipboard.writeText(shareModal.message);
                  showToast('Copied invite message to clipboard');
                }}
              >
                <Copy size={14} /> Copy Message
              </button>
              <a
                href={shareModal.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-emerald"
              >
                Open WhatsApp →
              </a>
            </div>
          </div>
        ) : null}
      </Modal>
    </AppShell>
  );
}
