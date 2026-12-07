'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { Modal } from '@/components/Modal';
import { StartPoolModal } from '@/components/StartPoolModal';
import { adminApi } from '@/lib/api';
import { relativeTimeAgo } from '@/lib/formatters';
import type { AdminBuyerUser, DealerSummary } from '@/lib/types';
import { useCarPool } from '@/context/carpool-context';

export default function AdminUsersPage() {
  const router = useRouter();
  const { zones, setSelectedPoolId, showToast } = useCarPool();

  const [buyers, setBuyers] = useState<AdminBuyerUser[]>([]);
  const [dealers, setDealers] = useState<DealerSummary[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyDealerId, setBusyDealerId] = useState<string | null>(null);
  const [launchBuyer, setLaunchBuyer] = useState<AdminBuyerUser | null>(null);
  const [docViewer, setDocViewer] = useState<{ dealerName: string; signedUrl: string } | null>(
    null,
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [uList, dList] = await Promise.all([adminApi.users(), adminApi.dealers()]);
      setBuyers(uList);
      setDealers(dList);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load admin users', true);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleKyc = async (
    dealer: DealerSummary,
    status: 'Verified' | 'Pending Audit' | 'Rejected',
  ) => {
    setBusyDealerId(dealer.id);
    try {
      await adminApi.updateDealerKyc(dealer.id, status);
      await loadData();
      showToast(
        status === 'Verified'
          ? `${dealer.name} approved for regional bidding!`
          : `${dealer.name} KYC set to ${status}.`,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'KYC update failed', true);
    } finally {
      setBusyDealerId(null);
    }
  };

  const handleViewDoc = async (dealer: DealerSummary) => {
    try {
      const res = await adminApi.getDealerKycDoc(dealer.id);
      setDocViewer({ dealerName: dealer.name, signedUrl: res.signedUrl });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to fetch signed KYC doc', true);
    }
  };

  const q = search.trim().toLowerCase();
  const filteredBuyers = buyers.filter(
    (u) =>
      !q ||
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.dreamCarModel ?? '').toLowerCase().includes(q),
  );

  return (
    <AppShell>
      <h1 className="font-display text-2xl font-bold">
        Normal Users (Dream Cars) & Dealership KYC
      </h1>
      <p className="text-sm text-secondary mt-1 mb-5">
        Track every normal user&apos;s chosen Dream Car to launch new geo-pools, and approve
        dealerships for regional bidding.
      </p>

      <section className="card mb-5">
        <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
          <div>
            <h2 className="font-display text-lg font-bold">
              Normal Users & Chosen Dream Cars ({filteredBuyers.length})
            </h2>
            <div className="text-xs text-muted">
              Live list of buyers and the Dream Car each user selected
            </div>
          </div>
          <input
            className="input"
            style={{ maxWidth: 280 }}
            placeholder="Search user or dream car..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div>Loading users...</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Contact</th>
                  <th>Regional Zone</th>
                  <th>Chosen Dream Car</th>
                  <th>Budget</th>
                  <th>Pool Status</th>
                  <th>Updated</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredBuyers.map((u) => {
                  const zoneName =
                    zones.find((z) => z.id === u.defaultZoneId)?.zoneName ??
                    u.defaultZoneId ??
                    'Unset';
                  const hasDream = Boolean(u.dreamCarModel?.trim());
                  return (
                    <tr key={u.id}>
                      <td className="font-bold">{u.fullName}</td>
                      <td>
                        <div className="text-xs">{u.email}</div>
                        <div className="text-xs text-muted">{u.phone || '—'}</div>
                      </td>
                      <td>{zoneName}</td>
                      <td>
                        {hasDream ? (
                          <div>
                            <span className="pill pill-emerald">★ {u.dreamCarModel}</span>
                            {u.dreamCarVariant ? (
                              <div className="text-xs text-muted mt-1">{u.dreamCarVariant}</div>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-xs text-muted">Not Chosen Yet</span>
                        )}
                      </td>
                      <td className="tabular">{u.dreamCarBudget || '—'}</td>
                      <td>
                        <span className={`pill ${u.joinedPoolId ? 'pill-emerald' : 'pill-navy'}`}>
                          {u.joinedPoolId
                            ? u.tokenLocked
                              ? 'Token Locked'
                              : 'Watching Pool'
                            : hasDream
                              ? 'Awaiting Pool'
                              : 'Browsing'}
                        </span>
                        {u.joinedPoolModel ? (
                          <div className="text-xs text-muted mt-1">{u.joinedPoolModel}</div>
                        ) : null}
                      </td>
                      <td className="text-xs text-muted">
                        {u.dreamCarUpdatedAt ? relativeTimeAgo(u.dreamCarUpdatedAt) : '—'}
                      </td>
                      <td>
                        {u.matchedPoolId ? (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              setSelectedPoolId(u.matchedPoolId);
                              router.push(`/buyer/pool/${u.matchedPoolId}`);
                            }}
                          >
                            Open Pool
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={!hasDream}
                            onClick={() => setLaunchBuyer(u)}
                          >
                            + Launch Pool
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <h2 className="font-display text-lg font-bold mb-3">Dealership Verification (RBAC)</h2>
        {loading ? (
          <div>Loading dealerships...</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Dealership</th>
                  <th>Zone</th>
                  <th>Brands</th>
                  <th>Rating & GST</th>
                  <th>KYC Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {dealers.map((d) => {
                  const zoneName = zones.find((z) => z.id === d.zoneId)?.zoneName ?? d.zoneId;
                  return (
                    <tr key={d.id}>
                      <td>
                        <div className="font-bold">{d.name}</div>
                        {d.branch ? <div className="text-xs text-muted">{d.branch}</div> : null}
                      </td>
                      <td>{zoneName}</td>
                      <td>{d.brands}</td>
                      <td>
                        <div className="tabular">
                          ⭐ {d.rating.toFixed(1)} ({d.reviewsCount})
                        </div>
                        {d.gstNumber ? (
                          <div className="text-xs text-muted">{d.gstNumber}</div>
                        ) : null}
                      </td>
                      <td>
                        <span
                          className={`pill ${
                            d.kycStatus === 'Verified'
                              ? 'pill-emerald'
                              : d.kycStatus === 'Rejected'
                                ? 'pill-rose'
                                : 'pill-amber'
                          }`}
                        >
                          {d.kycStatus}
                        </span>
                      </td>
                      <td>
                        <div className="flex gap-2 flex-wrap">
                          {d.kycDocPath ? (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => void handleViewDoc(d)}
                            >
                              View Doc
                            </button>
                          ) : null}
                          {d.kycStatus !== 'Verified' ? (
                            <>
                              <button
                                type="button"
                                className="btn btn-emerald btn-sm"
                                disabled={busyDealerId === d.id}
                                onClick={() => void handleKyc(d, 'Verified')}
                              >
                                Approve KYC
                              </button>
                              {d.kycStatus !== 'Rejected' ? (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  disabled={busyDealerId === d.id}
                                  onClick={() => void handleKyc(d, 'Rejected')}
                                >
                                  Reject
                                </button>
                              ) : null}
                            </>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              disabled={busyDealerId === d.id}
                              onClick={() => void handleKyc(d, 'Pending Audit')}
                            >
                              Set Pending
                            </button>
                          )}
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
        open={launchBuyer !== null}
        onClose={() => setLaunchBuyer(null)}
        prefillModel={launchBuyer?.dreamCarModel ?? ''}
        prefillVariant={launchBuyer?.dreamCarVariant ?? 'Standard Variant'}
        prefillZoneId={launchBuyer?.defaultZoneId ?? undefined}
        forBuyerId={launchBuyer?.id}
        navigateOnCreate={false}
        onCreated={() => void loadData()}
      />

      <Modal
        open={docViewer !== null}
        title={docViewer ? `KYC Document — ${docViewer.dealerName}` : 'KYC Document'}
        onClose={() => setDocViewer(null)}
      >
        {docViewer ? (
          <div>
            <p className="text-sm text-secondary mb-3">
              Signed temporary Supabase Storage URL (valid 1 hour):
            </p>
            <a
              href={docViewer.signedUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary"
            >
              Open KYC Document in New Tab →
            </a>
          </div>
        ) : null}
      </Modal>
    </AppShell>
  );
}
