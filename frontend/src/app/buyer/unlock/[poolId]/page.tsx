'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { BuyerFlowStepper } from '@/components/BuyerFlowStepper';
import { Modal } from '@/components/Modal';
import { checkoutApi, poolsApi } from '@/lib/api';
import { formatInr } from '@/lib/formatters';
import type { CarPool, DealBooking } from '@/lib/types';
import { useCarPool } from '@/context/carpool-context';

export default function BuyerUnlockPage() {
  const params = useParams<{ poolId: string }>();
  const { user, zones, showToast } = useCarPool();

  const [pool, setPool] = useState<CarPool | null>(null);
  const [booking, setBooking] = useState<DealBooking | null>(null);
  const [loading, setLoading] = useState(true);

  const [bookingMode, setBookingMode] = useState<'Showroom Pickup' | 'Doorstep Delivery' | null>(
    null,
  );
  const [scheduledDate, setScheduledDate] = useState('2026-12-18');
  const [scheduledSlot, setScheduledSlot] = useState('11:00 AM - 01:00 PM');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [proformaOpen, setProformaOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [p, b] = await Promise.all([
        poolsApi.get(params.poolId),
        checkoutApi.getMyBooking(params.poolId).catch(() => null),
      ]);
      setPool(p);
      setBooking(b);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load deal summary', true);
    } finally {
      setLoading(false);
    }
  }, [params.poolId, showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (user && !phone) setPhone(user.phone || '+91 98230 11223');
  }, [user, phone]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pool || !bookingMode) return;
    setSubmitting(true);
    try {
      const res = await checkoutApi.bookDelivery(pool.id, {
        fulfillmentMode: bookingMode,
        scheduledDate,
        scheduledSlot,
        deliveryAddress: address,
        contactPhone: phone,
      });
      setBooking(res.booking);
      setBookingMode(null);
      showToast(`Fulfillment confirmed! Quote Code: ${res.proformaQuoteCode}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Booking failed', true);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !pool) {
    return (
      <AppShell>
        <BuyerFlowStepper activeStep={5} poolId={params.poolId} />
        <div className="card">{loading ? 'Loading unlocked deal...' : 'Pool not found.'}</div>
      </AppShell>
    );
  }

  const zone = zones.find((z) => z.id === pool.zoneId);
  const winningBid = pool.winningBid;
  const totalSavings = winningBid ? winningBid.totalSavings : pool.unlockedDiscount;
  const finalPrice = Math.max(0, pool.showroomPrice - totalSavings);

  return (
    <AppShell>
      <BuyerFlowStepper activeStep={5} poolId={pool.id} />

      <div className="grid-split">
        <div className="flex-col gap-5">
          <section className="card card-highlight-emerald">
            <span className="pill pill-emerald">
              {winningBid?.status === 'Awarded' ? 'Deal Awarded & Unlocked' : 'Leading Fleet Offer'}
            </span>
            <h1 className="font-display text-2xl font-bold mt-3">
              {pool.model} — Deal Unlocked!
            </h1>
            <p className="text-sm text-secondary mt-1">
              Authorized Dealer: <strong>{winningBid?.dealer?.name ?? 'Authorized Zone Dealership'}</strong>
              {winningBid?.dealer ? ` (${winningBid.dealer.branch})` : ''}
            </p>

            <div className="grid-3 mt-4">
              <div className="card" style={{ padding: 14 }}>
                <div className="text-xs text-muted">Total Group Savings</div>
                <div className="font-display text-xl font-bold text-emerald tabular mt-1">
                  {formatInr(totalSavings)}
                </div>
              </div>
              <div className="card" style={{ padding: 14 }}>
                <div className="text-xs text-muted">Effective On-Road</div>
                <div className="font-display text-xl font-bold tabular mt-1">
                  {formatInr(finalPrice)}
                </div>
              </div>
              <div className="card" style={{ padding: 14 }}>
                <div className="text-xs text-muted">Delivery SLA</div>
                <div className="font-display text-xl font-bold text-primary tabular mt-1">
                  {winningBid?.deliveryDays ?? 10} Days
                </div>
              </div>
            </div>

            {winningBid?.perks.length ? (
              <div className="flex gap-2 flex-wrap mt-4">
                {winningBid.perks.map((perk) => (
                  <span key={perk} className="pill pill-navy">
                    ✓ {perk}
                  </span>
                ))}
              </div>
            ) : null}
          </section>

          <section className="card">
            <h2 className="font-display text-lg font-bold">Fulfillment & Delivery</h2>
            <p className="text-sm text-secondary mt-1">
              Schedule VIP showroom pickup or flatbed doorstep delivery after your 40-Pt PDI pass.
            </p>

            {booking ? (
              <div className="card card-highlight-emerald mt-4" style={{ padding: 14 }}>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="pill pill-emerald">Confirmed: {booking.fulfillmentMode}</span>
                  <strong className="tabular">{booking.proformaQuoteCode}</strong>
                </div>
                <div className="text-sm mt-2">
                  Slot: <strong>{booking.scheduledDate}</strong> ({booking.scheduledSlot})
                </div>
                {booking.deliveryAddress ? (
                  <div className="text-xs text-muted mt-1">Address: {booking.deliveryAddress}</div>
                ) : null}
              </div>
            ) : null}

            <div className="flex gap-3 flex-wrap mt-4">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setBookingMode('Showroom Pickup')}
              >
                Schedule Showroom Visit
              </button>
              <button
                type="button"
                className="btn btn-emerald"
                onClick={() => setBookingMode('Doorstep Delivery')}
              >
                Request Doorstep Delivery
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setProformaOpen(true)}
              >
                View Official Proforma Quote
              </button>
            </div>
          </section>
        </div>

        <aside className="card">
          <h2 className="font-display text-lg font-bold">Dealer Fleet Desk</h2>
          <div className="flex-col gap-3 mt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-secondary">Zone / RTO</span>
              <strong>
                {zone?.zoneName ?? pool.zoneId} ({zone?.rtoCode ?? 'RTO'})
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-secondary">Fleet Manager</span>
              <strong>{winningBid?.dealer?.fleetManagerName ?? 'Assigned Fleet Lead'}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-secondary">Contact</span>
              <strong className="tabular">
                {winningBid?.dealer?.fleetManagerPhone ?? 'Via Proforma'}
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-secondary">Buyer Escrow Status</span>
              <span className={`pill ${pool.hasLockedToken ? 'pill-emerald' : 'pill-slate'}`}>
                {pool.hasLockedToken ? '₹5,000 Locked' : 'Watchlist Only'}
              </span>
            </div>
          </div>
        </aside>
      </div>

      <Modal
        open={bookingMode !== null}
        title={bookingMode ?? 'Schedule Fulfillment'}
        onClose={() => setBookingMode(null)}
      >
        <form onSubmit={(e) => void handleBook(e)} className="flex-col gap-3">
          <div>
            <label className="field-label">Preferred Date</label>
            <input
              type="date"
              className="input"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="field-label">Time Slot</label>
            <select
              className="select"
              value={scheduledSlot}
              onChange={(e) => setScheduledSlot(e.target.value)}
            >
              <option value="11:00 AM - 01:00 PM">11:00 AM - 01:00 PM</option>
              <option value="02:00 PM - 04:00 PM">02:00 PM - 04:00 PM</option>
              <option value="04:30 PM - 06:30 PM">04:30 PM - 06:30 PM</option>
            </select>
          </div>
          {bookingMode === 'Doorstep Delivery' ? (
            <div>
              <label className="field-label">Doorstep Delivery Address</label>
              <input
                className="input"
                placeholder="Flat, Society, Locality, Pincode"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
            </div>
          ) : null}
          <div>
            <label className="field-label">Contact Phone</label>
            <input
              className="input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>
          <div className="flex justify-between mt-3">
            <button type="button" className="btn btn-outline" onClick={() => setBookingMode(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Booking...' : 'Confirm Slot →'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={proformaOpen}
        title="Official CarPool Group Proforma Quote"
        onClose={() => setProformaOpen(false)}
      >
        <div className="flex-col gap-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted">Vehicle</span>
            <strong>
              {pool.model} ({pool.variant})
            </strong>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Showroom On-Road</span>
            <span className="strike tabular">{formatInr(pool.showroomPrice)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Fleet + Handling Savings</span>
            <strong className="text-emerald tabular">-{formatInr(totalSavings)}</strong>
          </div>
          <div
            className="flex justify-between text-base font-bold"
            style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}
          >
            <span>Net Cooperative Offer</span>
            <span className="tabular">{formatInr(finalPrice)}</span>
          </div>
          {booking ? (
            <div className="pill pill-emerald mt-2">Quote Ref: {booking.proformaQuoteCode}</div>
          ) : null}
        </div>
      </Modal>
    </AppShell>
  );
}
