import { useMemo, useState } from 'react';
import { Building2, MessageSquare, Search } from 'lucide-react';
import type { CurrencyCode, LanguageCode, Listing, Organization, PlatformSettings } from '../types';
import { ALL_AMENITIES, REGIONS, formatMoney } from '../config/regions';
import type { Translations } from '../i18n/translations';
import { HERO_IMAGE } from '../data/sampleData';

interface ExploreViewProps {
  t: Translations;
  language: LanguageCode;
  currency: CurrencyCode;
  organizations: Organization[];
  listings: Listing[];
  selectedOrgId: string;
  onSelectOrg: (orgId: string) => void;
  onOpenListing: (listing: Listing) => void;
  onOpenAssistant: () => void;
  onNavigateRoommates: () => void;
  settings: PlatformSettings;
}

export function ExploreView({
  t,
  language,
  currency,
  organizations,
  listings,
  selectedOrgId,
  onSelectOrg,
  onOpenListing,
  onOpenAssistant,
  onNavigateRoommates,
  settings,
}: ExploreViewProps) {
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('ALL');
  const [maxBudget, setMaxBudget] = useState(30000);
  const [moveInBy, setMoveInBy] = useState('');
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);

  const publicOrgs = useMemo(
    () =>
      organizations.filter(
        (o) => o.verificationStatus === 'verified' || o.verificationStatus === 'demo_verified',
      ),
    [organizations],
  );

  const pendingOrgsCount = organizations.filter((o) => o.verificationStatus === 'pending').length;

  const filteredListings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return listings.filter((l) => {
      if (l.status !== 'active') return false;
      if (l.verificationStatus !== 'verified' && l.verificationStatus !== 'demo_verified') return false;
      if (selectedOrgId && l.orgId !== selectedOrgId) return false;
      if (cityFilter !== 'ALL' && l.city !== cityFilter) return false;
      if (l.monthlyRent > maxBudget) return false;
      if (moveInBy && l.availableFrom > moveInBy) return false;
      if (selectedAmenities.length > 0 && !selectedAmenities.every((a) => l.amenities.includes(a))) {
        return false;
      }
      if (q) {
        const hay = `${l.title} ${l.city} ${l.area} ${l.orgName} ${l.occupancyType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [listings, selectedOrgId, cityFilter, maxBudget, moveInBy, selectedAmenities, search]);

  const toggleAmenity = (amenity: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity],
    );
  };

  const cities = REGIONS.IN.cities.map((c) => c.name);
  const selectedOrg = publicOrgs.find((o) => o.id === selectedOrgId) || null;

  return (
    <div className="space-y-12">
      {/* Balanced 2-column Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-5 py-2">
          <p className="text-xs font-medium text-[#5A5F69] tracking-wide">
            {t.hero.kicker}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold tracking-tight text-[#181A1F] leading-[1.14] text-balance">
            {t.hero.title}
          </h1>
          <p className="text-base text-[#5A5F69] leading-relaxed max-w-xl">
            {t.hero.subtitle}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="#listings-section"
              className="min-h-[44px] inline-flex items-center px-5 py-2.5 bg-[#1B3B5F] text-white text-sm font-medium rounded-lg hover:bg-[#142C47] transition-colors whitespace-nowrap shrink-0"
            >
              {t.hero.ctaPrimary}
            </a>
            <button
              type="button"
              onClick={onNavigateRoommates}
              className="min-h-[44px] inline-flex items-center px-5 py-2.5 bg-white border border-[#E5E3DD] text-[#181A1F] text-sm font-medium rounded-lg hover:border-[#1B3B5F] transition-colors whitespace-nowrap shrink-0"
            >
              {t.hero.ctaSecondary}
            </button>
          </div>
          <p className="text-xs text-[#5A5F69] leading-relaxed pt-1 max-w-lg">
            {t.hero.freeNote}
          </p>
        </div>

        <div className="lg:col-span-6 min-h-[260px] lg:min-h-[380px] rounded-2xl overflow-hidden border border-[#E5E3DD] bg-[#ECEAE3]">
          <img
            src={HERO_IMAGE}
            alt="Sunlit student and intern co-living lounge in Bengaluru"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Quiet Key Policy Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-6 border-y border-[#E5E3DD] py-6">
        <div>
          <div className="font-mono tabular-nums text-xl font-semibold text-[#181A1F]">₹0</div>
          <div className="text-xs text-[#5A5F69] mt-0.5">
            {language === 'hi' ? 'छात्र व संस्थान पंजीकरण शुल्क' : 'Client & institute access'}
          </div>
        </div>
        <div>
          <div className="font-mono tabular-nums text-xl font-semibold text-[#181A1F]">
            {settings.bookingFeeRatePct}%
          </div>
          <div className="text-xs text-[#5A5F69] mt-0.5">
            {language === 'hi'
              ? `सीट-लॉक शुल्क (${settings.platformSplitPct}/${settings.instituteSplitPct} विभाजन)`
              : `Seat-lock fee (${settings.platformSplitPct}/${settings.instituteSplitPct} split)`}
          </div>
        </div>
        <div>
          <div className="font-mono tabular-nums text-xl font-semibold text-[#181A1F]">
            {settings.refundWindowHours}h
          </div>
          <div className="text-xs text-[#5A5F69] mt-0.5">
            {language === 'hi' ? 'पूर्ण रिफ़ंड अवधि' : 'Full refund window'}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="font-mono tabular-nums text-xl font-semibold text-[#181A1F]">
              {publicOrgs.length}
            </div>
            <div className="text-xs text-[#5A5F69] mt-0.5">
              {language === 'hi' ? 'सार्वजनिक नमूना संस्थान' : 'Sample verified hubs'}
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAssistant}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1B3B5F] bg-white border border-[#E5E3DD] rounded-lg hover:border-[#1B3B5F] transition-colors whitespace-nowrap shrink-0"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            {language === 'hi' ? 'सहायक' : 'Ask assistant'}
          </button>
        </div>
      </section>

      {/* Step 1: Select Institute / Employer */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#181A1F]">
              {t.sections.selectOrg}
            </h2>
            <p className="text-sm text-[#5A5F69] mt-1">{t.sections.selectOrgSub}</p>
          </div>
          {selectedOrgId && (
            <button
              type="button"
              onClick={() => onSelectOrg('')}
              className="text-xs font-medium text-[#1B3B5F] hover:underline whitespace-nowrap shrink-0"
            >
              Clear selection ({selectedOrg?.name})
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {publicOrgs.map((org) => {
            const active = selectedOrgId === org.id;
            return (
              <button
                key={org.id}
                type="button"
                onClick={() => onSelectOrg(active ? '' : org.id)}
                className={`text-left p-5 rounded-xl border transition-colors bg-white ${
                  active
                    ? 'border-[#1B3B5F] ring-1 ring-[#1B3B5F]'
                    : 'border-[#E5E3DD] hover:border-[#B6B1A6]'
                }`}
              >
                <div className="text-xs text-[#5A5F69] capitalize">
                  {org.type} · {org.city} · {org.area}
                </div>
                <div className="font-display text-base font-semibold text-[#181A1F] mt-1.5">
                  {org.name}
                </div>
                <p className="text-xs text-[#5A5F69] mt-2 line-clamp-2 leading-relaxed">
                  {org.description}
                </p>
                <div className="text-xs text-[#24614B] font-medium mt-3">
                  {org.verificationStatus === 'verified' ? 'Verified' : 'Demo verified'}
                  {org.isSample ? ' · Sample' : ''}
                </div>
              </button>
            );
          })}
        </div>

        {pendingOrgsCount > 0 && (
          <p className="text-xs text-[#5A5F69]">
            {pendingOrgsCount} pending submission{pendingOrgsCount > 1 ? 's' : ''} hidden from public browse.{' '}
            {t.sections.pendingHiddenNote}
          </p>
        )}
      </section>

      {/* Step 2: Filterable Accommodation Listings */}
      <section id="listings-section" className="space-y-5 scroll-mt-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#181A1F]">
              {t.sections.listingsTitle}
            </h2>
            <p className="text-sm text-[#5A5F69] mt-1">{t.sections.listingsSub}</p>
          </div>
          <button
            type="button"
            onClick={onOpenAssistant}
            className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#1B3B5F] text-white rounded-lg hover:bg-[#142C47] transition-colors whitespace-nowrap shrink-0"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            {language === 'hi' ? 'सहायक से पूछें' : 'Ask about housing'}
          </button>
        </div>

        {/* Filter Bar */}
        <div className="bg-white border border-[#E5E3DD] rounded-xl p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <label htmlFor="listing-search" className="sr-only">
                {t.common.search}
              </label>
              <Search className="w-4 h-4 text-[#767B85] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="listing-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.common.search}
                className="w-full min-h-[44px] pl-9 pr-3 border border-[#E5E3DD] rounded-lg text-sm bg-[#F8F7F4] text-[#181A1F]"
              />
            </div>

            <div>
              <label htmlFor="city-filter" className="sr-only">
                {t.common.city}
              </label>
              <select
                id="city-filter"
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="w-full min-h-[44px] px-3 border border-[#E5E3DD] rounded-lg text-sm bg-[#F8F7F4] text-[#181A1F]"
              >
                <option value="ALL">{t.common.allCities}</option>
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="budget-filter" className="block text-[11px] text-[#5A5F69] mb-1">
                {t.common.budget}:{' '}
                <span className="font-mono tabular-nums text-[#181A1F] font-medium">
                  {formatMoney(maxBudget, currency)}
                </span>
              </label>
              <input
                id="budget-filter"
                type="range"
                min={8000}
                max={35000}
                step={500}
                value={maxBudget}
                onChange={(e) => setMaxBudget(Number(e.target.value))}
                className="w-full accent-[#1B3B5F]"
              />
            </div>

            <div>
              <label htmlFor="movein-filter" className="block text-[11px] text-[#5A5F69] mb-1">
                {t.common.moveIn}
              </label>
              <input
                id="movein-filter"
                type="date"
                value={moveInBy}
                onChange={(e) => setMoveInBy(e.target.value)}
                className="w-full min-h-[38px] px-2.5 border border-[#E5E3DD] rounded-lg text-sm bg-[#F8F7F4] text-[#181A1F]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E5E3DD]">
            <span className="text-xs text-[#5A5F69] mr-1">{t.common.amenities}:</span>
            {ALL_AMENITIES.slice(0, 8).map((amenity) => {
              const active = selectedAmenities.includes(amenity);
              return (
                <button
                  key={amenity}
                  type="button"
                  onClick={() => toggleAmenity(amenity)}
                  className={`px-2.5 py-1.5 text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#1B3B5F] text-white border-[#1B3B5F]'
                      : 'bg-white text-[#5A5F69] border-[#E5E3DD] hover:border-[#1B3B5F] hover:text-[#181A1F]'
                  }`}
                >
                  {amenity}
                </button>
              );
            })}
            {(selectedAmenities.length > 0 || cityFilter !== 'ALL' || search || moveInBy || selectedOrgId) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedAmenities([]);
                  setCityFilter('ALL');
                  setSearch('');
                  setMoveInBy('');
                  setMaxBudget(30000);
                  onSelectOrg('');
                }}
                className="ml-auto text-xs font-medium text-[#1B3B5F] hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>

        {/* Listings Grid */}
        {filteredListings.length === 0 ? (
          <div className="bg-white border border-[#E5E3DD] rounded-xl p-10 text-center space-y-2">
            <p className="font-display text-base font-medium text-[#181A1F]">
              No matching verified listings found
            </p>
            <p className="text-sm text-[#5A5F69]">
              Try increasing your budget filter, clearing amenities, or selecting a different city.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredListings.map((listing) => (
              <article
                key={listing.id}
                className="bg-white border border-[#E5E3DD] rounded-xl overflow-hidden flex flex-col hover:border-[#B6B1A6] transition-colors"
              >
                <div className="aspect-[4/3] w-full bg-[#ECEAE3] overflow-hidden">
                  {listing.imageUrl ? (
                    <img
                      src={listing.imageUrl}
                      alt={listing.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-[#5A5F69] gap-1.5">
                      <Building2 className="w-7 h-7 text-[#1B3B5F]" />
                      <span className="text-xs font-medium text-[#181A1F]">{listing.area}</span>
                      <span className="text-[11px]">{listing.city}</span>
                    </div>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="text-xs text-[#5A5F69]">
                    {listing.city} · {listing.area} · {listing.occupancyType}
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#181A1F] mt-1 leading-snug">
                    {listing.title}
                  </h3>
                  <p className="text-xs text-[#5A5F69] mt-2 line-clamp-2 leading-relaxed">
                    {listing.description}
                  </p>

                  <div className="mt-auto pt-4 space-y-3">
                    <div className="flex items-baseline justify-between gap-2 border-t border-[#E5E3DD] pt-3">
                      <div>
                        <span className="font-mono tabular-nums text-base font-semibold text-[#181A1F]">
                          {formatMoney(listing.monthlyRent, listing.currency)}
                        </span>
                        <span className="text-xs text-[#5A5F69]"> / mo</span>
                      </div>
                      <span className="text-xs text-[#5A5F69] font-mono tabular-nums">
                        {listing.availableSeats} seats left
                      </span>
                    </div>
                    <div className="text-[11px] text-[#5A5F69]">
                      <span className="text-[#24614B] font-medium">
                        {listing.verificationStatus === 'verified' ? 'Verified' : 'Demo verified'}
                      </span>
                      {listing.isSample ? ' · Sample' : ''} · {t.common.updated}{' '}
                      {new Date(listing.updatedAt).toLocaleDateString('en-IN')}
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenListing(listing)}
                      className="w-full min-h-[44px] bg-[#1B3B5F] text-white text-sm font-medium rounded-lg hover:bg-[#142C47] transition-colors"
                    >
                      {language === 'hi' ? 'विवरण देखें और संपर्क करें' : 'View details & inquire'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
