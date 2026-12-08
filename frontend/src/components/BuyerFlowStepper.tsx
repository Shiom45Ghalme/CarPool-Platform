'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useCarPool } from '@/context/carpool-context';

export function BuyerFlowStepper({
  activeStep,
  poolId,
}: {
  activeStep: 1 | 2 | 3 | 4 | 5;
  poolId?: string | null;
}) {
  const router = useRouter();
  const { selectedPoolId } = useCarPool();
  const pid = poolId ?? selectedPoolId ?? 'pool-nexon';

  const steps: Array<{ step: 1 | 2 | 3 | 4 | 5; label: string; href: string }> = [
    { step: 1, label: '1. Location & Zone', href: '/buyer/location' },
    { step: 2, label: '2. Car Discovery', href: '/buyer/discover' },
    { step: 3, label: '3. Live Group Pool', href: `/buyer/pool/${pid}` },
    { step: 4, label: '4. Financing & Spot', href: `/buyer/checkout/${pid}` },
    { step: 5, label: '5. Dealer Bid & Unlock', href: `/buyer/unlock/${pid}` },
  ];

  return (
    <div className="flow-steps">
      {steps.map((s) => {
        const isActive = s.step === activeStep;
        const isDone = s.step < activeStep;
        return (
          <button
            key={s.step}
            type="button"
            className={`flow-step-btn ${isActive ? 'active' : isDone ? 'done' : ''}`}
            onClick={() => router.push(s.href)}
          >
            <span>{isDone ? `✓ ${s.label}` : s.label}</span>
          </button>
        );
      })}
    </div>
  );
}
