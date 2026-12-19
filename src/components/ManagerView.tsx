import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import type { BookingRecord, CurrencyCode, Listing, Organization } from '../types';
import { ALL_AMENITIES, REGIONS, formatMoney } from '../config/regions';

interface ManagerViewProps {
  currentUid: string;
  currentName: string;
  currency: CurrencyCode;
  organizations: Organization[];
  listings: Listing[];
  bookings: BookingRecord[];
  onCreateOrg: (org: Organization) => void;
  onCreateListing: (listing: Listing) => void;
  onToggleListingStatus: (listingId: string) => void;
  onManagerBookingAction: (bookingId: string, action: 'confirm' | 'decline', note: string) => void;
}

export function ManagerView({
  currentUid,
  currentName,
  currency,
  organizations,
  listings,
  bookings,
  onCreateOrg,
  onCreateListing,
  onToggleListingStatus,
  onManagerBookingAction,
}: ManagerViewProps) {
  const [tab, setTab] = useState<'inquiries' | 'listings' | 'organizations'>('inquiries');
  const [orgName, setOrgName] = useState('');
  const [orgType, setOrgType] = useState<Organization['type']>('institute');
  const [orgCity, setOrgCity] = useState('Bengaluru');
  const [orgArea, setOrgArea] = useState('Koramangala');
  const [orgDesc, setOrgDesc] = useState('');
  const [orgRef, setOrgRef] = useState('');

  const [title, setTitle] = useState('');
  const [orgId, setOrgId] = useState(organizations[0]?.id || '');
  const [city, setCity] = useState('Bengaluru');
  const [area, setArea] = useState('Koramangala');
  const [monthlyRent, setMonthlyRent] = useState(14000);
  const [deposit, setDeposit] = useState(28000);
  const [seatLockAmount, setSeatLockAmount] = useState(5000);
  const [availableSeats, setAvailableSeats] = useState(2);
  const [occupancyType, setOccupancyType] = useState<Listing['occupancyType']>('Twin Sharing');
  const [availableFrom, setAvailableFrom] = useState('2027-01-15');
  const [amenities, setAmenities] = useState<string[]>(['Wi-Fi', 'Study Desk']);
  const [notice, setNotice] = useState('');

  const handleOrgSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim()) return;
    const now = new Date().toISOString();
    onCreateOrg({
      id: `org-${Date.now()}`,
      ownerUid: currentUid,
      name: orgName.trim(),
      type: orgType,
      city: orgCity,
      area: orgArea.trim() || 'Central',
      region: 'IN',
      description: orgDesc.trim() || 'Submitted organization profile awaiting admin review.',
      verificationStatus: 'pending',
      verificationNote: 'Awaiting admin review of government registration document.',
      registrationRef: orgRef.trim() || `REF-${Date.now().toString().slice(-5)}`,
      isSample: false,
      updatedAt: now,
    });
    setOrgName('');
    setOrgDesc('');
    setOrgRef('');
    setNotice('Organization submitted as Pending Review. It will appear publicly only after Admin approval.');
  };

  const handleListingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const org = organizations.find((o) => o.id === orgId) || organizations[0];
    const now = new Date().toISOString();
    onCreateListing({
      id: `lst-${Date.now()}`,
      ownerUid: currentUid,
      managerName: currentName,
      orgId: org?.id || 'org-general',
      orgName: org?.name || 'General Hub',
      title: title.trim(),
      description: `Managed accommodation listing near ${area}, ${city}. Submitted for review.`,
      city,
      area: area.trim() || 'Central',
      approxAddress: `${area.trim() || 'Central'}, ${city} (approx.)`,
      distanceNote: `Near ${org?.name || city}`,
      region: 'IN',
      currency,
      monthlyRent: Number(monthlyRent),
      deposit: Number(deposit),
      seatLockAmount: Number(seatLockAmount),
      availableSeats: Number(availableSeats),
      occupancyType,
      genderPreference: 'All Welcome',
      availableFrom,
      amenities,
      houseRules: ['No smoking indoors', 'Quiet hours 11 PM – 7 AM'],
      verificationStatus: 'pending',
      status: 'active',
      isSample: false,
      updatedAt: now,
    });
    setTitle('');
    setNotice('Listing created with status Pending Review. Approve it in Admin to make it public.');
  };

  const incomingBookings = bookings;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#181A1F]">
            Institute, broker & manager desk
          </h1>
          <p className="text-sm text-[#5A5F69] mt-1">
            Register organizations (free), manage accommodation listings, and confirm seats so clients can proceed to test-mode payment.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EFECE6] rounded-lg">
          {(
            [
              ['inquiries', 'Inquiries'],
              ['listings', 'Listings'],
              ['organizations', 'Register org'],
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
      </div>

      {notice && (
        <div className="px-4 py-3 rounded-xl bg-[#ECFDF3] border border-[#ABEFC6] text-xs text-[#067647]">
          {notice}
        </div>
      )}

      {tab === 'inquiries' && (
        <div className="bg-white border border-[#E5E3DD] rounded-xl divide-y divide-[#E5E3DD]">
          {incomingBookings.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5A5F69]">
              No booking inquiries yet. Send an inquiry from any listing in Explore to test confirming a seat.
            </div>
          ) : (
            incomingBookings.map((b) => (
              <div key={b.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-xs text-[#5A5F69]">
                    Client: {b.clientName} · Move-in {b.moveInDate} · Status: {b.status}
                  </div>
                  <div className="font-display text-sm font-semibold text-[#181A1F] mt-0.5">
                    {b.listingTitle}
                  </div>
                  <div className="text-xs text-[#5A5F69] font-mono tabular-nums mt-0.5">
                    Seat-lock {formatMoney(b.seatLockAmount, b.currency)}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {(b.status === 'inquiry' || b.status === 'awaiting_manager') && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onManagerBookingAction(
                            b.id,
                            'confirm',
                            'Seat confirmed! You can now review the fee split and complete test-mode seat-lock payment.',
                          )
                        }
                        className="min-h-[40px] px-4 bg-[#1B3B5F] text-white text-xs font-medium rounded-lg hover:bg-[#142C47]"
                      >
                        Confirm seat
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onManagerBookingAction(b.id, 'decline', 'Seat unavailable for selected dates.')
                        }
                        className="min-h-[40px] px-3 border border-[#E5E3DD] text-xs text-[#B42318] rounded-lg"
                      >
                        Decline
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'listings' && (
        <div className="space-y-6">
          <form onSubmit={handleListingSubmit} className="bg-white border border-[#E5E3DD] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-[#181A1F] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#1B3B5F]" />
              Create listing (enters Admin review before public display)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label htmlFor="m-title" className="block text-xs font-medium text-[#5A5F69] mb-1">
                  Listing title
                </label>
                <input
                  id="m-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Sunny Twin Room near Main Gate"
                  className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="m-org" className="block text-xs font-medium text-[#5A5F69] mb-1">
                  Linked organization
                </label>
                <select
                  id="m-org"
                  value={orgId}
                  onChange={(e) => setOrgId(e.target.value)}
                  className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-3 text-sm bg-white"
                >
                  {organizations.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="m-occ" className="block text-xs font-medium text-[#5A5F69] mb-1">
                  Occupancy
                </label>
                <select
                  id="m-occ"
                  value={occupancyType}
                  onChange={(e) => setOccupancyType(e.target.value as Listing['occupancyType'])}
                  className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-3 text-sm bg-white"
                >
                  <option value="Single">Single</option>
                  <option value="Twin Sharing">Twin Sharing</option>
                  <option value="Triple Sharing">Triple Sharing</option>
                  <option value="Private Studio">Private Studio</option>
                </select>
              </div>
              <div>
                <label htmlFor="m-city" className="block text-xs font-medium text-[#5A5F69] mb-1">
                  City
                </label>
                <select
                  id="m-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-3 text-sm bg-white"
                >
                  {REGIONS.IN.cities.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="m-area" className="block text-xs font-medium text-[#5A5F69] mb-1">
                  Area
                </label>
                <input
                  id="m-area"
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="m-date" className="block text-xs font-medium text-[#5A5F69] mb-1">
                  Available from
                </label>
                <input
                  id="m-date"
                  type="date"
                  value={availableFrom}
                  onChange={(e) => setAvailableFrom(e.target.value)}
                  className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="m-rent" className="block text-xs font-medium text-[#5A5F69] mb-1">
                  Monthly rent ({currency})
                </label>
                <input
                  id="m-rent"
                  type="number"
                  value={monthlyRent}
                  onChange={(e) => setMonthlyRent(Number(e.target.value))}
                  className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-3 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="m-dep" className="block text-xs font-medium text-[#5A5F69] mb-1">
                  Deposit ({currency})
                </label>
                <input
                  id="m-dep"
                  type="number"
                  value={deposit}
                  onChange={(e) => setDeposit(Number(e.target.value))}
                  className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-3 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="m-lock" className="block text-xs font-medium text-[#5A5F69] mb-1">
                  Seat-lock amount ({currency})
                </label>
                <input
                  id="m-lock"
                  type="number"
                  value={seatLockAmount}
                  onChange={(e) => setSeatLockAmount(Number(e.target.value))}
                  className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-3 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="m-seats" className="block text-xs font-medium text-[#5A5F69] mb-1">
                  Available seats
                </label>
                <input
                  id="m-seats"
                  type="number"
                  min={1}
                  value={availableSeats}
                  onChange={(e) => setAvailableSeats(Number(e.target.value))}
                  className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-3 text-sm font-mono tabular-nums"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ALL_AMENITIES.slice(0, 8).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() =>
                    setAmenities((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]))
                  }
                  className={`px-2.5 py-1 text-xs rounded border ${
                    amenities.includes(a)
                      ? 'bg-[#1B3B5F] text-white border-[#1B3B5F]'
                      : 'bg-white text-[#5A5F69] border-[#E5E3DD]'
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
            <button
              type="submit"
              className="min-h-[44px] px-5 bg-[#1B3B5F] text-white text-sm font-medium rounded-lg hover:bg-[#142C47]"
            >
              Submit listing for review
            </button>
          </form>

          <div className="bg-white border border-[#E5E3DD] rounded-xl divide-y divide-[#E5E3DD]">
            {listings.map((l) => (
              <div key={l.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-[#181A1F]">{l.title}</div>
                  <div className="text-xs text-[#5A5F69]">
                    {l.city} · {l.verificationStatus} · {l.status} ·{' '}
                    <span className="font-mono tabular-nums">{formatMoney(l.monthlyRent, l.currency)}/mo</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleListingStatus(l.id)}
                  className="text-xs px-3 py-1.5 border border-[#E5E3DD] rounded-lg hover:border-[#1B3B5F]"
                >
                  {l.status === 'active' ? 'Pause' : 'Activate'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'organizations' && (
        <form onSubmit={handleOrgSubmit} className="bg-white border border-[#E5E3DD] rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#181A1F]">
            Register institute, employer, or organization (Free)
          </h2>
          <p className="text-xs text-[#5A5F69]">
            Organizations require official government registration verification before becoming public. Do not paste sensitive raw ID numbers here — enter a demo reference label only.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="org-name" className="block text-xs font-medium text-[#5A5F69] mb-1">
                Organization name
              </label>
              <input
                id="org-name"
                type="text"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="org-type" className="block text-xs font-medium text-[#5A5F69] mb-1">
                Type
              </label>
              <select
                id="org-type"
                value={orgType}
                onChange={(e) => setOrgType(e.target.value as Organization['type'])}
                className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-3 text-sm bg-white"
              >
                <option value="institute">Institute / University</option>
                <option value="employer">Employer</option>
                <option value="organization">Other registered organization</option>
              </select>
            </div>
            <div>
              <label htmlFor="org-city" className="block text-xs font-medium text-[#5A5F69] mb-1">
                City
              </label>
              <select
                id="org-city"
                value={orgCity}
                onChange={(e) => setOrgCity(e.target.value)}
                className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-3 text-sm bg-white"
              >
                {REGIONS.IN.cities.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="org-area" className="block text-xs font-medium text-[#5A5F69] mb-1">
                Area / Campus zone
              </label>
              <input
                id="org-area"
                type="text"
                value={orgArea}
                onChange={(e) => setOrgArea(e.target.value)}
                className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-3 text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="org-ref" className="block text-xs font-medium text-[#5A5F69] mb-1">
              Registration document reference label (demo only — no raw ID numbers)
            </label>
            <input
              id="org-ref"
              type="text"
              value={orgRef}
              onChange={(e) => setOrgRef(e.target.value)}
              placeholder="e.g., DEMO-REG-2026"
              className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="org-desc" className="block text-xs font-medium text-[#5A5F69] mb-1">
              Overview & housing guidance
            </label>
            <textarea
              id="org-desc"
              rows={3}
              value={orgDesc}
              onChange={(e) => setOrgDesc(e.target.value)}
              className="w-full border border-[#E5E3DD] rounded-lg p-3 text-sm"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] px-5 bg-[#1B3B5F] text-white text-sm font-medium rounded-lg hover:bg-[#142C47]"
          >
            Submit for verification review
          </button>
        </form>
      )}
    </div>
  );
}
