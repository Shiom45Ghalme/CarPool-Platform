'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { Modal } from '@/components/Modal';
import { adminApi } from '@/lib/api';
import { formatInr } from '@/lib/formatters';
import type { EscrowTransaction } from '@/lib/types';
import { useCarPool } from '@/context/carpool-context';

export default function AdminEscrowPage() {
  const { showToast } = useCarPool();
  const [rows, setRows] = useState<EscrowTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmRow, setConfirmRow] = useState<EscrowTransaction | null>(null);
  const [refunding, setRefunding] = useState(false);

  const loadEscrow = useCallback(async () => {
    setLoading(true);
    try {
      const list = await adminApi.escrow();
      setRows(list);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load escrow ledger', true);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadEscrow();
  }, [loadEscrow]);

  const handleConfirmRefund = async () => {
    if (!confirmRow) return;
    setRefunding(true);
    try {
      await adminApi.refundEscrow(confirmRow.id);
      setConfirmRow(null);
      await loadEscrow();
      showToast(`Instant refund triggered for ${confirmRow.receiptCode}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Refund failed', true);
    } finally {
      setRefunding(false);
    }
  };

  return (
    <AppShell>
      <h1 className="font-display text-2xl font-bold">Escrow Tokens & Loan Pre-Approvals</h1>
      <p className="text-sm text-secondary mt-1 mb-5">
        Audit ₹5,000 refundable deposits in nodal escrow and issue instant refunds if needed.
      </p>

      <section className="card">
        {loading ? (
          <div>Loading escrow ledger...</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Escrow ID</th>
                  <th>Buyer</th>
                  <th>Pool</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Loan Pre-Approval</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => {
                  const refunded = e.status.toLowerCase().includes('refunded');
                  return (
                    <tr key={e.id}>
                      <td className="font-bold tabular">{e.receiptCode}</td>
                      <td>{e.buyerName}</td>
                      <td>{e.poolTitle}</td>
                      <td className="font-semibold tabular">{formatInr(e.amount)}</td>
                      <td>{e.paymentMethod}</td>
                      <td>{e.loanPreApprovedLabel}</td>
                      <td>
                        <span className={`pill ${refunded ? 'pill-slate' : 'pill-emerald'}`}>
                          {e.status}
                        </span>
                      </td>
                      <td>
                        {refunded ? (
                          <span className="text-xs text-muted">Completed</span>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setConfirmRow(e)}
                          >
                            Issue Refund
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

      <Modal
        open={confirmRow !== null}
        title="Confirm Instant Escrow Refund"
        maxWidth={440}
        onClose={() => setConfirmRow(null)}
      >
        {confirmRow ? (
          <div>
            <p className="text-sm text-secondary">
              Release <strong className="tabular">{formatInr(confirmRow.amount)}</strong> back to{' '}
              <strong>{confirmRow.buyerName}</strong> ({confirmRow.paymentMethod}) for{' '}
              {confirmRow.poolTitle}?
            </p>
            <div className="flex justify-between mt-5">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setConfirmRow(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-navy"
                disabled={refunding}
                onClick={() => void handleConfirmRefund()}
              >
                {refunding ? 'Refunding...' : 'Issue Refund'}
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </AppShell>
  );
}
