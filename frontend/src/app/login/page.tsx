'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Car } from 'lucide-react';
import { authApi } from '@/lib/api';
import type { UserRole } from '@/lib/types';
import { getHomeRouteForRole, useCarPool } from '@/context/carpool-context';

const DEMO_EMAILS: Record<UserRole, string> = {
  buyer: 'rohan.kulkarni@gmail.com',
  dealer: 'fleet@garvetata.in',
  admin: 'admin@carpoolcoop.in',
};

export default function LoginPage() {
  const router = useRouter();
  const { user, authReady, zones, selectedZoneId, setUser, showToast } = useCarPool();

  const [role, setRole] = useState<UserRole>('buyer');
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState(DEMO_EMAILS.buyer);
  const [password, setPassword] = useState('CarPoolDemo@2026');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [dealerName, setDealerName] = useState('');
  const [branch, setBranch] = useState('');
  const [brands, setBrands] = useState('Multi-Brand');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (authReady && user) {
      router.replace(getHomeRouteForRole(user.role));
    }
  }, [authReady, user, router]);

  const handleSelectRole = (nextRole: UserRole) => {
    setRole(nextRole);
    setErrorMsg(null);
    setInfoMsg(null);
    if (nextRole === 'admin' && isSignUp) {
      setIsSignUp(false);
    }
    if (!isSignUp) {
      setEmail(DEMO_EMAILS[nextRole]);
      setPassword('CarPoolDemo@2026');
    } else if (Object.values(DEMO_EMAILS).includes(email)) {
      setEmail('');
      setPassword('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const session = isSignUp
        ? await authApi.signup({
            email,
            password,
            fullName,
            phone,
            role: role === 'dealer' ? 'dealer' : 'buyer',
            defaultZoneId: selectedZoneId,
            dealerName: role === 'dealer' ? dealerName : undefined,
            branch: role === 'dealer' ? branch : undefined,
            brands: role === 'dealer' ? brands : undefined,
          })
        : await authApi.login(email, password);

      if (session.requiresEmailConfirmation || !session.user) {
        setInfoMsg(`Account created! Check ${email} to confirm your email, then sign in.`);
        setIsSignUp(false);
        return;
      }

      setUser(session.user);
      showToast(`Signed in as ${session.user.fullName} (${session.user.role.toUpperCase()})`);
      router.replace(getHomeRouteForRole(session.user.role));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (targetRole: UserRole) => {
    setRole(targetRole);
    setIsSignUp(false);
    setLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const session = await authApi.demoLogin(targetRole);
      if (session.user) {
        setUser(session.user);
        showToast(
          `Signed in as ${session.user.fullName} (${session.user.role.toUpperCase()})`,
        );
        router.replace(getHomeRouteForRole(session.user.role));
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  const cityCount = zones.length > 0 ? new Set(zones.map((z) => z.city)).size : 3;
  const zoneCount = zones.length > 0 ? zones.length : 4;
  const dealerCount =
    zones.length > 0 ? zones.reduce((sum, z) => sum + z.dealersCount, 0) : 59;

  const roleHint =
    role === 'buyer'
      ? {
          title: 'Buyer Portal Access',
          desc: 'Includes Location & Zone Onboarding, Car Discovery + Segment Pools, Live Pool Dashboard, ₹5,000 Token Lock, and Deal Unlock.',
        }
      : role === 'dealer'
        ? {
            title: 'Dealer Portal Access',
            desc: 'View regional buyer pool RFQs, submit competitive fleet bids, manage KYC verification, and fulfill 40-Pt PDI deliveries.',
          }
        : {
            title: 'Admin Full-Platform Access',
            desc: 'Full access to Control Tower, Geo-Pools, RTO Zones, Reverse Auctions, Escrow Ledger, Dealer KYC, PLUS Buyer & Dealer views.',
          };

  return (
    <div className="login-shell">
      <section className="login-hero">
        <div>
          <div className="flex items-center gap-3">
            <span
              className="brand-icon"
              style={{
                background: 'rgba(255,255,255,0.16)',
                border: '1px solid rgba(255,255,255,0.25)',
              }}
            >
              <Car size={20} />
            </span>
            <span className="font-display font-bold text-lg" style={{ color: '#fff' }}>
              CarPool
            </span>
            <span
              className="pill"
              style={{
                background: 'rgba(16,185,129,0.22)',
                color: '#6ee7b7',
                borderColor: 'rgba(110,231,183,0.4)',
              }}
            >
              B2C2B Fleet Co-op
            </span>
          </div>

          <h1
            className="font-display font-bold mt-6"
            style={{ fontSize: 40, lineHeight: 1.15, maxWidth: 520, color: '#fff' }}
          >
            Group up locally. Unlock fleet-level car prices.
          </h1>
          <p className="mt-4 text-base" style={{ color: '#cbd5e1', maxWidth: 500, lineHeight: 1.6 }}>
            A hyper-local automotive marketplace pooling city & RTO-zone buyers into guaranteed
            bulk orders that authorized dealerships bid to win.
          </p>

          <div className="login-hero-stats">
            <div className="hero-stat-box">
              <div className="text-xs" style={{ color: '#94a3b8' }}>
                Avg. Buyer Savings
              </div>
              <div className="font-display text-xl font-bold tabular mt-1" style={{ color: '#6ee7b7' }}>
                ₹58,000+
              </div>
            </div>
            <div className="hero-stat-box">
              <div className="text-xs" style={{ color: '#94a3b8' }}>
                Booking Token Fee
              </div>
              <div className="font-display text-xl font-bold mt-1" style={{ color: '#fff' }}>
                ₹0 • Free Join
              </div>
            </div>
            <div className="hero-stat-box">
              <div className="text-xs" style={{ color: '#94a3b8' }}>
                {cityCount} Cities • {zoneCount} Zones
              </div>
              <div className="font-display text-xl font-bold tabular mt-1" style={{ color: '#fff' }}>
                {dealerCount} Dealers
              </div>
            </div>
          </div>

          <div className="grid-2 mt-5" style={{ gap: 12 }}>
            <div className="car-visual" style={{ height: 128, borderRadius: 12 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/cars/nexon.jpg" alt="Tata Nexon" className="car-photo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <span className="pill pill-emerald car-visual-badge">Tata Nexon • Save ₹60k</span>
            </div>
            <div className="car-visual" style={{ height: 128, borderRadius: 12 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/cars/creta.jpg" alt="Hyundai Creta" className="car-photo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <span className="pill pill-navy car-visual-badge">Hyundai Creta • Save ₹75k</span>
            </div>
          </div>
        </div>

        <div
          className="flex justify-between text-xs"
          style={{
            color: '#94a3b8',
            borderTop: '1px solid rgba(255,255,255,0.12)',
            paddingTop: 18,
          }}
        >
          <span>Zero Dealership Haggling • Instant Loan Pre-Approval</span>
          <span>NestJS + Supabase • 3 Roles</span>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold">
                {isSignUp ? 'Create CarPool Account' : 'Sign in to CarPool'}
              </h2>
              <p className="text-sm text-muted mt-1">
                {isSignUp
                  ? 'Register as a Buyer or Dealership Partner'
                  : 'Select your role to enter the portal'}
              </p>
            </div>
            <span className="pill pill-emerald">NestJS + Supabase</span>
          </div>

          <div className="role-selector">
            <button
              type="button"
              className={`role-tab ${role === 'buyer' ? 'active' : ''}`}
              onClick={() => handleSelectRole('buyer')}
            >
              <span>Normal User</span>
              <small>Car Buyer</small>
            </button>
            <button
              type="button"
              className={`role-tab ${role === 'dealer' ? 'active' : ''}`}
              onClick={() => handleSelectRole('dealer')}
            >
              <span>Dealer</span>
              <small>Bid & Fulfill</small>
            </button>
            <button
              type="button"
              className={`role-tab ${role === 'admin' ? 'active' : ''}`}
              onClick={() => handleSelectRole('admin')}
            >
              <span>Admin</span>
              <small>All Modules</small>
            </button>
          </div>

          {errorMsg ? (
            <div
              className="mb-3 text-sm font-medium text-rose"
              style={{
                background: 'var(--rose-soft)',
                border: '1px solid #fecdd3',
                borderRadius: 8,
                padding: '10px 12px',
              }}
            >
              {errorMsg}
            </div>
          ) : null}

          {infoMsg ? (
            <div
              className="mb-3 text-sm font-medium text-emerald"
              style={{
                background: 'var(--emerald-soft)',
                border: '1px solid #a7f3d0',
                borderRadius: 8,
                padding: '10px 12px',
              }}
            >
              {infoMsg}
            </div>
          ) : null}

          <form onSubmit={(e) => void handleSubmit(e)} className="flex-col gap-3">
            {isSignUp ? (
              <>
                <div>
                  <label className="field-label">Full Name</label>
                  <input
                    className="input"
                    placeholder="e.g. Aarav Deshmukh"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="field-label">Phone</label>
                  <input
                    className="input"
                    placeholder="+91 98230 11223"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                {role === 'dealer' ? (
                  <>
                    <div>
                      <label className="field-label">Dealership Name</label>
                      <input
                        className="input"
                        placeholder="e.g. Sahyadri Motors"
                        value={dealerName}
                        onChange={(e) => setDealerName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="grid-2">
                      <div>
                        <label className="field-label">Branch</label>
                        <input
                          className="input"
                          placeholder="Baner Highway"
                          value={branch}
                          onChange={(e) => setBranch(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="field-label">Brands</label>
                        <input
                          className="input"
                          value={brands}
                          onChange={(e) => setBrands(e.target.value)}
                        />
                      </div>
                    </div>
                  </>
                ) : null}
              </>
            ) : null}

            <div>
              <label className="field-label">Email Address</label>
              <input
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="field-label">Password</label>
              <input
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                required
              />
            </div>

            <div
              className="text-xs text-secondary"
              style={{
                background: 'var(--bg-canvas)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: '10px 12px',
              }}
            >
              <div className="font-bold text-primary">{roleHint.title}</div>
              <div className="mt-1">{roleHint.desc}</div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg w-full mt-1"
              disabled={loading}
            >
              {loading
                ? 'Please wait...'
                : isSignUp
                  ? 'Create Account →'
                  : 'Sign In →'}
            </button>
          </form>

          {role !== 'admin' ? (
            <div className="mt-3" style={{ textAlign: 'center' }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ color: 'var(--primary)' }}
                onClick={() => {
                  const next = !isSignUp;
                  setIsSignUp(next);
                  setErrorMsg(null);
                  setInfoMsg(null);
                  if (!next) handleSelectRole(role);
                  else {
                    setEmail('');
                    setPassword('');
                  }
                }}
              >
                {isSignUp
                  ? 'Already have an account? Sign In'
                  : `New to CarPool? Create a ${role === 'dealer' ? 'Dealer' : 'Buyer'} Account`}
              </button>
            </div>
          ) : null}

          <div
            className="mt-4"
            style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}
          >
            <div className="text-xs font-semibold text-muted mb-2">
              One-Click Role Launch (NestJS JWT + Supabase Demo Accounts)
            </div>
            <div className="flex gap-2 flex-wrap">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={loading}
                onClick={() => void handleDemoLogin('buyer')}
              >
                Login as Buyer
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={loading}
                onClick={() => void handleDemoLogin('dealer')}
              >
                Login as Dealer
              </button>
              <button
                type="button"
                className="btn btn-navy btn-sm"
                disabled={loading}
                onClick={() => void handleDemoLogin('admin')}
              >
                Login as Admin (All Modules)
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
