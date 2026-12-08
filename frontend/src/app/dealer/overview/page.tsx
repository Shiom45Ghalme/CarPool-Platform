'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { dealerApi, poolsApi } from '@/lib/api';
import { formatInr } from '@/lib/formatters';
import type { CarPool, DealerSummary } from '@/lib/types';
import { useCarPool } from '@/context/carpool-context';

export default function DealerOverviewPage() {
  const router = useRouter();
  const { zones, showToast } = useCarPool();
  const [dealer, setDealer] = useState<DealerSummary | null>(null);
  const [metrics, setMetrics] = useState({
    activePoolsCount: 0,
    mySubmittedBidsCount: 0,
    leadingOrAwardedBidsCount: 0,
    verifiedTokenBuyersCount: 0,
  });
  const [pools, setPools] = useState<CarPool[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([dealerApi.overview(), poolsApi.list()])
      .then(([ov, allPools]) => {
        setDealer(ov.dealer);
        setMetrics(ov.metrics);
        setPools(allPools);
      })
      .catch((err) => showToast(err instanceof Error ? err.message : 'Failed to load dealer dashboard', true))
      .finally(() => setLoading(false));
  }, [showToast]);

  const dealerZone = zones.find((z) => z.id === dealer?.zoneId);
  const myBids = pools
    .flatMap((p) => p.bids.map((b) => ({ ...b, poolModel: p.model })))
    .filter((b) => !dealer || b.dealerId === dealer.id)
    .slice(0, 6);

  return (
    <AppShell>
      <div className="flex items-center justify-between gap-4 flex-wrap mb-5">
        <div>
          <span className={`pill ${dealer?.kycStatus === 'Pending Audit' ? 'pill-amber' : 'pill-emerald'}`}>
            {dealer
              ? `${dealer.kycStatus} • ${dealer.name}`
              : 'Dealer Workspace (Admin View)'}
          </span>
          <h1 className="font-display text-2xl font-bold mt-2">
            Dealer Bidding & Fulfillment Portal
          </h1>
          <p className="text-sm text-secondary mt-1">
            Zone: {dealerZone?.zoneName ?? 'All Active Zones'} ({dealerZone?.rtoCode ?? 'MH-12'}) •
            Receive guaranteed bulk buyer cohorts with verified buyer demand.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => router.push('/dealer/rfqs')}>
          Go to Live Pool RFQs →
        </button>
      </div>

      {dealer && dealer.kycStatus !== 'Verified' ? (
        <div
          className="card mb-5 flex items-center justify-between gap-4 flex-wrap"
          style={{ background: 'var(--amber-soft)', borderColor: '#fde68a' }}
        >
          <span className="text-sm font-medium" style={{ color: '#b45309' }}>
            Dealership KYC is &quot;{dealer.kycStatus}&quot;. Upload GST / dealership license documents
            so an Admin can verify your account before submitting bids.
          </span>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => router.push('/dealer/profile')}
          >
            Upload KYC Doc
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className="card">Loading dealer metrics...</div>
      ) : (
        <>
          <div className="grid-4 mb-5">
            <div className="card">
              <div className="text-xs text-muted">Active Zone RFQs</div>
              <div className="font-display text-2xl font-bold tabular mt-1">
                {metrics.activePoolsCount}
              </div>
            </div>
            <div className="card">
              <div className="text-xs text-muted">My Submitted Bids</div>
              <div className="font-display text-2xl font-bold text-primary tabular mt-1">
                {metrics.mySubmittedBidsCount}
              </div>
            </div>
            <div className="card">
              <div className="text-xs text-muted">Leading / Awarded</div>
              <div className="font-display text-2xl font-bold text-emerald tabular mt-1">
                {metrics.leadingOrAwardedBidsCount}
              </div>
            </div>
            <div className="card">
              <div className="text-xs text-muted">Verified Cohort Buyers</div>
              <div className="font-display text-2xl font-bold tabular mt-1">
                {metrics.verifiedTokenBuyersCount}
              </div>
            </div>
          </div>

          <section className="card">
            <h2 className="font-display text-lg font-bold mb-3">Recent Bulk Bid Activity</h2>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Pool Model</th>
                    <th>Fleet Discount</th>
                    <th>Fee Waiver</th>
                    <th>Delivery SLA</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {myBids.map((b) => (
                    <tr key={b.id}>
                      <td className="font-bold">{b.poolModel}</td>
                      <td className="font-bold text-emerald tabular">{formatInr(b.fleetDiscount)}</td>
                      <td className="tabular">{formatInr(b.waiverDiscount)}</td>
                      <td>{b.deliveryDays} days</td>
                      <td>
                        <span
                          className={`pill ${
                            b.status === 'Awarded'
                              ? 'pill-navy'
                              : b.status === 'Leading Bid'
                                ? 'pill-emerald'
                                : 'pill-slate'
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </AppShell>
  );
}
