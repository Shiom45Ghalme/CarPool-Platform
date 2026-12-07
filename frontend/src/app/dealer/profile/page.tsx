'use client';

import React, { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { dealerApi } from '@/lib/api';
import type { DealerSummary } from '@/lib/types';
import { useCarPool } from '@/context/carpool-context';

export default function DealerProfilePage() {
  const { zones, showToast } = useCarPool();
  const [dealer, setDealer] = useState<DealerSummary | null>(null);
  const [name, setName] = useState('');
  const [branch, setBranch] = useState('');
  const [address, setAddress] = useState('');
  const [zoneId, setZoneId] = useState('pune-west');
  const [brands, setBrands] = useState('');
  const [fleetManagerName, setFleetManagerName] = useState('');
  const [fleetManagerPhone, setFleetManagerPhone] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    dealerApi
      .profile()
      .then((d) => {
        if (!d) return;
        setDealer(d);
        setName(d.name);
        setBranch(d.branch);
        setAddress(d.address);
        setZoneId(d.zoneId);
        setBrands(d.brands);
        setFleetManagerName(d.fleetManagerName);
        setFleetManagerPhone(d.fleetManagerPhone);
        setGstNumber(d.gstNumber);
      })
      .catch((err) => showToast(err instanceof Error ? err.message : 'Load failed', true));
  }, [showToast]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await dealerApi.updateProfile({
        name,
        branch,
        address,
        zoneId,
        brands,
        fleetManagerName,
        fleetManagerPhone,
        gstNumber,
      });
      setDealer(updated);
      showToast('Dealership profile updated cleanly!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed', true);
    } finally {
      setSaving(false);
    }
  };

  const handleKycUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await dealerApi.uploadKycDoc(file);
      setDealer((prev) => (prev ? { ...prev, kycDocPath: res.objectPath } : prev));
      showToast(`Uploaded KYC document (${file.name}) to Supabase Storage!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'KYC upload failed', true);
    } finally {
      setUploading(false);
    }
  };

  return (
    <AppShell>
      <div className="flex items-center justify-between gap-4 flex-wrap mb-5">
        <div>
          <h1 className="font-display text-2xl font-bold">Showroom Profile & KYC Compliance</h1>
          <p className="text-sm text-secondary mt-1">
            Update delivery hub metadata and upload dealership authorization docs for Admin RBAC
            verification.
          </p>
        </div>
        {dealer ? (
          <span
            className={`pill ${
              dealer.kycStatus === 'Verified'
                ? 'pill-emerald'
                : dealer.kycStatus === 'Rejected'
                  ? 'pill-rose'
                  : 'pill-amber'
            }`}
          >
            KYC: {dealer.kycStatus}
          </span>
        ) : null}
      </div>

      {!dealer ? (
        <div className="card">
          No individual dealership record linked to this Admin login. Open Users & Dealership KYC to
          manage partner accounts.
        </div>
      ) : (
        <form onSubmit={(e) => void handleSave(e)} className="card flex-col gap-3">
          <div className="grid-2">
            <div>
              <label className="field-label">Dealership Legal / Showroom Name</label>
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="field-label">Branch / Hub</label>
              <input className="input" value={branch} onChange={(e) => setBranch(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="field-label">Showroom Address</label>
            <input className="input" value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>

          <div className="grid-2">
            <div>
              <label className="field-label">Operating RTO Zone</label>
              <select
                className="select"
                value={zoneId}
                onChange={(e) => setZoneId(e.target.value)}
              >
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.city} — {z.zoneName} ({z.rtoCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">Authorized OEM Brands</label>
              <input className="input" value={brands} onChange={(e) => setBrands(e.target.value)} />
            </div>
          </div>

          <div className="grid-3">
            <div>
              <label className="field-label">Fleet Manager Name</label>
              <input
                className="input"
                value={fleetManagerName}
                onChange={(e) => setFleetManagerName(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">Fleet Manager Phone</label>
              <input
                className="input"
                value={fleetManagerPhone}
                onChange={(e) => setFleetManagerPhone(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">GSTIN Number</label>
              <input
                className="input"
                value={gstNumber}
                onChange={(e) => setGstNumber(e.target.value)}
              />
            </div>
          </div>

          <div
            className="flex items-center justify-between gap-3 flex-wrap mt-3 pt-4"
            style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}
          >
            <div className="flex items-center gap-3 flex-wrap">
              <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={14} />
                {uploading
                  ? 'Uploading KYC...'
                  : dealer.kycDocPath
                    ? 'Replace KYC / GST Certificate'
                    : 'Upload KYC / GST Certificate'}
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp"
                  hidden
                  onChange={(e) => void handleKycUpload(e)}
                />
              </label>
              {dealer.kycDocPath ? (
                <span className="pill pill-emerald">Document Stored</span>
              ) : null}
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Showroom Settings'}
            </button>
          </div>
        </form>
      )}
    </AppShell>
  );
}
