import React, { useMemo, useState } from 'react';
import { Flag, Lock, ShieldCheck, UserX } from 'lucide-react';
import type {
  ClientStatus,
  ConnectionRequest,
  CurrencyCode,
  LanguageCode,
  LifestylePreferences,
  Organization,
  RoommateProfile,
  RoommateRequirement,
  VerificationStatus,
} from '../types';
import { REGIONS, formatMoney } from '../config/regions';
import type { Translations } from '../i18n/translations';
import { matchTopRoommates } from '../utils/matching';
import { getRequiredDocuments, initiateVerificationRequest } from '../services/verificationProvider';

interface RoommatesViewProps {
  t: Translations;
  language: LanguageCode;
  currentUid: string;
  myProfile: RoommateProfile;
  myRequirement: RoommateRequirement;
  candidates: RoommateProfile[];
  organizations: Organization[];
  connections: ConnectionRequest[];
  blockedUids: Set<string>;
  unmatchedUids: Set<string>;
  currency: CurrencyCode;
  onSaveProfile: (profile: RoommateProfile) => void;
  onSaveRequirement: (req: RoommateRequirement) => void;
  onRequestConnect: (target: RoommateProfile) => void;
  onAcceptConnect: (connectionId: string) => void;
  onUnmatch: (targetUid: string) => void;
  onBlock: (targetUid: string) => void;
  onReportProfile: (target: RoommateProfile, reason: string) => void;
  onVerificationComplete: (status: VerificationStatus, refCode: string, message: string, docTypes: string[]) => void;
}

const DEFAULT_LIFESTYLE: LifestylePreferences = {
  sleepSchedule: 'early_bird',
  cleanliness: 'very_tidy',
  guests: 'occasional',
  smoking: 'no_smoking',
  foodHabit: 'vegetarian',
  pets: 'no_pets',
  noise: 'quiet',
  sharedSpace: 'balanced',
};

