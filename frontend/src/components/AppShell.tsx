'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Car, MapPin, Menu, X } from 'lucide-react';
import { authApi, poolsApi, auctionsApi } from '@/lib/api';
import { getHomeRouteForRole, useCarPool } from '@/context/carpool-context';
import { ZoneSwitchModal } from './ZoneSwitchModal';

interface NavItem {
  href: string;
  label: string;
  badge?: string | null;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    authReady,
    currentZone,
    selectedPoolId,
    setUser,
    setZoneModalOpen,
    showToast,
  } = useCarPool();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [poolCount, setPoolCount] = useState<number>(6);
  const [weeklyLive, setWeeklyLive] = useState<boolean>(true);
  const [joinedCount, setJoinedCount] = useState<number>(0);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      router.replace('/login');
    }
  }, [authReady, user, router]);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([poolsApi.list(), auctionsApi.getWeekly()])
      .then(([pools, weekly]) => {
        if (!active) return;
        setPoolCount(pools.length);
        setJoinedCount(pools.filter((p) => p.isMember).length);
        setWeeklyLive((weekly.lots?.length ?? 0) > 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user, pathname]);

  if (!authReady || !user) {
    return (
      <div className="login-panel" style={{ minHeight: '100vh' }}>
        <div className="text-sm text-muted">Loading CarPool workspace...</div>
      </div>
    );
  }

  const role = user.role;
  const poolSeg = selectedPoolId ?? 'pool-nexon';

  const buyerItems: NavItem[] = [
    { href: '/buyer/location', label: '1. Location & Zone', badge: currentZone?.rtoCode },
    { href: '/buyer/discover', label: '2. Car Discovery & Pools', badge: String(poolCount) },
    { href: `/buyer/pool/${poolSeg}`, label: '3. Live Group Pool' },
    { href: `/buyer/checkout/${poolSeg}`, label: '4. Token Lock Checkout', badge: '₹5k' },
    { href: `/buyer/unlock/${poolSeg}`, label: '5. Dealer Bid & Unlock', badge: 'Deal' },
    { href: '/buyer/my-pools', label: 'My Joined Pools', badge: String(joinedCount) },
  ];

  const dealerItems: NavItem[] = [
    { href: '/dealer/overview', label: 'Dealer Overview' },
    { href: '/dealer/rfqs', label: 'Live Pool RFQs & Bids', badge: String(poolCount) },
    { href: '/dealer/allocations', label: 'Won Cohorts & Delivery' },
    { href: '/dealer/profile', label: 'Showroom & Zone Setup' },
  ];

  const adminItems: NavItem[] = [
    { href: '/admin/overview', label: 'Control Tower Overview' },
    { href: '/admin/pools', label: 'Geo-Pools & Fallbacks', badge: String(poolCount) },
    { href: '/admin/zones', label: 'Municipal Zones & RTOs' },
    { href: '/admin/bids', label: 'Reverse Auctions & Bids' },
    { href: '/admin/escrow', label: 'Escrow & Loan Pre-Approval' },
    { href: '/admin/users', label: 'Users & Dealer KYC' },
  ];

  const weeklyItems: NavItem[] = [
    { href: '/auctions/weekly', label: 'Weekly Auction', badge: weeklyLive ? 'LIVE' : undefined },
  ];

  const sections =
    role === 'admin'
      ? [
          { title: 'Admin Control Center', items: adminItems },
          { title: 'Auctions', items: weeklyItems },
          { title: 'Buyer Portal Module', items: buyerItems },
          { title: 'Dealer Portal Module', items: dealerItems },
        ]
      : role === 'dealer'
        ? [
            { title: 'Dealer Workspace', items: dealerItems },
            { title: 'Auctions', items: weeklyItems },
          ]
        : [
            { title: 'Car Buyer Flow', items: buyerItems },
            { title: 'Auctions', items: weeklyItems },
          ];

  const roleBadge =
    role === 'admin'
      ? { label: 'ADMIN • ALL MODULES', cls: 'pill-amber' }
      : role === 'dealer'
        ? { label: 'DEALER PORTAL', cls: 'pill-emerald' }
        : { label: 'NORMAL USER (BUYER)', cls: 'pill-navy' };

  const handleSignOut = async () => {
    await authApi.logout();
    setUser(null);
    showToast('Signed out cleanly');
    router.replace('/login');
  };

  const isNavActive = (href: string) => {
    if (pathname === href) return true;
    const base = href.split('/').slice(0, 3).join('/');
    return href.split('/').length > 3 && pathname.startsWith(`${base}/`);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="flex items-center gap-3 flex-wrap" style={{ minWidth: 0 }}>
          <button
            type="button"
            className="btn btn-outline btn-sm mobile-menu-btn"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            aria-label="Toggle Menu"
          >
            {mobileNavOpen ? <X size={16} /> : <Menu size={16} />}
          </button>

          <Link href={getHomeRouteForRole(role)} className="brand-logo">
            <span className="brand-icon">
              <Car size={18} />
            </span>
            <span>CarPool</span>
          </Link>

          <span className={`pill ${roleBadge.cls}`}>{roleBadge.label}</span>

          <button
            type="button"
            className="pill pill-slate"
            style={{ cursor: 'pointer' }}
            onClick={() => setZoneModalOpen(true)}
            title="Switch active RTO zone"
          >
            <MapPin size={13} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {currentZone
                ? `${currentZone.city} • ${currentZone.primaryPincode} (${currentZone.rtoCode})`
                : 'Select RTO Zone'}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {role === 'admin' ? (
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => router.push('/admin/overview')}
              >
                Control Tower
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => router.push('/buyer/discover')}
              >
                Buyer Module
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => router.push('/dealer/rfqs')}
              >
                Dealer Module
              </button>
            </div>
          ) : null}

          <div
            className="flex items-center gap-3"
            style={{ borderLeft: '1px solid var(--border)', paddingLeft: 12 }}
          >
            <div style={{ textAlign: 'right' }}>
              <div className="text-xs font-bold">{user.fullName}</div>
              <div className="text-xs text-muted">{role.toUpperCase()}</div>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => void handleSignOut()}>
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="workspace-body">
        <aside className={`sidebar ${mobileNavOpen ? 'mobile-open' : ''}`}>
          {sections.map((section) => (
            <div key={section.title}>
              <div className="sidebar-section-title">{section.title}</div>
              <nav className="nav-list">
                {section.items.map((item) => {
                  const active = isNavActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`nav-item ${active ? 'active' : ''}`}
                    >
                      <span>{item.label}</span>
                      {item.badge ? (
                        <span
                          className={`pill ${item.badge === 'LIVE' ? 'pill-emerald' : 'pill-slate'}`}
                          style={{ fontSize: 11, padding: '2px 7px' }}
                        >
                          {item.badge}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
              </nav>
            </div>
          ))}
        </aside>

        <main className="main-content">{children}</main>
      </div>

      <ZoneSwitchModal />
    </div>
  );
}
