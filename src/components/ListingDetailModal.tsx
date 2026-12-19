import React, { useState } from 'react';
import { Building2, Flag, ShieldCheck, X } from 'lucide-react';
import type { LanguageCode, Listing, Organization, PlatformSettings } from '../types';
import { calculateFeeBreakdown, formatMoney } from '../config/regions';
import { ApproxMapCard } from './ApproxMapCard';

interface ListingDetailModalProps {
  listing: Listing | null;
  org: Organization | undefined;
  language: LanguageCode;
  settings: PlatformSettings;
  isSignedIn: boolean;
  onClose: () => void;
  onSendInquiry: (listing: Listing, moveInDate: string, note: string) => void;
  onReportListing: (listing: Listing, reason: string) => void;
}

export function ListingDetailModal({
  listing,
  org,
  language,
  settings,
  isSignedIn,
  onClose,
  onSendInquiry,
  onReportListing,
}: ListingDetailModalProps) {
  const [moveInDate, setMoveInDate] = useState(listing?.availableFrom || '2027-01-10');
  const [note, setNote] = useState('');
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [error, setError] = useState('');

  if (!listing) return null;

  const breakdown = calculateFeeBreakdown(listing.seatLockAmount, settings);

  const handleInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) {
      setError(
        language === 'hi'
          ? 'कृपया ब्रोकर या मैनेजर के लिए एक संक्षिप्त संदेश लिखें।'
          : 'Please include a brief note for the broker or manager.',
      );
      return;
    }
    setError('');
    onSendInquiry(listing, moveInDate || listing.availableFrom, note.trim());
    setNote('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={listing.title}
    >
      <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl border border-[#E5E3DD]">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-5 py-4 bg-white/95 backdrop-blur-sm border-b border-[#E5E3DD]">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-[#181A1F] truncate">
              {listing.title}
            </h2>
            <p className="text-xs text-[#5A5F69] truncate">
              {listing.area}, {listing.city} · {listing.occupancyType} ·{' '}
              {listing.verificationStatus === 'demo_verified'
                ? 'Demo verified'
                : listing.verificationStatus === 'verified'
                  ? 'Verified'
                  : 'Pending review'}
              {listing.isSample ? ' · Sample data' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close listing details"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-[#F3F1EC] text-[#5A5F69]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          <div className="aspect-[16/9] w-full rounded-xl overflow-hidden bg-[#ECEAE3] border border-[#E5E3DD]">
            {listing.imageUrl ? (
              <img
                src={listing.imageUrl}
                alt={listing.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-[#5A5F69] gap-2 p-6 text-center">
                <Building2 className="w-8 h-8 text-[#1B3B5F]" />
                <span className="font-display text-sm font-medium text-[#181A1F]">{listing.title}</span>
                <span className="text-xs">{listing.area}, {listing.city}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-[#E5E3DD]">
            <div>
              <div className="text-xs text-[#5A5F69]">Monthly rent</div>
              <div className="font-mono tabular-nums text-base font-semibold text-[#181A1F] mt-0.5">
                {formatMoney(listing.monthlyRent, listing.currency)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#5A5F69]">Security deposit</div>
              <div className="font-mono tabular-nums text-base font-semibold text-[#181A1F] mt-0.5">
                {formatMoney(listing.deposit, listing.currency)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#5A5F69]">Available seats</div>
              <div className="font-mono tabular-nums text-base font-semibold text-[#181A1F] mt-0.5">
                {listing.availableSeats}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#5A5F69]">Available from</div>
              <div className="font-mono tabular-nums text-base font-semibold text-[#181A1F] mt-0.5">
                {listing.availableFrom}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="font-display text-sm font-semibold text-[#181A1F]">Overview</h3>
            <p className="text-sm text-[#5A5F69] leading-relaxed">{listing.description}</p>
            <p className="text-xs text-[#5A5F69]">
              Manager: <span className="text-[#181A1F] font-medium">{listing.managerName}</span> ·{' '}
              Occupancy preference: {listing.genderPreference} · Last updated:{' '}
              {new Date(listing.updatedAt).toLocaleDateString('en-IN')}
            </p>
          </div>

          <ApproxMapCard
            city={listing.city}
            area={listing.area}
            orgName={org?.name}
            listingX={listing.mapX}
            listingY={listing.mapY}
            orgX={org?.mapX}
            orgY={org?.mapY}
            distanceNote={listing.distanceNote}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#181A1F] mb-2">Amenities</h3>
              <p className="text-sm text-[#5A5F69] leading-relaxed">
                {listing.amenities.join(' · ')}
              </p>
            </div>
            <div>
              <h3 className="font-display text-sm font-semibold text-[#181A1F] mb-2">House rules</h3>
              <ul className="space-y-1 text-sm text-[#5A5F69] list-disc list-inside">
                {listing.houseRules.map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#F8F7F4] border border-[#E5E3DD] space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#181A1F]">
              <ShieldCheck className="w-4 h-4 text-[#24614B]" />
              <span>Seat-lock fee transparency (Test Mode)</span>
            </div>
            <p className="text-xs text-[#5A5F69] leading-relaxed">
              No payment is taken now. After the broker or manager confirms your seat, you can lock it with{' '}
              <span className="font-mono tabular-nums text-[#181A1F]">
                {formatMoney(breakdown.seatLockAmount, listing.currency)}
              </span>{' '}
              plus a configurable {breakdown.feeRatePct}% booking fee (
              <span className="font-mono tabular-nums text-[#181A1F]">
                {formatMoney(breakdown.feeAmount, listing.currency)}
              </span>
              , split {breakdown.platformSplitPct}% platform / {breakdown.instituteSplitPct}% institute). Full refund within{' '}
              {settings.refundWindowHours} hours after test payment.
            </p>
          </div>

          <form onSubmit={handleInquiry} className="space-y-3 pt-4 border-t border-[#E5E3DD]">
            <h3 className="font-display text-sm font-semibold text-[#181A1F]">
              {language === 'hi'
                ? 'ब्रोकर या मैनेजर से संपर्क का अनुरोध करें'
                : 'Request conversation with broker / manager'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="inq-date" className="block text-xs font-medium text-[#5A5F69] mb-1">
                  Preferred move-in
                </label>
                <input
                  id="inq-date"
                  type="date"
                  value={moveInDate}
                  onChange={(e) => setMoveInDate(e.target.value)}
                  className="w-full min-h-[44px] border border-[#E5E3DD] rounded-lg px-3 text-sm bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="inq-note" className="block text-xs font-medium text-[#5A5F69] mb-1">
                  Message to manager
                </label>
                <input
                  id="inq-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Share stay duration, questions about rules, or preferred viewing time"
                  className="w-full min-h-[44px] border border-[#E5E3DD] rounded-lg px-3 text-sm bg-white"
                />
              </div>
            </div>
            {error && <p className="text-xs text-[#B42318]">{error}</p>}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="submit"
                className="min-h-[44px] px-5 bg-[#1B3B5F] text-white text-sm font-medium rounded-lg hover:bg-[#142C47] transition-colors"
              >
                {language === 'hi' ? 'पूछताछ भेजें' : 'Send inquiry'}
              </button>
              <button
                type="button"
                onClick={() => setShowReport((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs text-[#5A5F69] hover:text-[#B42318] min-h-[40px]"
              >
                <Flag className="w-3.5 h-3.5" />
                Report listing
              </button>
            </div>
            {!isSignedIn && (
              <p className="text-[11px] text-[#5A5F69]">
                Preview mode: Inquiries are stored locally for this session until you sign in with Google.
              </p>
            )}
          </form>

          {showReport && (
            <div className="p-4 rounded-xl bg-[#FEF3F2] border border-[#FECDCA] space-y-2.5">
              <label htmlFor="rep-listing" className="block text-xs font-medium text-[#912018]">
                Why are you reporting this listing?
              </label>
              <textarea
                id="rep-listing"
                rows={2}
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Describe misleading details, pricing concerns, or safety issues"
                className="w-full border border-[#FECDCA] rounded-lg p-2.5 text-sm bg-white"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (reportReason.trim().length >= 3) {
                      onReportListing(listing, reportReason.trim());
                      setReportReason('');
                      setShowReport(false);
                    }
                  }}
                  className="px-3 py-2 text-xs font-medium bg-[#B42318] text-white rounded-lg"
                >
                  Submit report
                </button>
                <button
                  type="button"
                  onClick={() => setShowReport(false)}
                  className="px-3 py-2 text-xs text-[#5A5F69]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
