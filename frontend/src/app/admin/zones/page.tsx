'use client';

import React, { useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { Modal } from '@/components/Modal';
import { zonesApi } from '@/lib/api';
import { formatInr } from '@/lib/formatters';
import type { Zone } from '@/lib/types';
import { useCarPool } from '@/context/carpool-context';

export default function AdminZonesPage() {
  const { zones, refreshZones, showToast } = useCarPool();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Zone | null>(null);
  const [city, setCity] = useState('');
  const [zoneName, setZoneName] = useState('');
  const [rtoCode, setRtoCode] = useState('');
  const [primaryPincode, setPrimaryPincode] = useState('');
  const [coveredPincodes, setCoveredPincodes] = useState('');
  const [avgSavings, setAvgSavings] = useState('52000');
  const [status, setStatus] = useState<'Active' | 'Paused'>('Active');
  const [saving, setSaving] = useState(false);

  const openModal = (existing: Zone | null) => {
    setEditing(existing);
    setCity(existing?.city ?? '');
    setZoneName(existing?.zoneName ?? '');
    setRtoCode(existing?.rtoCode ?? '');
    setPrimaryPincode(existing?.primaryPincode ?? '');
    setCoveredPincodes(existing ? existing.coveredPincodes.join(', ') : '');
    setAvgSavings(String(existing?.avgSavings ?? 52000));
    setStatus(existing?.status ?? 'Active');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const pins = coveredPincodes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (pins.length === 0 && primaryPincode.trim()) pins.push(primaryPincode.trim());

      await zonesApi.upsert({
        id: editing?.id,
        city: city.trim(),
        primaryPincode: primaryPincode.trim(),
        zoneName: zoneName.trim(),
        rtoCode: rtoCode.trim().toUpperCase(),
        coveredPincodes: pins,
        avgSavings: Number(avgSavings),
        status,
      });
      await refreshZones();
      setModalOpen(false);
      showToast(`Saved municipal zone "${zoneName.trim()}".`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="flex items-center justify-between gap-4 flex-wrap mb-5">
        <div>
          <h1 className="font-display text-2xl font-bold">
            Municipal Zones & RTO Aggregation
          </h1>
          <p className="text-sm text-secondary mt-1">
            Group nearby pincodes into uniform RTO registration zones for dealer bidding.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => openModal(null)}>
          + Add Zone
        </button>
      </div>

      <div className="grid-2">
        {zones.map((z) => (
          <div key={z.id} className="card">
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-2">
                <span className="pill pill-navy">RTO {z.rtoCode}</span>
                <span className={`pill ${z.status === 'Active' ? 'pill-emerald' : 'pill-slate'}`}>
                  {z.status}
                </span>
              </div>
              <span className="pill pill-emerald">{z.dealersCount} Dealers</span>
            </div>

            <h2 className="font-display text-lg font-bold mt-3">
              {z.city} — {z.zoneName}
            </h2>
            <div className="text-xs text-muted mt-2">
              Primary PIN: {z.primaryPincode} • Covered: {z.coveredPincodes.join(', ')}
            </div>

            <div className="flex items-center justify-between mt-4">
              <div className="text-sm">
                Avg. Savings: <strong className="text-emerald tabular">{formatInr(z.avgSavings)}</strong>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => openModal(z)}
              >
                Edit Zone
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={modalOpen}
        title={editing ? `Edit Zone: ${editing.zoneName}` : 'Add Municipal RTO Zone'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={(e) => void handleSave(e)} className="flex-col gap-3">
          <div className="grid-2">
            <div>
              <label className="field-label">City</label>
              <input
                className="input"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="field-label">RTO Code</label>
              <input
                className="input"
                value={rtoCode}
                onChange={(e) => setRtoCode(e.target.value)}
                required
              />
            </div>
          </div>
          <div>
            <label className="field-label">Zone Name</label>
            <input
              className="input"
              value={zoneName}
              onChange={(e) => setZoneName(e.target.value)}
              required
            />
          </div>
          <div className="grid-2">
            <div>
              <label className="field-label">Primary Pincode</label>
              <input
                className="input"
                value={primaryPincode}
                onChange={(e) => setPrimaryPincode(e.target.value)}
                pattern="\d{6}"
                required
              />
            </div>
            <div>
              <label className="field-label">Avg. Savings (₹)</label>
              <input
                type="number"
                className="input"
                value={avgSavings}
                onChange={(e) => setAvgSavings(e.target.value)}
                required
              />
            </div>
          </div>
          <div>
            <label className="field-label">Covered Pincodes (comma-separated)</label>
            <input
              className="input"
              value={coveredPincodes}
              onChange={(e) => setCoveredPincodes(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label">Status</label>
            <select
              className="select"
              value={status}
              onChange={(e) => setStatus(e.target.value as 'Active' | 'Paused')}
            >
              <option value="Active">Active</option>
              <option value="Paused">Paused</option>
            </select>
          </div>
          <div className="flex justify-between mt-3">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Zone'}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
