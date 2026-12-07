'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getHomeRouteForRole, useCarPool } from '@/context/carpool-context';

export default function HomePage() {
  const router = useRouter();
  const { user, authReady } = useCarPool();

  useEffect(() => {
    if (!authReady) return;
    if (user) {
      router.replace(getHomeRouteForRole(user.role));
    } else {
      router.replace('/login');
    }
  }, [authReady, user, router]);

  return (
    <div className="login-panel" style={{ minHeight: '100vh' }}>
      <div className="text-sm text-muted">Loading CarPool...</div>
    </div>
  );
}
