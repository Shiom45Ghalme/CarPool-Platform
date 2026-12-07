'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Modal } from '@/components/Modal';
import { dealerApi } from '@/lib/api';
import type { CarPool, PoolMember } from '@/lib/types';
import { useCarPool } from '@/context/carpool-context';

export default function DealerAllocationsPage() {
  const { showToast } = useCarPool();
  const [pools, setPools] = useState<CarPool[]>([]);
  const [selectedPoolId, setSelectedPoolId] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const [pdiMember, setPdiMember] = useState<PoolMember | null>(null);
  const [pdiStatus, setPdiStatus] = useState<'Pending' | 'PDI Scheduled' | '40-Pt PDI Passed'>(
    '40-Pt PDI Passed',
  );
  const [checklist, setChecklist] = useState<Record<string, boolean>>({
    'Paint & Exterior Finish': true,
    'VIN & Engine Match': true,
    'Electronics & Infotainment': true,
    'Tyres, Battery & Odometer (<50km)': true,
  });
  const [reportPath, setReportPath] = useState<string | undefined>(undefined);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadAllocations = useCallback(async () => {
    setLoading(true);
    try {
      const data = await dealerApi.allocations();
      setPools(data);
      if (data.length > 0 && !selectedPoolId) {
        setSelectedPoolId(data[0].id);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load allocations', true);
    } finally {
      setLoading(false);
    }
  }, [selectedPoolId, showToast]);

  useEffect(() => {
    void loadAllocations();
  }, [loadAllocations]);

  const activePool = pools.find((p) => p.id === selectedPoolId) ?? pools[0];

  const handleUploadReport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !pdiMember) return;
    setUploading(true);
    try {
      const res = await dealerApi.uploadPdiReport(pdiMember.id, file);
      setReportPath(res.objectPath);
      showToast(`Uploaded ${file.name} to Supabase pdi-reports`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', true);
    } finally {
      setUploading(false);
    }
  };

  const handleSavePdi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pdiMember) return;
    setSaving(true);
    try {
      await dealerApi.updateMemberPdi(pdiMember.id, {
        status: pdiStatus,
        checklist,
        reportPath,
      });
      setPdiMember(null);
      await loadAllocations();
      showToast(`Updated PDI status (${pdiStatus}) for ${pdiMember.buyerDisplayName}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'PDI update failed', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="flex items-center justify-between gap-4 flex-wrap mb-5">
        <div>
          <h1 className="font-display text-2xl font-bold">
            Won Cohort Allocations {activePool ? `— ${activePool.model}` : ''}
          </h1>
          <p className="text-sm text-secondary mt-1">
            Manage 40-point Pre-Delivery Inspection (PDI) checklists, certificates, & delivery
            slots.
          </p>
        </div>

        {pools.length > 0 ? (
          <div style={{ minWidth: 280 }}>
            <select
              className="select"
              value={activePool?.id ?? ''}
              onChange={(e) => setSelectedPoolId(e.target.value)}
            >
              {pools.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.model}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      {loading ? (
        <div className="card">Loading won cohorts...</div>
      ) : !activePool ? (
        <div className="card">No won/leading cohort allocations assigned yet.</div>
      ) : (
        <section className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Buyer</th>
                  <th>Area / Pincode</th>
                  <th>Escrow Token</th>
                  <th>Loan Pre-Approval</th>
                  <th>PDI Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {activePool.members.map((m) => (
                  <tr key={m.id}>
                    <td className="font-bold">{m.buyerDisplayName}</td>
                    <td>{m.areaLabel}</td>
                    <td>
                      <span className={`pill ${m.tokenPaid ? 'pill-emerald' : 'pill-slate'}`}>
                        {m.tokenPaid ? '✓ ₹5,000 Locked' : 'Watchlist'}
                      </span>
                    </td>
                    <td>
                      <span className={`pill ${m.loanPreApproved ? 'pill-navy' : 'pill-slate'}`}>
                        {m.loanPreApproved ? 'Pre-Approved' : 'Cash / Self'}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`pill ${
                          m.pdiStatus === '40-Pt PDI Passed' ? 'pill-emerald' : 'pill-amber'
                        }`}
                      >
                        {m.pdiStatus}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setPdiMember(m);
                          setPdiStatus(
                            m.pdiStatus === '40-Pt PDI Passed' || m.pdiStatus === 'PDI Scheduled'
                              ? m.pdiStatus
                              : '40-Pt PDI Passed',
                          );
                          setReportPath(undefined);
                        }}
                      >
                        {m.pdiStatus === '40-Pt PDI Passed' ? 'View / Edit PDI' : 'Run 40-Pt PDI'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <Modal
        open={pdiMember !== null}
        title={pdiMember ? `40-Point PDI Checklist — ${pdiMember.buyerDisplayName}` : 'PDI'}
        onClose={() => setPdiMember(null)}
      >
        {pdiMember ? (
          <form onSubmit={(e) => void handleSavePdi(e)} className="flex-col gap-3">
            <div>
              <label className="field-label">Inspection Status</label>
              <select
                className="select"
                value={pdiStatus}
                onChange={(e) =>
                  setPdiStatus(
                    e.target.value as 'Pending' | 'PDI Scheduled' | '40-Pt PDI Passed',
                  )
                }
              >
                <option value="Pending">Pending</option>
                <option value="PDI Scheduled">PDI Scheduled</option>
                <option value="40-Pt PDI Passed">40-Pt PDI Passed</option>
              </select>
            </div>

            <div className="flex-col gap-2">
              {Object.entries(checklist).map(([item, checked]) => (
                <label key={item} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      setChecklist((prev) => ({ ...prev, [item]: e.target.checked }))
                    }
                  />
                  <span>{item}</span>
                </label>
              ))}
            </div>

            <div className="flex items-center gap-3 flex-wrap mt-2">
              <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={14} />
                {uploading ? 'Uploading...' : 'Upload PDI Report (PDF/Image)'}
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp"
                  hidden
                  onChange={(e) => void handleUploadReport(e)}
                />
              </label>
              {reportPath ? <span className="pill pill-emerald">Stored in Supabase</span> : null}
            </div>

            <div className="flex justify-between mt-3">
              <button type="button" className="btn btn-outline" onClick={() => setPdiMember(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save PDI Record'}
              </button>
            </div>
          </form>
        ) : null}
      </Modal>
    </AppShell>
  );
}
