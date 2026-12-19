import React, { useState } from 'react';
import type {
  AuditLogEntry,
  BookingRecord,
  Listing,
  Organization,
  OrgVerificationStatus,
  PlatformSettings,
  ReportRecord,
  VerificationRequest,
} from '../types';
import { formatMoney } from '../config/regions';

interface AdminViewProps {
  isAdmin: boolean;
  organizations: Organization[];
  listings: Listing[];
  verifications: VerificationRequest[];
  reports: ReportRecord[];
  bookings: BookingRecord[];
  auditLogs: AuditLogEntry[];
  settings: PlatformSettings;
  onReviewOrg: (orgId: string, status: OrgVerificationStatus, note: string) => void;
  onReviewListing: (listingId: string, status: OrgVerificationStatus) => void;
  onReviewReport: (reportId: string, status: ReportRecord['status']) => void;
  onUpdateSettings: (next: PlatformSettings) => void;
}

export function AdminView({
  isAdmin,
  organizations,
  listings,
  verifications,
  reports,
  bookings,
  auditLogs,
  settings,
  onReviewOrg,
  onReviewListing,
  onReviewReport,
  onUpdateSettings,
}: AdminViewProps) {
  const [tab, setTab] = useState<'reviews' | 'reports' | 'settings' | 'bookings' | 'audit'>('reviews');
  const [draft, setDraft] = useState<PlatformSettings>(settings);
  const [savedNotice, setSavedNotice] = useState('');

  const pendingOrgs = organizations.filter((o) => o.verificationStatus === 'pending').length;
  const pendingListings = listings.filter((l) => l.verificationStatus === 'pending').length;
  const openReports = reports.filter((r) => r.status === 'open').length;
  const heldTotal = bookings
    .filter((b) => b.paymentStatus === 'test_held')
    .reduce((sum, b) => sum + b.totalPaid, 0);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const plat = Math.max(0, Math.min(100, Number(draft.platformSplitPct)));
    const next: PlatformSettings = {
      ...draft,
      bookingFeeRatePct: Math.max(0, Math.min(25, Number(draft.bookingFeeRatePct))),
      platformSplitPct: plat,
      instituteSplitPct: 100 - plat,
      refundWindowHours: Math.max(1, Math.min(720, Number(draft.refundWindowHours))),
      payoutReleaseDelayHours: Math.max(1, Math.min(720, Number(draft.payoutReleaseDelayHours))),
      updatedAt: new Date().toISOString(),
    };
    onUpdateSettings(next);
    setDraft(next);
    setSavedNotice('Payment & policy configuration updated.');
    setTimeout(() => setSavedNotice(''), 2500);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#181A1F]">
          Admin & trust dashboard
        </h1>
        <p className="text-sm text-[#5A5F69] mt-1">
          {isAdmin
            ? 'Signed in as authorized admin. Review organizations, listings, reports, payment configuration, and audit logs.'
            : 'Demo preview mode: changes apply locally in this browser session. Production Firestore admin writes require signing in with an authorized admin account.'}
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 bg-white border border-[#E5E3DD] rounded-xl p-5">
        <div>
          <div className="text-xs text-[#5A5F69]">Pending org reviews</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-[#181A1F] mt-1">
            {pendingOrgs}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#5A5F69]">Pending listings</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-[#181A1F] mt-1">
            {pendingListings}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#5A5F69]">Open safety reports</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-[#181A1F] mt-1">
            {openReports}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#5A5F69]">Test-mode held funds</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-[#181A1F] mt-1">
            {formatMoney(heldTotal, settings.defaultCurrency)}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE6] rounded-lg w-fit">
        {(
          [
            ['reviews', 'Verification queue'],
            ['reports', 'Reports'],
            ['bookings', 'Bookings & payouts'],
            ['settings', 'Payment settings'],
            ['audit', 'Audit logs'],
          ] as const
        ).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-3 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
              tab === k ? 'bg-white text-[#181A1F] shadow-sm' : 'text-[#5A5F69]'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {savedNotice && (
        <div className="px-4 py-2.5 rounded-lg bg-[#ECFDF3] border border-[#ABEFC6] text-xs text-[#067647]">
          {savedNotice}
        </div>
      )}

      {tab === 'reviews' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E5E3DD] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E5E3DD] font-display text-sm font-semibold">
              Organizations verification status
            </div>
            <div className="divide-y divide-[#E5E3DD]">
              {organizations.map((org) => (
                <div key={org.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-[#181A1F]">{org.name}</div>
                    <div className="text-xs text-[#5A5F69]">
                      {org.type} · {org.city} · Ref: {org.registrationRef || 'N/A'} · Status:{' '}
                      <span className="font-medium text-[#181A1F]">{org.verificationStatus}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onReviewOrg(org.id, 'demo_verified', 'Approved via admin demo review.')}
                      className="px-3 py-1.5 text-xs font-medium bg-[#1B3B5F] text-white rounded-md"
                    >
                      Demo verify
                    </button>
                    <button
                      type="button"
                      onClick={() => onReviewOrg(org.id, 'rejected', 'Additional registration details needed.')}
                      className="px-3 py-1.5 text-xs border border-[#E5E3DD] text-[#B42318] rounded-md"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E5E3DD] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E5E3DD] font-display text-sm font-semibold">
              Listings verification status
            </div>
            <div className="divide-y divide-[#E5E3DD]">
              {listings.map((l) => (
                <div key={l.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-[#181A1F]">{l.title}</div>
                    <div className="text-xs text-[#5A5F69]">
                      {l.city} · {l.orgName} · Status:{' '}
                      <span className="font-medium text-[#181A1F]">{l.verificationStatus}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onReviewListing(l.id, 'demo_verified')}
                      className="px-3 py-1.5 text-xs font-medium bg-[#1B3B5F] text-white rounded-md"
                    >
                      Demo verify
                    </button>
                    <button
                      type="button"
                      onClick={() => onReviewListing(l.id, 'rejected')}
                      className="px-3 py-1.5 text-xs border border-[#E5E3DD] text-[#B42318] rounded-md"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {verifications.length > 0 && (
            <div className="bg-white border border-[#E5E3DD] rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E5E3DD] font-display text-sm font-semibold">
                User verification requests (no raw documents stored)
              </div>
              <div className="divide-y divide-[#E5E3DD]">
                {verifications.map((v) => (
                  <div key={v.id} className="p-4 text-xs flex flex-wrap justify-between gap-2">
                    <div>
                      <span className="font-medium text-[#181A1F]">{v.ownerName}</span> ({v.subjectType}) ·{' '}
                      {v.documentTypes.join(' + ')} · Ref: {v.referenceCode}
                    </div>
                    <span className="text-[#24614B] font-medium">
                      {v.status} ({v.isDemo ? 'Demo' : 'Provider'})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'reports' && (
        <div className="bg-white border border-[#E5E3DD] rounded-xl divide-y divide-[#E5E3DD]">
          {reports.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5A5F69]">No reports submitted.</div>
          ) : (
            reports.map((r) => (
              <div key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-[#5A5F69]">
                    {r.targetType} · Reported by {r.reporterName} · Status: {r.status}
                  </div>
                  <div className="text-sm font-medium text-[#181A1F]">{r.targetLabel}</div>
                  <p className="text-xs text-[#5A5F69]">{r.reason}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onReviewReport(r.id, 'resolved')}
                    className="px-3 py-1.5 text-xs bg-[#1B3B5F] text-white rounded-md"
                  >
                    Resolve
                  </button>
                  <button
                    type="button"
                    onClick={() => onReviewReport(r.id, 'dismissed')}
                    className="px-3 py-1.5 text-xs border border-[#E5E3DD] text-[#5A5F69] rounded-md"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'bookings' && (
        <div className="bg-white border border-[#E5E3DD] rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5E3DD] text-[#5A5F69] bg-[#F8F7F4]">
              <tr>
                <th className="py-3 px-4 font-medium">Listing</th>
                <th className="py-3 px-4 font-medium">Client</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Total (Test)</th>
                <th className="py-3 px-4 font-medium text-right">Platform</th>
                <th className="py-3 px-4 font-medium text-right">Institute</th>
                <th className="py-3 px-4 font-medium">Payout</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E3DD]">
              {bookings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#5A5F69]">
                    No bookings recorded yet.
                  </td>
                </tr>
              ) : (
                bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="py-3 px-4 font-medium text-[#181A1F]">{b.listingTitle}</td>
                    <td className="py-3 px-4 text-[#5A5F69]">{b.clientName}</td>
                    <td className="py-3 px-4">{b.status}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatMoney(b.totalPaid || b.seatLockAmount, b.currency)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatMoney(b.platformShare || 0, b.currency)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatMoney(b.instituteShare || 0, b.currency)}
                    </td>
                    <td className="py-3 px-4">{b.payoutStatus}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="bg-white border border-[#E5E3DD] rounded-xl p-6 space-y-5 max-w-2xl">
          <div>
            <h2 className="font-display text-base font-semibold text-[#181A1F]">
              Configurable fee, split & refund policy
            </h2>
            <p className="text-xs text-[#5A5F69] mt-1">
              Changes immediately update booking previews, test-mode receipts, and assistant responses.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cfg-fee" className="block text-xs font-medium text-[#5A5F69] mb-1">
                Booking fee rate (% of seat-lock)
              </label>
              <input
                id="cfg-fee"
                type="number"
                step="0.5"
                min={0}
                max={25}
                value={draft.bookingFeeRatePct}
                onChange={(e) => setDraft({ ...draft, bookingFeeRatePct: Number(e.target.value) })}
                className="w-full min-h-[44px] border border-[#E5E3DD] rounded-lg px-3 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="cfg-plat" className="block text-xs font-medium text-[#5A5F69] mb-1">
                Platform fee split (%) — Institute gets {100 - Number(draft.platformSplitPct || 0)}%
              </label>
              <input
                id="cfg-plat"
                type="number"
                min={0}
                max={100}
                value={draft.platformSplitPct}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    platformSplitPct: Number(e.target.value),
                    instituteSplitPct: 100 - Number(e.target.value),
                  })
                }
                className="w-full min-h-[44px] border border-[#E5E3DD] rounded-lg px-3 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="cfg-ref" className="block text-xs font-medium text-[#5A5F69] mb-1">
                Full refund window (hours)
              </label>
              <input
                id="cfg-ref"
                type="number"
                min={1}
                max={720}
                value={draft.refundWindowHours}
                onChange={(e) => setDraft({ ...draft, refundWindowHours: Number(e.target.value) })}
                className="w-full min-h-[44px] border border-[#E5E3DD] rounded-lg px-3 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="cfg-pay" className="block text-xs font-medium text-[#5A5F69] mb-1">
                Payout release delay (hours)
              </label>
              <input
                id="cfg-pay"
                type="number"
                min={1}
                max={720}
                value={draft.payoutReleaseDelayHours}
                onChange={(e) =>
                  setDraft({ ...draft, payoutReleaseDelayHours: Number(e.target.value) })
                }
                className="w-full min-h-[44px] border border-[#E5E3DD] rounded-lg px-3 text-sm font-mono tabular-nums"
              />
            </div>
          </div>
          <button
            type="submit"
            className="min-h-[44px] px-5 bg-[#1B3B5F] text-white text-sm font-medium rounded-lg hover:bg-[#142C47]"
          >
            Save payment configuration
          </button>
        </form>
      )}

      {tab === 'audit' && (
        <div className="bg-white border border-[#E5E3DD] rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5E3DD] text-[#5A5F69] bg-[#F8F7F4]">
              <tr>
                <th className="py-3 px-4 font-medium">Timestamp</th>
                <th className="py-3 px-4 font-medium">Actor</th>
                <th className="py-3 px-4 font-medium">Action</th>
                <th className="py-3 px-4 font-medium">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E3DD]">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap text-[#5A5F69]">
                    {new Date(log.createdAt).toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">{log.actorLabel}</td>
                  <td className="py-3 px-4 font-mono text-[#1B3B5F] whitespace-nowrap">{log.action}</td>
                  <td className="py-3 px-4 text-[#32363E]">{log.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
