import { useState } from 'react';
import { Receipt, ShieldCheck } from 'lucide-react';
import type { BookingRecord, BookingStatus, PlatformSettings } from '../types';
import { calculateFeeBreakdown, formatMoney } from '../config/regions';
import type { Translations } from '../i18n/translations';
import { createSeatLockTestPayment, requestSeatLockRefund } from '../services/paymentProvider';

interface BookingsViewProps {
  t: Translations;
  bookings: BookingRecord[];
  settings: PlatformSettings;
  onUpdateBooking: (booking: BookingRecord, auditAction: string, summary: string) => void;
  onExploreListings: () => void;
}

const FLOW_STEPS: BookingStatus[] = [
  'inquiry',
  'awaiting_manager',
  'confirmed',
  'payment_pending',
  'refund_window',
  'completed',
];

export function BookingsView({
  t,
  bookings,
  settings,
  onUpdateBooking,
  onExploreListings,
}: BookingsViewProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [openReceiptId, setOpenReceiptId] = useState<string | null>(null);

  const handlePayTest = async (b: BookingRecord) => {
    setBusyId(b.id);
    setErrorMsg('');
    try {
      const res = await createSeatLockTestPayment({
        bookingId: b.id,
        seatLockAmount: b.seatLockAmount,
        currency: b.currency,
        settings,
      });
      const updated: BookingRecord = {
        ...b,
        status: 'refund_window',
        feeRatePct: res.feeRatePct,
        feeAmount: res.feeAmount,
        platformSplitPct: res.platformSplitPct,
        instituteSplitPct: res.instituteSplitPct,
        platformShare: res.platformShare,
        instituteShare: res.instituteShare,
        totalPaid: res.totalDue,
        paymentMode: 'test_mode',
        paymentStatus: 'test_held',
        refundStatus: 'eligible',
        payoutStatus: 'pending_window',
        paymentIntentId: res.paymentIntentId,
        receiptNumber: res.receiptNumber,
        paidAt: res.paidAt,
        refundWindowEndsAt: res.refundWindowEndsAt,
        messages: [
          ...b.messages,
          {
            id: `sys-${Date.now()}`,
            senderUid: 'system',
            senderName: 'Sahwas Payments (Test Mode)',
            senderRole: 'system',
            text: `Test-mode seat-lock payment recorded (${res.receiptNumber}). Held during ${settings.refundWindowHours}h refund window.`,
            createdAt: res.paidAt,
          },
        ],
        updatedAt: res.paidAt,
      };
      onUpdateBooking(
        updated,
        'payment.test_held',
        `Test-mode payment ${res.receiptNumber} (${formatMoney(res.totalDue, b.currency)}) held for ${b.listingTitle}.`,
      );
      setOpenReceiptId(b.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Test payment failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRefund = async (b: BookingRecord) => {
    if (!b.paymentIntentId || !b.refundWindowEndsAt) return;
    setBusyId(b.id);
    setErrorMsg('');
    try {
      const res = await requestSeatLockRefund({
        bookingId: b.id,
        paymentIntentId: b.paymentIntentId,
        totalPaid: b.totalPaid,
        refundWindowEndsAt: b.refundWindowEndsAt,
      });
      const updated: BookingRecord = {
        ...b,
        status: 'cancelled',
        paymentStatus: 'refunded',
        refundStatus: 'refunded',
        payoutStatus: 'cancelled',
        refundedAt: res.refundedAt,
        messages: [
          ...b.messages,
          {
            id: `sys-${Date.now()}`,
            senderUid: 'system',
            senderName: 'Sahwas Payments (Test Mode)',
            senderRole: 'system',
            text: `Test-mode full refund issued (${res.refundId}). No live bank transfer occurred.`,
            createdAt: res.refundedAt,
          },
        ],
        updatedAt: res.refundedAt,
      };
      onUpdateBooking(
        updated,
        'payment.test_refunded',
        `Test-mode refund ${res.refundId} issued for ${b.listingTitle}.`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Refund window check failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSimulateRelease = (b: BookingRecord) => {
    const now = new Date().toISOString();
    const updated: BookingRecord = {
      ...b,
      status: 'completed',
      paymentStatus: 'released',
      refundStatus: 'expired',
      payoutStatus: 'released',
      payoutReleasedAt: now,
      messages: [
        ...b.messages,
        {
          id: `sys-${Date.now()}`,
          senderUid: 'system',
          senderName: 'Sahwas Payments (Test Mode)',
          senderRole: 'system',
          text: `Refund window closed (simulated). Payout split marked released: ${formatMoney(b.platformShare, b.currency)} platform / ${formatMoney(b.instituteShare, b.currency)} institute.`,
          createdAt: now,
        },
      ],
      updatedAt: now,
    };
    onUpdateBooking(
      updated,
      'payout.test_released',
      `Simulated payout release for ${b.listingTitle} (${b.platformSplitPct}/${b.instituteSplitPct} split).`,
    );
  };

  const handleCancelInquiry = (b: BookingRecord) => {
    const now = new Date().toISOString();
    onUpdateBooking(
      { ...b, status: 'cancelled', payoutStatus: 'cancelled', updatedAt: now },
      'booking.cancelled',
      `Booking inquiry cancelled for ${b.listingTitle}.`,
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#181A1F]">
          {t.bookings.title}
        </h1>
        <p className="text-sm text-[#5A5F69] mt-1">{t.bookings.subtitle}</p>
      </div>

      <div className="px-4 py-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 shrink-0" />
        <span>{t.bookings.testModeBanner}</span>
      </div>

      {errorMsg && (
        <div className="px-4 py-3 rounded-xl bg-[#FEF3F2] border border-[#FECDCA] text-xs text-[#912018]">
          {errorMsg}
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="bg-white border border-[#E5E3DD] rounded-xl p-10 text-center space-y-3">
          <p className="text-sm text-[#5A5F69]">{t.bookings.empty}</p>
          <button
            type="button"
            onClick={onExploreListings}
            className="min-h-[44px] px-5 bg-[#1B3B5F] text-white text-sm font-medium rounded-lg hover:bg-[#142C47]"
          >
            Browse listings
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {bookings.map((b) => {
            const previewSplit = calculateFeeBreakdown(b.seatLockAmount, settings);
            const activeStepIdx = FLOW_STEPS.indexOf(b.status);
            const showFeeSplit = b.status === 'confirmed' || b.status === 'payment_pending';

            return (
              <article
                key={b.id}
                className="bg-white border border-[#E5E3DD] rounded-xl p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E3DD] pb-4">
                  <div>
                    <div className="text-xs text-[#5A5F69]">
                      {b.city} · {b.orgName} · Move-in {b.moveInDate}
                    </div>
                    <h2 className="font-display text-lg font-semibold text-[#181A1F] mt-1">
                      {b.listingTitle}
                    </h2>
                    <div className="text-xs text-[#5A5F69] mt-1">
                      Manager: {b.managerName} · Payment: {b.paymentStatus} · Refund: {b.refundStatus}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-[#1B3B5F]">
                      {t.statuses[b.status] || b.status}
                    </div>
                    <div className="text-xs font-mono tabular-nums text-[#5A5F69] mt-0.5">
                      Seat-lock {formatMoney(b.seatLockAmount, b.currency)}
                    </div>
                  </div>
                </div>

                {/* Clear Booking Status Progression */}
                {b.status !== 'cancelled' && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px]">
                    {FLOW_STEPS.map((st, idx) => {
                      const done = activeStepIdx >= idx;
                      return (
                        <span
                          key={st}
                          className={
                            st === b.status
                              ? 'font-semibold text-[#1B3B5F] underline underline-offset-4'
                              : done
                                ? 'text-[#24614B]'
                                : 'text-[#98A0AB]'
                          }
                        >
                          {idx + 1}. {t.statuses[st]}
                        </span>
                      );
                    })}
                  </div>
                )}

                {/* Transparent Pre-Payment Fee & Split Breakdown */}
                {showFeeSplit && (
                  <div className="p-4 rounded-xl bg-[#F8F7F4] border border-[#E5E3DD] space-y-2.5">
                    <h3 className="font-display text-sm font-semibold text-[#181A1F]">
                      {t.bookings.feeSplitHeading}
                    </h3>
                    <div className="space-y-1.5 text-xs font-mono tabular-nums">
                      <div className="flex justify-between">
                        <span className="font-sans text-[#5A5F69]">Seat-lock booking amount</span>
                        <span>{formatMoney(previewSplit.seatLockAmount, b.currency)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-sans text-[#5A5F69]">
                          Booking fee ({previewSplit.feeRatePct}%)
                        </span>
                        <span>{formatMoney(previewSplit.feeAmount, b.currency)}</span>
                      </div>
                      <div className="flex justify-between text-[#5A5F69] pl-3">
                        <span className="font-sans">
                          Platform share ({previewSplit.platformSplitPct}% of fee)
                        </span>
                        <span>{formatMoney(previewSplit.platformShare, b.currency)}</span>
                      </div>
                      <div className="flex justify-between text-[#5A5F69] pl-3">
                        <span className="font-sans">
                          Institute share ({previewSplit.instituteSplitPct}% of fee)
                        </span>
                        <span>{formatMoney(previewSplit.instituteShare, b.currency)}</span>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-[#E5E3DD] font-semibold text-[#181A1F] text-sm">
                        <span className="font-sans">Total payable (Test Mode)</span>
                        <span>{formatMoney(previewSplit.totalDue, b.currency)}</span>
                      </div>
                    </div>
                    <p className="text-[11px] text-[#5A5F69]">
                      Held until the {settings.refundWindowHours}-hour full refund window closes, then eligible for payout release.
                    </p>
                  </div>
                )}

                {/* Messages */}
                <div className="space-y-2">
                  <div className="text-xs font-medium text-[#181A1F]">Activity thread</div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {b.messages.map((m) => (
                      <div key={m.id} className="text-xs bg-[#F8F7F4] rounded-lg px-3 py-2">
                        <span className="font-medium text-[#181A1F]">{m.senderName}: </span>
                        <span className="text-[#5A5F69]">{m.text}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E5E3DD]">
                  {(b.status === 'confirmed' || b.status === 'payment_pending') && (
                    <button
                      type="button"
                      disabled={busyId === b.id}
                      onClick={() => handlePayTest(b)}
                      className="min-h-[44px] px-5 bg-[#1B3B5F] text-white text-sm font-medium rounded-lg hover:bg-[#142C47] disabled:opacity-50"
                    >
                      {busyId === b.id ? 'Processing test...' : t.bookings.paySeatLock}
                    </button>
                  )}

                  {b.status === 'refund_window' && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => handleRefund(b)}
                        className="min-h-[44px] px-4 border border-[#B42318] text-[#B42318] text-xs font-medium rounded-lg hover:bg-[#FEF3F2]"
                      >
                        {t.bookings.requestRefund}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSimulateRelease(b)}
                        className="min-h-[44px] px-4 border border-[#E5E3DD] text-[#181A1F] text-xs font-medium rounded-lg hover:border-[#1B3B5F]"
                      >
                        {t.bookings.releasePayout}
                      </button>
                    </>
                  )}

                  {(b.status === 'inquiry' || b.status === 'awaiting_manager') && (
                    <button
                      type="button"
                      onClick={() => handleCancelInquiry(b)}
                      className="min-h-[40px] px-4 border border-[#E5E3DD] text-[#5A5F69] text-xs rounded-lg hover:text-[#B42318]"
                    >
                      {t.bookings.cancel}
                    </button>
                  )}

                  {b.receiptNumber && (
                    <button
                      type="button"
                      onClick={() => setOpenReceiptId(openReceiptId === b.id ? null : b.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B3B5F] hover:underline ml-auto"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      {openReceiptId === b.id ? 'Hide receipt' : 'View test receipt'}
                    </button>
                  )}
                </div>

                {openReceiptId === b.id && b.receiptNumber && (
                  <div className="p-4 rounded-xl bg-[#F8F7F4] border border-[#E5E3DD] font-mono tabular-nums text-xs space-y-1">
                    <div className="font-sans font-semibold text-[#181A1F] mb-2">
                      {t.bookings.receiptTitle} · {b.receiptNumber}
                    </div>
                    <div>Mode: TEST MODE (no real charge)</div>
                    <div>Intent ID: {b.paymentIntentId}</div>
                    <div>Seat-lock: {formatMoney(b.seatLockAmount, b.currency)}</div>
                    <div>
                      Fee ({b.feeRatePct}%): {formatMoney(b.feeAmount, b.currency)} (Platform{' '}
                      {formatMoney(b.platformShare, b.currency)} / Institute{' '}
                      {formatMoney(b.instituteShare, b.currency)})
                    </div>
                    <div>Total recorded: {formatMoney(b.totalPaid, b.currency)}</div>
                    <div>Refund deadline: {b.refundWindowEndsAt ? new Date(b.refundWindowEndsAt).toLocaleString('en-IN') : '—'}</div>
                    <div>Payout status: {b.payoutStatus}</div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
