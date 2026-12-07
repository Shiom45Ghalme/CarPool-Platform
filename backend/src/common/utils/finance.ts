export function calcMonthlyEmi(
  principal: number,
  annualRatePercent: number,
  tenureMonths: number,
): number {
  if (principal <= 0 || tenureMonths <= 0) return 0;
  const monthlyRate = annualRatePercent / 12.0 / 100.0;
  if (monthlyRate <= 0) return Math.round(principal / tenureMonths);
  const factor = Math.pow(1 + monthlyRate, tenureMonths);
  return Math.round((principal * monthlyRate * factor) / (factor - 1));
}

export function formatInrLabel(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export interface PostgresErrorLike {
  code?: string;
  message?: string;
  detail?: string;
  constraint?: string;
}

export function isPostgresErrorLike(err: unknown): err is PostgresErrorLike {
  return typeof err === 'object' && err !== null && 'code' in err;
}
