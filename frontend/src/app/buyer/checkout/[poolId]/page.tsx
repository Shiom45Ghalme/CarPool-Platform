'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { CheckCircle2, Upload } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { BuyerFlowStepper } from '@/components/BuyerFlowStepper';
import { CarSilhouette } from '@/components/CarSilhouette';
import { checkoutApi, poolsApi } from '@/lib/api';
import { calcClientEmi, formatInr } from '@/lib/formatters';
import type { CarPool } from '@/lib/types';
import { useCarPool } from '@/context/carpool-context';

export default function BuyerCheckoutPage() {
  const params = useParams<{ poolId: string }>();
  const router = useRouter();
  const { zones, showToast } = useCarPool();

  const [pool, setPool] = useState<CarPool | null>(null);
  const [loading, setLoading] = useState(true);

  const [loanPreApproved, setLoanPreApproved] = useState(true);
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [tenureMonths, setTenureMonths] = useState(60);
  const [uploadedDocPath, setUploadedDocPath] = useState<string | undefined>(undefined);
  const [uploadedDocName, setUploadedDocName] = useState<string | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    poolsApi
      .get(params.poolId)
      .then((data) => setPool(data))
      .catch((err) => showToast(err instanceof Error ? err.message : 'Pool load failed', true))
      .finally(() => setLoading(false));
  }, [params.poolId, showToast]);

  const handleUploadLoanDoc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingDoc(true);
    try {
      const res = await checkoutApi.uploadLoanDoc(file);
      setUploadedDocPath(res.objectPath);
      setUploadedDocName(file.name);
      showToast(`Uploaded ${file.name} securely to Supabase Storage`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', true);
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleConfirmSpot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pool) return;
    setSubmitting(true);
    try {
      if (!pool.isMember) {
        const zone = zones.find((z) => z.id === pool.zoneId);
        const areaLabel = zone ? `${zone.zoneName} (${zone.primaryPincode})` : pool.zoneId;
        await poolsApi.watch(pool.id, areaLabel);
      }
      showToast(`Pool spot confirmed for ${pool.model}! Zero booking token required.`);
      router.push(`/buyer/unlock/${pool.id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Confirmation failed', true);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !pool) {
    return (
      <AppShell>
        <BuyerFlowStepper activeStep={4} poolId={params.poolId} />
        <div className="card">{loading ? 'Loading financing & spot confirmation...' : 'Pool not found.'}</div>
      </AppShell>
    );
  }

  const zone = zones.find((z) => z.id === pool.zoneId);
  const loanPrincipal = Math.round(pool.showroomPrice * (1 - downPaymentPct / 100));
  const estEmi = calcClientEmi(loanPrincipal, 8.65, tenureMonths);

  return (
    <AppShell>
      <BuyerFlowStepper activeStep={4} poolId={pool.id} />

      <form onSubmit={(e) => void handleConfirmSpot(e)} className="grid-split">
        <div className="flex-col gap-5">
          {/* Zero-Token Spot Confirmation */}
          <section className="card">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="pill pill-navy">Verified Group Booking</span>
              <span className="pill pill-emerald">Zero Booking Token</span>
            </div>
            <h1 className="font-display text-2xl font-bold mt-3">Confirm Your Pool Spot</h1>
            <p className="text-sm text-secondary mt-1">
              Join this regional buyer cohort with zero upfront token fee. Pay only directly to the
              winning dealership at delivery.
            </p>

            <div className="card mt-4" style={{ background: 'var(--bg-canvas)' }}>
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3">
                  <div
                    style={{
                      width: 108,
                      height: 68,
                      borderRadius: 10,
                      overflow: 'hidden',
                      border: '1px solid var(--border)',
                      flexShrink: 0,
                    }}
                  >
                    <CarSilhouette model={pool.model} width={108} height={68} />
                  </div>
                  <div>
                    <div className="font-bold">{pool.model}</div>
                    <div className="text-xs text-muted mt-1">
                      {pool.variant} • {zone?.zoneName ?? pool.zoneId}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="text-xs text-muted">Upfront Booking Fee</div>
                  <div className="font-display text-xl font-bold text-emerald tabular">
                    ₹0 (Free)
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Instant Loan Pre-Approval */}
          <section className="card">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h2 className="font-display text-lg font-bold">Instant Loan Pre-Approval Check</h2>
                <p className="text-xs text-secondary mt-1">
                  Optional financing estimate to speed up dealership paperwork once you unlock the deal.
                </p>
              </div>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={loanPreApproved}
                  onChange={(e) => setLoanPreApproved(e.target.checked)}
                />
                Include Pre-Approval
              </label>
            </div>

            {loanPreApproved ? (
              <div className="card card-highlight-emerald mt-4" style={{ padding: 14 }}>
                <div className="flex justify-between items-center gap-3 flex-wrap">
                  <div>
                    <div className="text-xs font-bold text-emerald">ESTIMATED ELIGIBILITY</div>
                    <div className="font-display text-lg font-bold tabular mt-1">
                      Up to {formatInr(loanPrincipal)} @ 8.65% p.a.
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="text-xs text-muted">Est. Monthly EMI</div>
                    <div className="font-display text-lg font-bold text-primary tabular">
                      {formatInr(estEmi)}/mo
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>Down Payment: {downPaymentPct}%</span>
                    <span className="tabular">{tenureMonths} Months</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={60}
                    step={5}
                    value={downPaymentPct}
                    onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                    className="w-full mt-2"
                  />
                  <div className="flex gap-2 flex-wrap mt-2">
                    {[36, 48, 60, 84].map((m) => (
                      <button
                        key={m}
                        type="button"
                        className={`btn btn-sm ${tenureMonths === m ? 'btn-navy' : 'btn-outline'}`}
                        onClick={() => setTenureMonths(m)}
                      >
                        {m}m
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3 flex-wrap mt-4">
                  <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                    <Upload size={14} />
                    {uploadingDoc
                      ? 'Uploading...'
                      : uploadedDocName
                        ? `Uploaded: ${uploadedDocName}`
                        : 'Upload PAN / Income Slip (Optional)'}
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.webp"
                      hidden
                      onChange={(e) => void handleUploadLoanDoc(e)}
                    />
                  </label>
                  {uploadedDocPath ? (
                    <span className="pill pill-emerald">Stored in Supabase</span>
                  ) : null}
                </div>
              </div>
            ) : null}
          </section>
        </div>

        <aside className="card">
          <h2 className="font-display text-lg font-bold">Booking Summary</h2>
          <div className="flex-col gap-3 mt-4">
            <div className="flex justify-between text-sm">
              <span className="text-secondary">Vehicle Pool</span>
              <strong>{pool.model}</strong>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-secondary">Currently Unlocked Savings</span>
              <strong className="text-emerald tabular">{formatInr(pool.unlockedDiscount)}</strong>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-secondary">Target Max Tier Savings</span>
              <strong className="text-primary tabular">{formatInr(pool.maxTierDiscount)}</strong>
            </div>
            <div
              className="flex justify-between text-base font-bold pt-3"
              style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}
            >
              <span>Booking Token Required</span>
              <span className="text-emerald tabular">₹0 (Free)</span>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg w-full mt-5"
            disabled={submitting}
          >
            <CheckCircle2 size={16} />
            {submitting ? 'Confirming Spot...' : 'Confirm Free Spot & View Deal →'}
          </button>
        </aside>
      </form>
    </AppShell>
  );
}
