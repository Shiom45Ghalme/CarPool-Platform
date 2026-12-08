'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { adminApi } from '@/lib/api';
import { formatInr } from '@/lib/formatters';
import type { AdminOverview } from '@/lib/types';
import { useCarPool } from '@/context/carpool-context';

export default function AdminOverviewPage() {
  const router = useRouter();
  const { showToast } = useCarPool();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .overview()
      .then((data) => setOverview(data))
      .catch((err) => showToast(err instanceof Error ? err.message : 'Failed to load KPIs', true))
      .finally(() => setLoading(false));
  }, [showToast]);

  const modules = [
    {
      href: '/admin/pools',
      title: 'Geo-Pools & Segment Fallbacks',
      desc: 'Manage model pools, discount tier steppers, and low-density segment pools.',
    },
    {
      href: '/admin/zones',
      title: 'Municipal Zones & RTOs',
      desc: 'Aggregate pincodes into uniform dealer bidding & delivery clusters.',
    },
    {
      href: '/admin/bids',
      title: 'Reverse Auctions & Dealer Bids',
      desc: 'Audit competing dealership fleet offers and award winning bids.',
    },
    {
      href: '/admin/escrow',
      title: 'Escrow & Loan Pre-Approvals',
      desc: 'Monitor buyer financing pre-approvals and legacy escrow records.',
    },
    {
      href: '/admin/users',
      title: 'Users & Dealership KYC',
      desc: 'Track buyer Dream Cars, approve pending dealerships, and launch pools.',
    },
    {
      href: '/buyer/location',
      title: 'Buyer Experience (Screens 1–5)',
      desc: 'Inspect and test the full 5-screen car buyer journey end-to-end.',
    },
  ];

  return (
    <AppShell>
      <div className="flex items-center justify-between gap-4 flex-wrap mb-5">
        <div>
          <span className="pill pill-amber">Super Admin • Full All-Module Access</span>
          <h1 className="font-display text-2xl font-bold mt-2">CarPool Control Tower</h1>
          <p className="text-sm text-secondary mt-1">
            Manage geo-pools, municipal RTO zones, reverse auctions, escrow ledger, dealer KYC, and
            directly operate Buyer & Dealer modules.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => router.push('/buyer/discover')}
          >
            Open Buyer Module
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => router.push('/dealer/rfqs')}
          >
            Open Dealer Module
          </button>
        </div>
      </div>

      {loading || !overview ? (
        <div className="card">Loading Control Tower KPIs...</div>
      ) : (
        <div className="grid-4 mb-5">
          <div className="card">
            <div className="text-xs text-muted">Active Geo & Segment Pools</div>
            <div className="font-display text-2xl font-bold tabular mt-1">
              {overview.activePoolsCount}
            </div>
          </div>
          <div className="card">
            <div className="text-xs text-muted">Normal Users (Dream Cars)</div>
            <div className="font-display text-2xl font-bold text-primary tabular mt-1">
              {overview.normalUsersCount}
            </div>
          </div>
          <div className="card">
            <div className="text-xs text-muted">Nodal Escrow Held</div>
            <div className="font-display text-2xl font-bold text-emerald tabular mt-1">
              {formatInr(overview.nodalEscrowHeld)}
            </div>
          </div>
          <div className="card">
            <div className="text-xs text-muted">Verified Dealers</div>
            <div className="font-display text-2xl font-bold tabular mt-1">
              {overview.verifiedDealersCount} / {overview.totalDealersCount}
            </div>
          </div>
        </div>
      )}

      <section className="card">
        <h2 className="font-display text-lg font-bold mb-3">
          All Platform Modules (1-Click Access)
        </h2>
        <div className="grid-3">
          {modules.map((m) => (
            <button
              key={m.href}
              type="button"
              className="card card-hover"
              style={{ textAlign: 'left', cursor: 'pointer' }}
              onClick={() => router.push(m.href)}
            >
              <div className="font-display font-bold text-primary">{m.title}</div>
              <p className="text-xs text-secondary mt-2">{m.desc}</p>
              <div className="text-xs font-semibold mt-3">Open Module →</div>
            </button>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
