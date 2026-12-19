import type { CurrencyCode, PlatformSettings } from '../types';

export interface TestPaymentIntentInput {
  bookingId: string;
  seatLockAmount: number;
  currency: CurrencyCode;
  settings: PlatformSettings;
}

export interface TestPaymentIntentResult {
  provider: string;
  paymentMode: 'test_mode' | 'live';
  paymentIntentId: string;
  receiptNumber: string;
  seatLockAmount: number;
  feeRatePct: number;
  feeAmount: number;
  platformSplitPct: number;
  instituteSplitPct: number;
  platformShare: number;
  instituteShare: number;
  totalDue: number;
  refundWindowEndsAt: string;
  paidAt: string;
  message: string;
}

export interface TestRefundResult {
  provider: string;
  paymentMode: 'test_mode' | 'live';
  refundId: string;
  refundedAt: string;
  amount: number;
  eligible: boolean;
  message: string;
}

export async function createSeatLockTestPayment(
  input: TestPaymentIntentInput,
): Promise<TestPaymentIntentResult> {
  const res = await fetch('/api/payments/create-intent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Could not create test-mode payment intent.');
  }
  return data;
}

export async function requestSeatLockRefund(input: {
  bookingId: string;
  paymentIntentId: string;
  totalPaid: number;
  refundWindowEndsAt: string;
}): Promise<TestRefundResult> {
  const res = await fetch('/api/payments/refund', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Refund request could not be processed.');
  }
  return data;
}
