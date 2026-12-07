'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Lock, Upload } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { BuyerFlowStepper } from '@/components/BuyerFlowStepper';
import { checkoutApi, poolsApi } from '@/lib/api';
import { calcClientEmi, formatInr } from '@/lib/formatters';
import type { CarPool } from '@/lib/types';
import { useCarPool } from '@/context/carpool-context';

export default function BuyerCheckoutPage() {
  const params = useParams<{ poolId: string }>();
  const router = useRouter();
  const { user, zones, showToast } = useCarPool();

  const [pool, setPool] = useState<CarPool | null>(null);
  const [loading, setLoading] = useState(true);

  const [loanPreApproved, setLoanPreApproved] = useState(true);
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [tenureMonths, setTenureMonths] = useState(60);
  const [uploadedDocPath, setUploadedDocPath] = useState<string | undefined>(undefined);
  const [uploadedDocName, setUploadedDocName] = useState<string | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'NETBANKING' | 'CARD'>('UPI');
  const [upiId, setUpiId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user && !upiId) {
      const handle = user.email.split('@')[0] || 'buyer';
      setUpiId(`${handle}@okhdfcbank`);
    }
  }, [user, upiId]);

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

  const handleLockToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pool) return;
    setSubmitting(true);
    try {
      const zone = zones.find((z) => z.id === pool.zoneId);
      const areaLabel = zone ? `${zone.zoneName} (${zone.primaryPincode})` : pool.zoneId;
      const res = await checkoutApi.lockToken({
        poolId: pool.id,
        areaLabel,
        paymentMethod,
        upiId: paymentMethod === 'UPI' ? upiId : undefined,
        loanPreApproved,
        downPaymentPct,
        tenureMonths,
        loanDocPath: uploadedDocPath,
      });
      showToast(`Token locked! Escrow Receipt: ${res.receiptCode}`);
      router.push(`/buyer/unlock/${pool.id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Checkout failed', true);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !pool) {
    return (
      <AppShell>
        <BuyerFlowStepper activeStep={4} poolId={params.poolId} />
        <div className="card">{loading ? 'Loading checkout...' : 'Pool not found.'}</div>
      </AppShell>
    );
  }

  const zone = zones.find((z) => z.id === pool.zoneId);
  const loanPrincipal = Math.round(pool.showroomPrice * (1 - downPaymentPct / 100));
  const estEmi = calcClientEmi(loanPrincipal, 8.65, tenureMonths);

  return (
    <AppShell>
      <BuyerFlowStepper activeStep={4} poolId={pool.id} />

      <form onSubmit={(e) => void handleLockToken(e)} className="grid-split">
        <div className="flex-col gap-5">
          {/* Escrow Guarantee */}
          <section className="card">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="pill pill-navy">Verified Commitment • Escrow Protected</span>
              <span className="pill pill-emerald">100% Refundable</span>
            </div>
            <h1 className="font-display text-2xl font-bold mt-3">Lock Your Pool Spot</h1>
            <p className="text-sm text-secondary mt-1">
              A small refundable token prevents last-minute drop-outs so dealers give binding
              wholesale quotes.
            </p>

            <div className="card mt-4" style={{ background: 'var(--bg-canvas)' }}>
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <div className="font-bold">{pool.model}</div>
                  <div className="text-xs text-muted mt-1">
                    {pool.variant} • {zone?.zoneName ?? pool.zoneId}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="text-xs text-muted">Refundable Escrow Token</div>
                  <div className="font-display text-xl font-bold text-primary tabular">
                    {formatInr(pool.tokenAmount)}
                  </div>
                </div>
              </div>
              <div className="text-xs text-emerald mt-3">
                Held in RBI-compliant nodal escrow. Auto-refunded instantly if pool closes below
                target or you reject the winning dealer quote.
              </div>
            </div>
          </section>

          {/* Instant Loan Pre-Approval */}
          <section className="card">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h2 className="font-display text-lg font-bold">Instant Loan Pre-Approval Check</h2>
                <p className="text-xs text-secondary mt-1">
                  Boosts pool credibility with dealers by flagging verified financing capacity.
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

          {/* Payment Method */}
          <section className="card">
            <h2 className="font-display text-lg font-bold mb-3">Select Payment Method</h2>
            <div className="flex gap-2 flex-wrap mb-4">
              {(['UPI', 'NETBANKING', 'CARD'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`btn btn-sm ${paymentMethod === m ? 'btn-navy' : 'btn-outline'}`}
                  onClick={() => setPaymentMethod(m)}
                >
                  {m === 'UPI' ? 'UPI (GPay / PhonePe)' : m === 'NETBANKING' ? 'Net Banking' : 'Card'}
                </button>
              ))}
            </div>

            {paymentMethod === 'UPI' ? (
              <div>
                <label className="field-label">UPI ID</label>
                <input
                  className="input"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="name@okhdfcbank"
                  required
                />
              </div>
            ) : (
              <p className="text-sm text-secondary">
                Protected by CarPool Nodal Escrow via NestJS transaction service.
              </p>
            )}
          </section>
        </div>

        <aside className="card">
          <h2 className="font-display text-lg font-bold">Order Summary</h2>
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
              <span>Payable Now (Escrow)</span>
              <span className="tabular">{formatInr(pool.tokenAmount)}</span>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg w-full mt-5"
            disabled={submitting}
          >
            <Lock size={15} />
            {submitting
              ? 'Locking Escrow Token...'
              : pool.hasLockedToken
                ? 'Update Spot / Continue to Deal →'
                : `Pay ${formatInr(pool.tokenAmount)} & Lock Spot →`}
          </button>
        </aside>
      </form>
    </AppShell>
  );
}
