'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { poolsApi } from '@/lib/api';
import { useCarPool } from '@/context/carpool-context';
import { Modal } from './Modal';

export function StartPoolModal({
  open,
  onClose,
  prefillModel = '',
  prefillVariant = 'Standard Variant',
  prefillZoneId,
  forBuyerId,
  navigateOnCreate = true,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  prefillModel?: string;
  prefillVariant?: string;
  prefillZoneId?: string;
  forBuyerId?: string;
  navigateOnCreate?: boolean;
  onCreated?: () => void;
}) {
  const router = useRouter();
  const { zones, selectedZoneId, setSelectedPoolId, showToast } = useCarPool();

  const [model, setModel] = useState(prefillModel);
  const [variant, setVariant] = useState(prefillVariant);
  const [segment, setSegment] = useState('Mid-Size SUV');
  const [fuel, setFuel] = useState('Petrol');
  const [zoneId, setZoneId] = useState(prefillZoneId ?? selectedZoneId);
  const [showroomPrice, setShowroomPrice] = useState('1520000');
  const [targetBuyers, setTargetBuyers] = useState('8');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setModel(prefillModel);
    setVariant(prefillVariant || 'User-Initiated Variant');
    setZoneId(prefillZoneId ?? selectedZoneId ?? zones[0]?.id ?? 'pune-west');
  }, [open, prefillModel, prefillVariant, prefillZoneId, selectedZoneId, zones]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(showroomPrice);
    const targetNum = Number(targetBuyers);
    if (!model.trim()) {
      showToast('Car brand & model is required', true);
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum < 300000) {
      showToast('Showroom price must be at least ₹3,00,000', true);
      return;
    }

    setSubmitting(true);
    try {
      const created = await poolsApi.create({
        model: model.trim(),
        variant: variant.trim() || 'Standard Variant',
        segment,
        fuel,
        zoneId,
        showroomPrice: Math.round(priceNum),
        targetBuyers: Math.min(25, Math.max(3, Math.round(targetNum || 8))),
        forBuyerId,
      });
      setSelectedPoolId(created.id);
      showToast(`Pool launched for ${created.model}!`);
      onClose();
      onCreated?.();
      if (navigateOnCreate) {
        router.push(`/buyer/pool/${created.id}`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to launch pool', true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} title="Initiate a New Geo-Located Pool" onClose={onClose}>
      <form onSubmit={(e) => void handleSubmit(e)} className="flex-col gap-3">
        <div>
          <label className="field-label">Car Brand & Model</label>
          <input
            className="input"
            placeholder="e.g. Kia Seltos HTX"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="field-label">Variant</label>
          <input
            className="input"
            placeholder="e.g. 1.5L IVT / Turbo AT"
            value={variant}
            onChange={(e) => setVariant(e.target.value)}
          />
        </div>
        <div className="grid-2">
          <div>
            <label className="field-label">Segment</label>
            <select className="select" value={segment} onChange={(e) => setSegment(e.target.value)}>
              <option value="Compact SUV">Compact SUV</option>
              <option value="Mid-Size SUV">Mid-Size SUV</option>
              <option value="Sedan">Sedan</option>
            </select>
          </div>
          <div>
            <label className="field-label">Fuel Type</label>
            <select className="select" value={fuel} onChange={(e) => setFuel(e.target.value)}>
              <option value="Petrol">Petrol</option>
              <option value="Diesel">Diesel</option>
              <option value="EV">EV</option>
            </select>
          </div>
        </div>
        {zones.length > 0 ? (
          <div>
            <label className="field-label">Regional RTO Zone</label>
            <select className="select" value={zoneId} onChange={(e) => setZoneId(e.target.value)}>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.city} — {z.zoneName} ({z.rtoCode})
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <div className="grid-2">
          <div>
            <label className="field-label">Showroom On-Road (₹)</label>
            <input
              type="number"
              className="input"
              value={showroomPrice}
              onChange={(e) => setShowroomPrice(e.target.value)}
              min={300000}
              required
            />
          </div>
          <div>
            <label className="field-label">Target Group Size (3–25)</label>
            <input
              type="number"
              className="input"
              value={targetBuyers}
              onChange={(e) => setTargetBuyers(e.target.value)}
              min={3}
              max={25}
              required
            />
          </div>
        </div>
        <div className="flex justify-between items-center mt-3">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Launching...' : 'Launch Pool →'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
