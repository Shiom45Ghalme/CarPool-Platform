'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LocateFixed, Search } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { BuyerFlowStepper } from '@/components/BuyerFlowStepper';
import { authApi, zonesApi } from '@/lib/api';
import { formatInr } from '@/lib/formatters';
import { useCarPool } from '@/context/carpool-context';

export default function BuyerLocationPage() {
  const router = useRouter();
  const { zones, currentZone, selectedZoneId, setSelectedZoneId, setUser, showToast } =
    useCarPool();
  const [query, setQuery] = useState('');
  const [detecting, setDetecting] = useState(false);

  useEffect(() => {
    if (currentZone && !query) {
      setQuery(`${currentZone.city} - ${currentZone.primaryPincode}`);
    }
  }, [currentZone, query]);

  const selectZone = async (zoneId: string) => {
    setSelectedZoneId(zoneId);
    const chosen = zones.find((z) => z.id === zoneId);
    if (chosen) {
      setQuery(`${chosen.city} - ${chosen.primaryPincode}`);
      try {
        const updated = await authApi.updateZone(zoneId);
        setUser(updated);
      } catch {
        // Non-blocking
      }
      showToast(`Zone set to ${chosen.zoneName} (RTO ${chosen.rtoCode})`);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    try {
      const { matched } = await zonesApi.match(query);
      if (matched) {
        await selectZone(matched.id);
      } else {
        showToast(
          `No RTO cluster matched "${query}". Pick one of the active regional clusters.`,
          true,
        );
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Zone search failed', true);
    }
  };

  const detectGps = () => {
    if (zones.length === 0) return;
    if (!navigator.geolocation) {
      void selectZone(zones[0].id);
      return;
    }
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDetecting(false);
        const { latitude, longitude } = pos.coords;
        let targetId = 'pune-west';
        if (latitude < 15.0) targetId = 'bengaluru-east';
        else if (longitude < 73.2) targetId = 'mumbai-central';
        const match = zones.find((z) => z.id === targetId) ?? zones[0];
        void selectZone(match.id);
      },
      () => {
        setDetecting(false);
        void selectZone(zones[0].id);
        showToast(
          `Browser location unavailable — defaulted to ${zones[0].city} - ${zones[0].primaryPincode}`,
        );
      },
      { timeout: 6000 },
    );
  };

  return (
    <AppShell>
      <BuyerFlowStepper activeStep={1} />

      <div className="grid-split">
        <section className="card">
          <span className="pill pill-emerald">Step 1 • Hyper-Local Onboarding</span>
          <h1 className="font-display text-2xl font-bold mt-3">
            Where will your new car be registered?
          </h1>
          <p className="text-sm text-secondary mt-2">
            CarPool groups buyers inside the same municipal RTO delivery zone so local authorized
            dealers compete with fleet pricing for your doorstep cluster.
          </p>

          <form onSubmit={(e) => void handleSearch(e)} className="flex gap-2 mt-5 flex-wrap">
            <div style={{ flex: 1, minWidth: 220, position: 'relative' }}>
              <input
                className="input"
                placeholder="Enter pincode or city (e.g. 411036, 400013, 560066)"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-outline">
              <Search size={15} />
              Match Pincode
            </button>
            <button
              type="button"
              className="btn btn-outline"
              disabled={detecting}
              onClick={detectGps}
            >
              <LocateFixed size={15} />
              {detecting ? 'Detecting...' : 'Auto-Detect GPS'}
            </button>
          </form>

          <div className="text-xs font-bold text-muted mt-5 mb-2" style={{ letterSpacing: '0.04em' }}>
            QUICK SELECT ACTIVE REGIONAL CLUSTERS
          </div>
          <div className="flex gap-2 flex-wrap">
            {zones.map((z) => (
              <button
                key={z.id}
                type="button"
                className={`btn btn-sm ${z.id === selectedZoneId ? 'btn-navy' : 'btn-outline'}`}
                onClick={() => void selectZone(z.id)}
              >
                {z.city} • {z.primaryPincode} ({z.rtoCode})
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4 flex-wrap mt-6">
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => router.push('/buyer/discover')}
            >
              Explore Active Pools in {currentZone?.city ?? 'Your City'} →
            </button>
            <span className="text-xs text-muted">Free to browse • No spam calls</span>
          </div>
        </section>

        <section className="card card-highlight-emerald">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="pill pill-navy">Zone Aggregation Active</span>
            <span className="pill pill-emerald">RTO {currentZone?.rtoCode ?? 'MH-12'}</span>
          </div>

          <h2 className="font-display text-xl font-bold mt-3">
            {currentZone?.zoneName ?? 'Select a Zone'}
          </h2>
          <p className="text-sm text-secondary mt-1">
            Nearby pincodes are merged into one wholesale zone so dealers compete on a single
            delivery cluster.
          </p>

          <div className="card mt-4" style={{ padding: 14 }}>
            <div className="text-xs font-bold text-muted mb-2">COVERED PINCODES</div>
            <div className="flex gap-2 flex-wrap">
              {(currentZone?.coveredPincodes ?? []).map((pc) => (
                <span key={pc} className="pill pill-slate tabular">
                  {pc}
                </span>
              ))}
            </div>
          </div>

          <div className="grid-2 mt-4">
            <div className="card" style={{ padding: 14 }}>
              <div className="text-xs text-muted">Verified Dealers Bidding</div>
              <div className="font-display text-xl font-bold text-primary tabular mt-1">
                {currentZone?.dealersCount ?? 0} Showrooms
              </div>
            </div>
            <div className="card" style={{ padding: 14 }}>
              <div className="text-xs text-muted">Avg. Zone Savings</div>
              <div className="font-display text-xl font-bold text-emerald tabular mt-1">
                {formatInr(currentZone?.avgSavings ?? 58000)}
              </div>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
