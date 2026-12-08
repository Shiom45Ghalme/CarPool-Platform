'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { BuyerFlowStepper } from '@/components/BuyerFlowStepper';
import { CarSilhouette } from '@/components/CarSilhouette';
import { Modal } from '@/components/Modal';
import { StartPoolModal } from '@/components/StartPoolModal';
import { authApi, poolsApi } from '@/lib/api';
import { formatCountdown, formatInr } from '@/lib/formatters';
import type { CarCatalogItem, CarPool } from '@/lib/types';
import { useCarPool } from '@/context/carpool-context';

export default function BuyerDiscoverPage() {
  const router = useRouter();
  const { user, setUser, currentZone, setSelectedPoolId, setZoneModalOpen, showToast } =
    useCarPool();

  const [pools, setPools] = useState<CarPool[]>([]);
  const [catalog, setCatalog] = useState<CarCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [segment, setSegment] = useState('All');
  const [fuel, setFuel] = useState('All');
  const [budget, setBudget] = useState('All');
  const [onlyCurrentZone, setOnlyCurrentZone] = useState(true);

  const [startPoolOpen, setStartPoolOpen] = useState(false);
  const [dreamOpen, setDreamOpen] = useState(false);
  const [dreamModel, setDreamModel] = useState(user?.dreamCarModel ?? '');
  const [dreamVariant, setDreamVariant] = useState(user?.dreamCarVariant ?? '');
  const [dreamBudget, setDreamBudget] = useState(user?.dreamCarBudget ?? '');
  const [savingDream, setSavingDream] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [allPools, cat] = await Promise.all([poolsApi.list(), poolsApi.catalog()]);
      setPools(allPools);
      setCatalog(cat);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load pools', true);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (dreamOpen) {
      setDreamModel(user?.dreamCarModel ?? '');
      setDreamVariant(user?.dreamCarVariant ?? '');
      setDreamBudget(user?.dreamCarBudget ?? '');
    }
  }, [dreamOpen, user]);

  const zoneId = currentZone?.id;
  const zoneName = currentZone?.zoneName ?? 'Your Zone';
  const zoneCity = currentZone?.city ?? 'City';

  const modelPools = pools.filter((p) => {
    if (p.type !== 'model') return false;
    if (onlyCurrentZone && zoneId && p.zoneId !== zoneId) return false;
    if (segment !== 'All' && p.segment !== segment) return false;
    if (fuel !== 'All' && p.fuel !== fuel) return false;
    if (budget !== 'All' && p.budgetBracket !== budget) return false;
    return true;
  });

  const segmentPoolsInZone = pools.filter(
    (p) => p.type === 'segment' && (!onlyCurrentZone || !zoneId || p.zoneId === zoneId),
  );
  const displaySegmentPools =
    segmentPoolsInZone.length > 0
      ? segmentPoolsInZone
      : pools.filter((p) => p.type === 'segment');

  const saveDream = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dreamModel.trim()) {
      showToast('Enter a car model', true);
      return;
    }
    setSavingDream(true);
    try {
      const updated = await authApi.updateDreamCar({
        model: dreamModel.trim(),
        variant: dreamVariant.trim() || 'Open to Top Variant',
        budget: dreamBudget.trim() || 'Flexible',
        zoneId,
      });
      setUser(updated);
      setDreamOpen(false);
      showToast(`Saved "${updated.dreamCarModel}" as your Dream Car!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save Dream Car', true);
    } finally {
      setSavingDream(false);
    }
  };

  const quickSetDream = async (p: CarPool) => {
    try {
      const updated = await authApi.updateDreamCar({
        model: p.model,
        variant: `${p.variant} (${p.fuel})`,
        budget: formatInr(p.showroomPrice),
        zoneId: p.zoneId,
      });
      setUser(updated);
      showToast(`Saved "${p.model}" as your Dream Car! Visible to Admin.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save Dream Car', true);
    }
  };

  const filterPillBtn = (
    active: boolean,
    label: string,
    onClick: () => void,
  ) => (
    <button
      key={label}
      type="button"
      className={`btn btn-sm ${active ? 'btn-navy' : 'btn-outline'}`}
      onClick={onClick}
    >
      {label}
    </button>
  );

  return (
    <AppShell>
      <BuyerFlowStepper activeStep={2} />

      <div className="flex items-center justify-between gap-4 flex-wrap mb-4">
        <div>
          <h1 className="font-display text-2xl font-bold">
            Active Car Pools in {zoneName}
          </h1>
          <p className="text-sm text-secondary mt-1">
            Join an existing model group to push collective savings higher, pick your Dream Car, or
            start your own pool.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button type="button" className="btn btn-emerald" onClick={() => setDreamOpen(true)}>
            ★ Choose Dream Car
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setZoneModalOpen(true)}
          >
            Switch City / Zone
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setStartPoolOpen(true)}
          >
            + Start a Pool for Your Car
          </button>
        </div>
      </div>

      {/* Ekatra-Inspired How It Works Strip */}
      <div className="grid-3 mb-4">
        <div className="card" style={{ padding: '14px 16px' }}>
          <div className="text-xs font-bold text-primary">01 • PICK MODEL &amp; RTO ZONE</div>
          <div className="text-sm font-semibold mt-1">Browse hyper-local pools in {zoneCity}</div>
          <div className="text-xs text-muted mt-1">Filter by SUV, fuel, or budget—zero spam calls.</div>
        </div>
        <div className="card" style={{ padding: '14px 16px' }}>
          <div className="text-xs font-bold text-primary">02 • POOL WITH LOCAL BUYERS</div>
          <div className="text-sm font-semibold mt-1">Join free with ₹0 booking token</div>
          <div className="text-xs text-muted mt-1">More buyers in your cohort unlock higher fleet tiers.</div>
        </div>
        <div className="card" style={{ padding: '14px 16px' }}>
          <div className="text-xs font-bold text-emerald">03 • DEALERS BID LOWER</div>
          <div className="text-sm font-semibold mt-1">Verified showrooms compete for you</div>
          <div className="text-xs text-muted mt-1">Unlock wholesale discounts, waivers &amp; fast delivery.</div>
        </div>
      </div>

      {/* Dream Car Banner */}
      <div className="card card-highlight-emerald mb-4" style={{ padding: '14px 18px' }}>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <span className="pill pill-emerald">
              {user?.dreamCarModel
                ? `Your Saved Dream Car: ${user.dreamCarModel}`
                : 'No Dream Car Selected Yet'}
            </span>
            <p className="text-xs text-secondary mt-2">
              {user?.dreamCarModel
                ? `Variant: ${user.dreamCarVariant ?? 'Standard'} • Budget: ${user.dreamCarBudget ?? 'Flexible'} • Visible to Admin Control Tower for new pool launches`
                : 'Pick the car you wish to buy next — Admin can launch a dedicated regional pool around your preference.'}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setDreamOpen(true)}
          >
            {user?.dreamCarModel ? 'Change Dream Car' : 'Select Dream Car'}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card mb-5" style={{ padding: '14px 18px' }}>
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-muted">SEGMENT</span>
            {['All', 'Compact SUV', 'Mid-Size SUV', 'Sedan'].map((seg) =>
              filterPillBtn(segment === seg, seg, () => setSegment(seg)),
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-muted">FUEL</span>
            {['All', 'Petrol', 'Diesel', 'EV'].map((f) =>
              filterPillBtn(fuel === f, f, () => setFuel(f)),
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-muted">BUDGET</span>
            {[
              ['All', 'All'],
              ['under-12', 'Under ₹12L'],
              ['12-18', '₹12L–₹18L'],
              ['above-18', '₹18L+'],
            ].map(([val, lbl]) => filterPillBtn(budget === val, lbl, () => setBudget(val)))}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-muted">SCOPE</span>
            {filterPillBtn(
              onlyCurrentZone,
              onlyCurrentZone ? `${zoneCity} Only` : 'All Cities',
              () => setOnlyCurrentZone((v) => !v),
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="card">Loading live car pools from NestJS...</div>
      ) : modelPools.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 32 }}>
          <p className="text-secondary">
            {onlyCurrentZone
              ? `No exact model pools match those filters in ${zoneName}.`
              : 'No exact model pools match those filters across active cities.'}
          </p>
          <div className="flex justify-center gap-2 mt-3 flex-wrap">
            {onlyCurrentZone ? (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setOnlyCurrentZone(false)}
              >
                Show All Cities
              </button>
            ) : null}
            <button
              type="button"
              className="btn btn-navy btn-sm"
              onClick={() => {
                setSegment('All');
                setFuel('All');
                setBudget('All');
                setOnlyCurrentZone(true);
              }}
            >
              Reset Filters
            </button>
          </div>
        </div>
      ) : (
        <div className="grid-3">
          {modelPools.map((p) => {
            const pct =
              p.targetBuyers > 0
                ? Math.min(100, Math.round((p.currentJoined / p.targetBuyers) * 100))
                : 0;
            const isDream = user?.dreamCarModel === p.model;
            return (
              <article
                key={p.id}
                className="card card-hover flex-col justify-between"
                style={{ display: 'flex' }}
              >
                <div>
                  <div className="car-visual">
                    <CarSilhouette model={p.model} color={p.colorHex} />
                    <span className="pill pill-emerald car-visual-badge">
                      Active Pool • {p.currentJoined}/{p.targetBuyers} in {zoneCity}
                    </span>
                    <span className="pill pill-slate car-visual-timer tabular">
                      ⏱ {formatCountdown(p.closesAt)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <span className="pill pill-navy">{p.segment}</span>
                    <span className="text-xs text-muted">{p.fuel}</span>
                  </div>

                  <h3 className="font-display text-lg font-bold mt-2">{p.model}</h3>
                  <div className="text-xs text-muted">{p.variant}</div>
                </div>

                <div>
                  <div
                    className="flex items-center justify-between mt-3"
                    style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}
                  >
                    <div>
                      <div className="text-xs text-muted">Showroom On-Road</div>
                      <div className="font-bold tabular">{formatInr(p.showroomPrice)}</div>
                    </div>
                    <span className="pill pill-emerald tabular">
                      Save up to {formatInr(p.maxTierDiscount)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs mt-3">
                    <span className="font-semibold tabular">
                      {p.currentJoined}/{p.targetBuyers} Buyers Joined
                    </span>
                    <span className="font-bold text-emerald tabular">{pct}%</span>
                  </div>
                  <div className="progress-track mt-1">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>

                  <div className="flex gap-2 mt-4">
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ flex: 1 }}
                      onClick={() => {
                        setSelectedPoolId(p.id);
                        router.push(`/buyer/pool/${p.id}`);
                      }}
                    >
                      View Live Pool →
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${isDream ? 'btn-emerald' : 'btn-outline'}`}
                      onClick={() => void quickSetDream(p)}
                    >
                      {isDream ? '★ Dream' : '☆ Dream'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {displaySegmentPools.map((sp) => (
        <section key={sp.id} className="card card-highlight-emerald mt-6">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div style={{ maxWidth: 680 }}>
              <div className="flex gap-2 flex-wrap">
                <span className="pill pill-emerald">Low-Density Fallback • Segment Pooling</span>
                <span className="pill pill-navy">{zoneName}</span>
              </div>
              <h2 className="font-display text-xl font-bold mt-3">{sp.model}</h2>
              <p className="text-sm text-secondary mt-1">
                Fewer buyers for your exact variant? Pool across brands ({sp.variant}) in {zoneName}{' '}
                to negotiate blanket fleet discounts with multi-brand dealer groups.
              </p>
              <div className="flex gap-4 flex-wrap mt-3 text-sm">
                <strong className="tabular">
                  {sp.currentJoined}/{sp.targetBuyers} Buyers Joined
                </strong>
                <strong className="text-emerald tabular">
                  Save up to {formatInr(sp.maxTierDiscount)}
                </strong>
                <span className="text-muted tabular">⏱ Closes in {formatCountdown(sp.closesAt)}</span>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-emerald btn-lg"
              onClick={() => {
                setSelectedPoolId(sp.id);
                router.push(`/buyer/pool/${sp.id}`);
              }}
            >
              Join Segment Pool →
            </button>
          </div>
        </section>
      ))}

      <Modal open={dreamOpen} title="Choose Your Dream Car" onClose={() => setDreamOpen(false)}>
        <p className="text-sm text-secondary mb-3">
          Pick a popular model or type any custom car you want CarPool to source in your zone.
        </p>
        <div className="text-xs font-bold text-muted mb-2">POPULAR MODELS</div>
        <div className="flex gap-2 flex-wrap mb-4">
          {catalog.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`btn btn-sm ${dreamModel === item.model ? 'btn-emerald' : 'btn-outline'}`}
              onClick={() => {
                setDreamModel(item.model);
                setDreamVariant(`${item.variant} (${item.fuel})`);
                setDreamBudget(formatInr(item.showroomPrice));
              }}
            >
              {item.model}
            </button>
          ))}
        </div>

        <form onSubmit={(e) => void saveDream(e)} className="flex-col gap-3">
          <div>
            <label className="field-label">Dream Car Brand & Model</label>
            <input
              className="input"
              placeholder="e.g. Mahindra Thar ROXX AX7L"
              value={dreamModel}
              onChange={(e) => setDreamModel(e.target.value)}
              required
            />
          </div>
          <div className="grid-2">
            <div>
              <label className="field-label">Preferred Variant / Fuel</label>
              <input
                className="input"
                placeholder="e.g. Diesel AT / EV"
                value={dreamVariant}
                onChange={(e) => setDreamVariant(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">Target Budget</label>
              <input
                className="input"
                placeholder="e.g. ₹14L–₹16L"
                value={dreamBudget}
                onChange={(e) => setDreamBudget(e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-between mt-3">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setDreamOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={savingDream}>
              {savingDream ? 'Saving...' : 'Save Dream Car'}
            </button>
          </div>
        </form>
      </Modal>

      <StartPoolModal
        open={startPoolOpen}
        onClose={() => setStartPoolOpen(false)}
        onCreated={() => void loadData()}
      />
    </AppShell>
  );
}