export function RoommatesView({
  t,
  language,
  currentUid,
  myProfile,
  myRequirement,
  candidates,
  organizations,
  connections,
  blockedUids,
  unmatchedUids,
  currency,
  onSaveProfile,
  onSaveRequirement,
  onRequestConnect,
  onAcceptConnect,
  onUnmatch,
  onBlock,
  onReportProfile,
  onVerificationComplete,
}: RoommatesViewProps) {
  const [tab, setTab] = useState<'matches' | 'profile' | 'requirements'>('matches');
  const [profileDraft, setProfileDraft] = useState<RoommateProfile>(myProfile);
  const [reqDraft, setReqDraft] = useState<RoommateRequirement>(myRequirement);
  const [reportingUid, setReportingUid] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  const publicOrgs = organizations.filter(
    (o) => o.verificationStatus === 'verified' || o.verificationStatus === 'demo_verified',
  );

  const cities = REGIONS.IN.cities;
  const reqCityAreas = cities.find((c) => c.name === reqDraft.city)?.areas || [];
  const profileCityAreas = cities.find((c) => c.name === profileDraft.city)?.areas || [];

  const matches = useMemo(
    () => matchTopRoommates(myRequirement, candidates, currentUid, blockedUids, unmatchedUids),
    [myRequirement, candidates, currentUid, blockedUids, unmatchedUids],
  );

  const getConnectionFor = (otherUid: string) =>
    connections.find(
      (c) =>
        (c.fromUid === currentUid && c.toUid === otherUid) ||
        (c.fromUid === otherUid && c.toUid === currentUid),
    );

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({ ...profileDraft, updatedAt: new Date().toISOString() });
    setSavedNotice(language === 'hi' ? 'प्रोफ़ाइल सहेजी गई।' : 'Profile saved.');
    setTimeout(() => setSavedNotice(''), 2500);
  };

  const handleReqSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveRequirement({ ...reqDraft, updatedAt: new Date().toISOString() });
    setTab('matches');
    setSavedNotice(
      language === 'hi' ? 'आवश्यकताओं के अनुसार शीर्ष 3 मिलान अपडेट हुए।' : 'Top 3 matches updated from your requirements.',
    );
    setTimeout(() => setSavedNotice(''), 3000);
  };

  const handleDemoVerification = async () => {
    setVerifyBusy(true);
    setVerifyNotice('');
    try {
      const subjectType =
        profileDraft.userStatus === 'student'
          ? 'student'
          : profileDraft.userStatus === 'intern'
            ? 'intern'
            : 'working';
      const docTypes = getRequiredDocuments(subjectType);
      const res = await initiateVerificationRequest({
        ownerUid: currentUid,
        subjectType,
        documentTypes: docTypes,
      });
      setProfileDraft((p) => ({ ...p, verificationStatus: res.status }));
      onVerificationComplete(res.status, res.referenceCode, res.message, docTypes);
      setVerifyNotice(`${res.message} Ref: ${res.referenceCode}`);
    } catch (err) {
      setVerifyNotice(err instanceof Error ? err.message : 'Verification request failed.');
    } finally {
      setVerifyBusy(false);
    }
  };

  const toggleArea = (list: string[], area: string) =>
    list.includes(area) ? list.filter((a) => a !== area) : [...list, area];

  const renderLifestyleSelects = (
    lifestyle: LifestylePreferences,
    onChange: (next: LifestylePreferences) => void,
    prefix: string,
  ) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <div>
        <label htmlFor={`${prefix}-sleep`} className="block text-xs font-medium text-[#5A5F69] mb-1">
          Sleep schedule
        </label>
        <select
          id={`${prefix}-sleep`}
          value={lifestyle.sleepSchedule}
          onChange={(e) => onChange({ ...lifestyle, sleepSchedule: e.target.value as LifestylePreferences['sleepSchedule'] })}
          className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-2.5 text-sm bg-white"
        >
          <option value="early_bird">Early bird</option>
          <option value="moderate">Moderate</option>
          <option value="night_owl">Night owl</option>
        </select>
      </div>
      <div>
        <label htmlFor={`${prefix}-clean`} className="block text-xs font-medium text-[#5A5F69] mb-1">
          Cleanliness
        </label>
        <select
          id={`${prefix}-clean`}
          value={lifestyle.cleanliness}
          onChange={(e) => onChange({ ...lifestyle, cleanliness: e.target.value as LifestylePreferences['cleanliness'] })}
          className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-2.5 text-sm bg-white"
        >
          <option value="very_tidy">Very tidy</option>
          <option value="balanced">Balanced</option>
          <option value="relaxed">Relaxed</option>
        </select>
      </div>
      <div>
        <label htmlFor={`${prefix}-guests`} className="block text-xs font-medium text-[#5A5F69] mb-1">
          Guests
        </label>
        <select
          id={`${prefix}-guests`}
          value={lifestyle.guests}
          onChange={(e) => onChange({ ...lifestyle, guests: e.target.value as LifestylePreferences['guests'] })}
          className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-2.5 text-sm bg-white"
        >
          <option value="no_guests">No guests</option>
          <option value="occasional">Occasional</option>
          <option value="frequent">Frequent</option>
        </select>
      </div>
      <div>
        <label htmlFor={`${prefix}-smoke`} className="block text-xs font-medium text-[#5A5F69] mb-1">
          Smoking
        </label>
        <select
          id={`${prefix}-smoke`}
          value={lifestyle.smoking}
          onChange={(e) => onChange({ ...lifestyle, smoking: e.target.value as LifestylePreferences['smoking'] })}
          className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-2.5 text-sm bg-white"
        >
          <option value="no_smoking">No smoking</option>
          <option value="outside_only">Outside only</option>
          <option value="smoker">Smoker</option>
        </select>
      </div>
      <div>
        <label htmlFor={`${prefix}-food`} className="block text-xs font-medium text-[#5A5F69] mb-1">
          Food habits
        </label>
        <select
          id={`${prefix}-food`}
          value={lifestyle.foodHabit}
          onChange={(e) => onChange({ ...lifestyle, foodHabit: e.target.value as LifestylePreferences['foodHabit'] })}
          className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-2.5 text-sm bg-white"
        >
          <option value="vegetarian">Vegetarian</option>
          <option value="eggetarian">Eggetarian</option>
          <option value="non_vegetarian">Non-vegetarian</option>
          <option value="vegan">Vegan</option>
        </select>
      </div>
      <div>
        <label htmlFor={`${prefix}-pets`} className="block text-xs font-medium text-[#5A5F69] mb-1">
          Pets
        </label>
        <select
          id={`${prefix}-pets`}
          value={lifestyle.pets}
          onChange={(e) => onChange({ ...lifestyle, pets: e.target.value as LifestylePreferences['pets'] })}
          className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-2.5 text-sm bg-white"
        >
          <option value="no_pets">No pets</option>
          <option value="pet_friendly">Pet friendly</option>
          <option value="has_pet">Has pet</option>
        </select>
      </div>
      <div>
        <label htmlFor={`${prefix}-noise`} className="block text-xs font-medium text-[#5A5F69] mb-1">
          Noise level
        </label>
        <select
          id={`${prefix}-noise`}
          value={lifestyle.noise}
          onChange={(e) => onChange({ ...lifestyle, noise: e.target.value as LifestylePreferences['noise'] })}
          className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-2.5 text-sm bg-white"
        >
          <option value="quiet">Quiet</option>
          <option value="moderate">Moderate</option>
          <option value="lively">Lively</option>
        </select>
      </div>
      <div>
        <label htmlFor={`${prefix}-shared`} className="block text-xs font-medium text-[#5A5F69] mb-1">
          Shared spaces
        </label>
        <select
          id={`${prefix}-shared`}
          value={lifestyle.sharedSpace}
          onChange={(e) => onChange({ ...lifestyle, sharedSpace: e.target.value as LifestylePreferences['sharedSpace'] })}
          className="w-full min-h-[42px] border border-[#E5E3DD] rounded-lg px-2.5 text-sm bg-white"
        >
          <option value="separate">Mostly separate</option>
          <option value="balanced">Balanced</option>
          <option value="social">Social</option>
        </select>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#181A1F]">
            {t.roommates.title}
          </h1>
          <p className="text-sm text-[#5A5F69] mt-1 max-w-2xl">{t.roommates.subtitle}</p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EFECE6] rounded-lg">
          {(
            [
              ['matches', t.roommates.matchesTab],
              ['requirements', t.roommates.requirementsTab],
              ['profile', t.roommates.profileTab],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                tab === key ? 'bg-white text-[#181A1F] shadow-sm' : 'text-[#5A5F69] hover:text-[#181A1F]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {savedNotice && (
        <div className="px-4 py-2.5 rounded-lg bg-[#ECFDF3] border border-[#ABEFC6] text-xs font-medium text-[#067647]">
          {savedNotice}
        </div>
      )}

      {/* TAB 1: Top 3 Matches */}
      {tab === 'matches' && (
        <div className="space-y-5">
          <div className="bg-white border border-[#E5E3DD] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#5A5F69]">
              <Lock className="w-3.5 h-3.5 text-[#1B3B5F] shrink-0" />
              <span>{t.roommates.contactHiddenNote}</span>
            </div>
            <button
              type="button"
              onClick={() => setTab('requirements')}
              className="text-xs font-medium text-[#1B3B5F] hover:underline whitespace-nowrap shrink-0"
            >
              Edit requirements ({myRequirement.city})
            </button>
          </div>

          <p className="text-xs text-[#5A5F69]">{t.roommates.scoreDisclaimer}</p>

          {matches.length === 0 ? (
            <div className="bg-white border border-[#E5E3DD] rounded-xl p-10 text-center space-y-3">
              <p className="text-sm text-[#5A5F69]">{t.roommates.noMatches}</p>
              <button
                type="button"
                onClick={() => setTab('requirements')}
                className="px-4 py-2 text-xs font-medium bg-[#1B3B5F] text-white rounded-lg"
              >
                Update city & requirements
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {matches.map(({ profile, breakdown }, index) => {
                const conn = getConnectionFor(profile.uid);
                const initials = profile.displayName
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <article
                    key={profile.uid}
                    className="bg-white border border-[#E5E3DD] rounded-xl p-5 flex flex-col space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {profile.avatarUrl ? (
                          <img
                            src={profile.avatarUrl}
                            alt={profile.displayName}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-full object-cover border border-[#E5E3DD] shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-[#E9ECEF] text-[#1B3B5F] font-display font-semibold text-sm flex items-center justify-center shrink-0">
                            {initials}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-[11px] text-[#5A5F69]">
                            0{index + 1}. {profile.userStatus}
                          </div>
                          <h3 className="font-display text-base font-semibold text-[#181A1F] truncate">
                            {profile.displayName}
                          </h3>
                          <div className="text-xs text-[#24614B]">
                            {t.verification[profile.verificationStatus]}
                            {profile.isSample ? ' · Sample' : ''}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-mono tabular-nums text-lg font-semibold text-[#1B3B5F]">
                          {breakdown.totalScore}%
                        </div>
                        <div className="text-[10px] text-[#5A5F69]">indicative</div>
                      </div>
                    </div>

                    <div className="text-xs text-[#5A5F69] space-y-1">
                      <div className="text-[#181A1F] font-medium truncate">{profile.orgName}</div>
                      <div>
                        {profile.city} ({profile.preferredAreas.join(', ')})
                      </div>
                      <div className="font-mono tabular-nums">
                        {formatMoney(profile.budgetMin, currency)} – {formatMoney(profile.budgetMax, currency)} / mo
                      </div>
                      <div>
                        Move-in: {profile.moveInDate} (±{profile.flexibilityDays}d)
                      </div>
                    </div>

                    <p className="text-xs text-[#32363E] leading-relaxed">{profile.bio}</p>

                    <div className="pt-3 border-t border-[#E5E3DD] space-y-1.5">
                      <div className="text-[11px] font-medium text-[#181A1F]">Why matched</div>
                      <ul className="space-y-1 text-xs text-[#5A5F69]">
                        {breakdown.reasons.map((r) => (
                          <li key={r}>· {r}</li>
                        ))}
                      </ul>
                      <div className="grid grid-cols-4 gap-1 pt-2 text-[10px] font-mono tabular-nums text-[#5A5F69]">
                        <span>Loc {breakdown.locationScore}/25</span>
                        <span>Bud {breakdown.budgetScore}/25</span>
                        <span>Life {breakdown.lifestyleScore}/25</span>
                        <span>Date {breakdown.dateScore}/25</span>
                      </div>
                    </div>

                    {/* Mutual connect reveal or hidden contact */}
                    <div className="mt-auto pt-3 border-t border-[#E5E3DD] space-y-2.5">
                      {conn?.status === 'accepted' ? (
                        <div className="p-3 rounded-lg bg-[#ECFDF3] border border-[#ABEFC6] text-xs text-[#067647] space-y-1">
                          <div className="font-medium">{t.roommates.connectedLabel}</div>
                          <div className="text-[#181A1F] font-mono text-[11px]">
                            Demo contact: {profile.displayName.toLowerCase().replace(/[^a-z]/g, '')}@example.invalid
                          </div>
                        </div>
                      ) : conn?.status === 'pending' && conn.fromUid === currentUid ? (
                        <div className="space-y-1.5">
                          <div className="text-xs text-[#9A5B13] font-medium">
                            {t.roommates.pendingLabel} — contact hidden until accepted
                          </div>
                          {profile.isSample && (
                            <button
                              type="button"
                              onClick={() => onAcceptConnect(conn.id)}
                              className="w-full min-h-[38px] border border-[#1B3B5F] text-[#1B3B5F] text-xs font-medium rounded-lg hover:bg-[#F3F6FA]"
                            >
                              Simulate mutual accept (Demo)
                            </button>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onRequestConnect(profile)}
                          className="w-full min-h-[44px] bg-[#1B3B5F] text-white text-sm font-medium rounded-lg hover:bg-[#142C47] transition-colors"
                        >
                          {t.roommates.connectBtn}
                        </button>
                      )}

                      <div className="flex items-center justify-between text-xs text-[#5A5F69]">
                        <button
                          type="button"
                          onClick={() => onUnmatch(profile.uid)}
                          className="hover:text-[#181A1F] min-h-[36px]"
                        >
                          {t.roommates.unmatchBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => onBlock(profile.uid)}
                          className="inline-flex items-center gap-1 hover:text-[#B42318] min-h-[36px]"
                        >
                          <UserX className="w-3.5 h-3.5" />
                          {t.roommates.blockBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => setReportingUid(reportingUid === profile.uid ? null : profile.uid)}
                          className="inline-flex items-center gap-1 hover:text-[#B42318] min-h-[36px]"
                        >
                          <Flag className="w-3.5 h-3.5" />
                          {t.roommates.reportBtn}
                        </button>
                      </div>

                      {reportingUid === profile.uid && (
                        <div className="p-3 rounded-lg bg-[#FEF3F2] border border-[#FECDCA] space-y-2">
                          <input
                            type="text"
                            value={reportReason}
                            onChange={(e) => setReportReason(e.target.value)}
                            placeholder="Reason for report"
                            aria-label="Reason for reporting profile"
                            className="w-full border border-[#FECDCA] rounded px-2.5 py-2 text-xs bg-white"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                if (reportReason.trim().length >= 3) {
                                  onReportProfile(profile, reportReason.trim());
                                  setReportReason('');
                                  setReportingUid(null);
                                }
                              }}
                              className="px-3 py-1.5 text-xs bg-[#B42318] text-white rounded-md"
                            >
                              Submit
                            </button>
                            <button
                              type="button"
                              onClick={() => setReportingUid(null)}
                              className="px-3 py-1.5 text-xs text-[#5A5F69]"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Separate Roommate Requirements Form */}
      {tab === 'requirements' && (
        <form
          onSubmit={handleReqSubmit}
          className="bg-white border border-[#E5E3DD] rounded-xl p-6 space-y-6"
        >
          <div>
            <h2 className="font-display text-lg font-semibold text-[#181A1F]">
              Roommate requirements form
            </h2>
            <p className="text-xs text-[#5A5F69] mt-1">
              Matches eligible unblocked profiles in the same city. Location, budget, lifestyle, and move-in date each count for 25%.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="req-city" className="block text-xs font-medium text-[#5A5F69] mb-1">
                Destination city
              </label>
              <select
                id="req-city"
                value={reqDraft.city}
                onChange={(e) => setReqDraft({ ...reqDraft, city: e.target.value, preferredAreas: [] })}
                className="w-full min-h-[44px] border border-[#E5E3DD] rounded-lg px-3 text-sm bg-white"
              >
                {cities.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="req-org" className="block text-xs font-medium text-[#5A5F69] mb-1">
                Preferred institute / employer
              </label>
              <select
                id="req-org"
                value={reqDraft.orgId}
                onChange={(e) => {
                  const org = publicOrgs.find((o) => o.id === e.target.value);
                  setReqDraft({ ...reqDraft, orgId: e.target.value, orgName: org?.name || '' });
                }}
                className="w-full min-h-[44px] border border-[#E5E3DD] rounded-lg px-3 text-sm bg-white"
              >
                <option value="">Any institute / employer</option>
                {publicOrgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="req-bmin" className="block text-xs font-medium text-[#5A5F69] mb-1">
                Budget min ({currency})
              </label>
              <input
                id="req-bmin"
                type="number"
                min={0}
                value={reqDraft.budgetMin}
                onChange={(e) => setReqDraft({ ...reqDraft, budgetMin: Number(e.target.value) })}
                className="w-full min-h-[44px] border border-[#E5E3DD] rounded-lg px-3 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="req-bmax" className="block text-xs font-medium text-[#5A5F69] mb-1">
                Budget max ({currency})
              </label>
              <input
                id="req-bmax"
                type="number"
                min={0}
                value={reqDraft.budgetMax}
                onChange={(e) => setReqDraft({ ...reqDraft, budgetMax: Number(e.target.value) })}
                className="w-full min-h-[44px] border border-[#E5E3DD] rounded-lg px-3 text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#5A5F69]">Preferred areas</span>
            <div className="flex flex-wrap gap-2">
              {reqCityAreas.map((area) => {
                const active = reqDraft.preferredAreas.includes(area);
                return (
                  <button
                    key={area}
                    type="button"
                    onClick={() =>
                      setReqDraft({ ...reqDraft, preferredAreas: toggleArea(reqDraft.preferredAreas, area) })
                    }
                    className={`px-3 py-1.5 text-xs rounded-md border transition-colors ${
                      active
                        ? 'bg-[#1B3B5F] text-white border-[#1B3B5F]'
                        : 'bg-white text-[#5A5F69] border-[#E5E3DD] hover:border-[#1B3B5F]'
                    }`}
                  >
                    {area}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="req-date" className="block text-xs font-medium text-[#5A5F69] mb-1">
                Preferred move-in date
              </label>
              <input
                id="req-date"
                type="date"
                value={reqDraft.moveInDate}
                onChange={(e) => setReqDraft({ ...reqDraft, moveInDate: e.target.value })}
                className="w-full min-h-[44px] border border-[#E5E3DD] rounded-lg px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="req-flex" className="block text-xs font-medium text-[#5A5F69] mb-1">
                Custom flexibility range (± days)
              </label>
              <input
                id="req-flex"
                type="number"
                min={0}
                max={90}
                value={reqDraft.flexibilityDays}
                onChange={(e) => setReqDraft({ ...reqDraft, flexibilityDays: Number(e.target.value) })}
                className="w-full min-h-[44px] border border-[#E5E3DD] rounded-lg px-3 text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#E5E3DD]">
            <h3 className="font-display text-sm font-semibold text-[#181A1F]">
              Lifestyle compatibility preferences
            </h3>
            {renderLifestyleSelects(
              reqDraft.lifestyle || DEFAULT_LIFESTYLE,
              (next) => setReqDraft({ ...reqDraft, lifestyle: next }),
              'req',
            )}
          </div>

          <button
            type="submit"
            className="min-h-[44px] px-6 bg-[#1B3B5F] text-white text-sm font-medium rounded-lg hover:bg-[#142C47] transition-colors"
          >
            {t.roommates.findMatches}
          </button>
        </form>
      )}

      {/* TAB 3: Profile Setup & Demo Verification */}
      {tab === 'profile' && (
        <div className="space-y-6">
          <form
            onSubmit={handleProfileSubmit}
            className="bg-white border border-[#E5E3DD] rounded-xl p-6 space-y-6"
          >
            <div>
              <h2 className="font-display text-lg font-semibold text-[#181A1F]">
                My roommate profile
              </h2>
              <p className="text-xs text-[#5A5F69] mt-1">
                Phone number and email are never placed on your public profile card.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label htmlFor="prof-name" className="block text-xs font-medium text-[#5A5F69] mb-1">
                  Display name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  value={profileDraft.displayName}
                  onChange={(e) => setProfileDraft({ ...profileDraft, displayName: e.target.value })}
                  className="w-full min-h-[44px] border border-[#E5E3DD] rounded-lg px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="prof-status" className="block text-xs font-medium text-[#5A5F69] mb-1">
                  Current status
                </label>
                <select
                  id="prof-status"
                  value={profileDraft.userStatus}
                  onChange={(e) =>
                    setProfileDraft({ ...profileDraft, userStatus: e.target.value as ClientStatus })
                  }
                  className="w-full min-h-[44px] border border-[#E5E3DD] rounded-lg px-3 text-sm bg-white"
                >
                  <option value="student">Student (Govt ID + College ID)</option>
                  <option value="intern">Intern (Govt ID + Work/Offer ID)</option>
                  <option value="working">Working (Govt ID + Employer ID)</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label htmlFor="prof-org" className="block text-xs font-medium text-[#5A5F69] mb-1">
                  Institute / Employer
                </label>
                <select
                  id="prof-org"
                  value={profileDraft.orgId}
                  onChange={(e) => {
                    const org = publicOrgs.find((o) => o.id === e.target.value);
                    setProfileDraft({
                      ...profileDraft,
                      orgId: e.target.value,
                      orgName: org?.name || profileDraft.orgName,
                    });
                  }}
                  className="w-full min-h-[44px] border border-[#E5E3DD] rounded-lg px-3 text-sm bg-white"
                >
                  <option value="">Select organization</option>
                  {publicOrgs.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="prof-city" className="block text-xs font-medium text-[#5A5F69] mb-1">
                  Destination city
                </label>
                <select
                  id="prof-city"
                  value={profileDraft.city}
                  onChange={(e) => setProfileDraft({ ...profileDraft, city: e.target.value, preferredAreas: [] })}
                  className="w-full min-h-[44px] border border-[#E5E3DD] rounded-lg px-3 text-sm bg-white"
                >
                  {cities.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="prof-bmin" className="block text-xs font-medium text-[#5A5F69] mb-1">
                  Budget min ({profileDraft.currency})
                </label>
                <input
                  id="prof-bmin"
                  type="number"
                  min={0}
                  value={profileDraft.budgetMin}
                  onChange={(e) => setProfileDraft({ ...profileDraft, budgetMin: Number(e.target.value) })}
                  className="w-full min-h-[44px] border border-[#E5E3DD] rounded-lg px-3 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="prof-bmax" className="block text-xs font-medium text-[#5A5F69] mb-1">
                  Budget max ({profileDraft.currency})
                </label>
                <input
                  id="prof-bmax"
                  type="number"
                  min={0}
                  value={profileDraft.budgetMax}
                  onChange={(e) => setProfileDraft({ ...profileDraft, budgetMax: Number(e.target.value) })}
                  className="w-full min-h-[44px] border border-[#E5E3DD] rounded-lg px-3 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="prof-date" className="block text-xs font-medium text-[#5A5F69] mb-1">
                  Move-in date
                </label>
                <input
                  id="prof-date"
                  type="date"
                  value={profileDraft.moveInDate}
                  onChange={(e) => setProfileDraft({ ...profileDraft, moveInDate: e.target.value })}
                  className="w-full min-h-[44px] border border-[#E5E3DD] rounded-lg px-3 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {profileCityAreas.map((area) => {
                const active = profileDraft.preferredAreas.includes(area);
                return (
                  <button
                    key={area}
                    type="button"
                    onClick={() =>
                      setProfileDraft({
                        ...profileDraft,
                        preferredAreas: toggleArea(profileDraft.preferredAreas, area),
                      })
                    }
                    className={`px-3 py-1.5 text-xs rounded-md border transition-colors ${
                      active
                        ? 'bg-[#1B3B5F] text-white border-[#1B3B5F]'
                        : 'bg-white text-[#5A5F69] border-[#E5E3DD]'
                    }`}
                  >
                    {area}
                  </button>
                );
              })}
            </div>

            {renderLifestyleSelects(
              profileDraft.lifestyle,
              (next) => setProfileDraft({ ...profileDraft, lifestyle: next }),
              'prof',
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="prof-bio" className="block text-xs font-medium text-[#5A5F69] mb-1">
                  Short bio
                </label>
                <textarea
                  id="prof-bio"
                  rows={3}
                  value={profileDraft.bio}
                  onChange={(e) => setProfileDraft({ ...profileDraft, bio: e.target.value })}
                  className="w-full border border-[#E5E3DD] rounded-lg p-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="prof-prefs" className="block text-xs font-medium text-[#5A5F69] mb-1">
                  Roommate preferences
                </label>
                <textarea
                  id="prof-prefs"
                  rows={3}
                  value={profileDraft.roommatePreferences}
                  onChange={(e) =>
                    setProfileDraft({ ...profileDraft, roommatePreferences: e.target.value })
                  }
                  className="w-full border border-[#E5E3DD] rounded-lg p-3 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="min-h-[44px] px-6 bg-[#1B3B5F] text-white text-sm font-medium rounded-lg hover:bg-[#142C47]"
            >
              {t.roommates.saveProfile}
            </button>
          </form>

          {/* Identity Verification Provider Card (Demo/Test Mode) */}
          <div className="bg-white border border-[#E5E3DD] rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#1B3B5F]" />
                <h3 className="font-display text-base font-semibold text-[#181A1F]">
                  Identity verification (Demo / Test Mode)
                </h3>
              </div>
              <span className="text-xs font-medium text-[#24614B]">
                Current status: {t.verification[myProfile.verificationStatus]}
              </span>
            </div>
            <p className="text-xs text-[#5A5F69] leading-relaxed">
              Required documents for your selected status:{' '}
              <span className="text-[#181A1F] font-medium">
                {getRequiredDocuments(
                  profileDraft.userStatus === 'student'
                    ? 'student'
                    : profileDraft.userStatus === 'intern'
                      ? 'intern'
                      : 'working',
                ).join(' + ')}
              </span>
              . No real verification provider credentials are configured, so clicking below runs a clearly labeled test-mode check and does NOT store any raw ID files.
            </p>
            <button
              type="button"
              disabled={verifyBusy}
              onClick={handleDemoVerification}
              className="min-h-[44px] px-5 bg-white border border-[#1B3B5F] text-[#1B3B5F] text-sm font-medium rounded-lg hover:bg-[#F3F6FA] disabled:opacity-50"
            >
              {verifyBusy ? 'Running demo check...' : 'Run demo verification check'}
            </button>
            {verifyNotice && (
              <p className="text-xs text-[#181A1F] bg-[#F8F7F4] border border-[#E5E3DD] rounded-lg p-3">
                {verifyNotice}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
