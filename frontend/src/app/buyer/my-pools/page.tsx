'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { checkoutApi, poolsApi } from '@/lib/api';
import { formatInr } from '@/lib/formatters';
import type { CarPool, EscrowTransaction } from '@/lib/types';
import { useCarPool } from '@/context/carpool-context';

export default function BuyerMyPoolsPage() {
  const router = useRouter();
  const { zones, setSelectedPoolId, showToast } = useCarPool();
  const [pools, setPools] = useState<CarPool[]>([]);
  const [escrows, setEscrows] = useState<EscrowTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([poolsApi.list(), checkoutApi.getMyEscrow()])
      .then(([p, e]) => {
        setPools(p.filter((item) => item.isMember));
        setEscrows(e);
      })
      .catch((err) => showToast(err instanceof Error ? err.message : 'Load failed', true))
      .finally(() => setLoading(false));
  }, [showToast]);

  return (
    <AppShell>
      <h1 className="font-display text-2xl font-bold">My Joined Pools & Token Receipts</h1>
      <p className="text-sm text-secondary mt-1 mb-5">
        Track active cohorts you joined, lock your ₹5,000 refundable escrow spot, and review winning
        dealer bids.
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
              <div key={p.id} className="card flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className={`pill ${p.hasLockedToken ? 'pill-emerald' : 'pill-navy'}`}>
                      {p.hasLockedToken
                        ? `Token Locked (${formatInr(p.tokenAmount)})`
                        : 'Watching Pool'}
                    </span>
                    <span className="text-xs text-muted tabular">
                      {p.currentJoined}/{p.targetBuyers} Buyers
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold mt-2">{p.model}</h3>
                  <div className="text-xs text-muted">
                    {z?.zoneName ?? p.zoneId} • {p.variant}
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
                  {!p.hasLockedToken ? (
                    <button
                      type="button"
                      className="btn btn-emerald btn-sm"
                      onClick={() => router.push(`/buyer/checkout/${p.id}`)}
                    >
                      Lock ₹5,000 Token
                    </button>
                  ) : null}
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

      <section className="card mt-6">
        <h2 className="font-display text-lg font-bold mb-3">My Escrow Deposit Receipts</h2>
        {escrows.length === 0 ? (
          <p className="text-sm text-muted">No refundable token deposits recorded yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Receipt ID</th>
                  <th>Pool</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Loan Pre-Approval</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {escrows.map((tx) => (
                  <tr key={tx.id}>
                    <td className="font-bold tabular">{tx.receiptCode}</td>
                    <td>{tx.poolTitle}</td>
                    <td className="font-semibold tabular">{formatInr(tx.amount)}</td>
                    <td>{tx.paymentMethod}</td>
                    <td>{tx.loanPreApprovedLabel}</td>
                    <td>
                      <span
                        className={`pill ${
                          tx.status.includes('Refunded') ? 'pill-slate' : 'pill-emerald'
                        }`}
                      >
                        {tx.status}
                      </span>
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
