import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  Building2,
  CalendarCheck,
  Compass,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { Analytics } from '@vercel/analytics/react';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  testFirestoreConnection,
} from './firebase';
import type {
  AuditLogEntry,
  BookingRecord,
  ConnectionRequest,
  CurrencyCode,
  LanguageCode,
  LegalPageContent,
  Listing,
  Organization,
  OrgVerificationStatus,
  PlatformSettings,
  ReportRecord,
  RoommateProfile,
  RoommateRequirement,
  UserRole,
  VerificationRequest,
  VerificationStatus,
} from './types';
import { CURRENCIES, DEFAULT_PLATFORM_SETTINGS } from './config/regions';
import { TRANSLATIONS } from './i18n/translations';
import {
  DEFAULT_LEGAL_CONTENT,
  INITIAL_SAMPLE_AUDIT_LOGS,
  INITIAL_SAMPLE_REPORTS,
  SAMPLE_LISTINGS,
  SAMPLE_ORGANIZATIONS,
  SAMPLE_PROFILES,
} from './data/sampleData';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExploreView } from './components/ExploreView';
import { RoommatesView } from './components/RoommatesView';
import { BookingsView } from './components/BookingsView';
import { ManagerView } from './components/ManagerView';
import { AdminView } from './components/AdminView';
import { PoliciesView } from './components/PoliciesView';
import { ListingDetailModal } from './components/ListingDetailModal';
import { AssistantDrawer } from './components/AssistantDrawer';

type ViewKey = 'explore' | 'roommates' | 'bookings' | 'manager' | 'admin' | 'policies';

const DEMO_UID = 'demo-local-user';

const INITIAL_DEMO_PROFILE: RoommateProfile = {
  uid: DEMO_UID,
  displayName: 'Guest Student (Demo)',
  userStatus: 'student',
  orgId: 'org-techcorp-blr',
  orgName: 'Deccan Systems Interns (Sample Employer)',
  city: 'Bengaluru',
  preferredAreas: ['Koramangala', 'HSR Layout'],
  currency: 'INR',
  budgetMin: 11000,
  budgetMax: 16500,
  moveInDate: '2027-01-06',
  flexibilityDays: 10,
  lifestyle: {
    sleepSchedule: 'early_bird',
    cleanliness: 'very_tidy',
    guests: 'occasional',
    smoking: 'no_smoking',
    foodHabit: 'vegetarian',
    pets: 'no_pets',
    noise: 'quiet',
    sharedSpace: 'balanced',
  },
  roommatePreferences: 'Prefer someone quiet on weeknights and tidy with shared spaces.',
  bio: 'Preview profile for trying out Sahwas matching before signing in.',
  verificationStatus: 'unverified',
  isSample: true,
  updatedAt: new Date().toISOString(),
};

const INITIAL_DEMO_REQ: RoommateRequirement = {
  uid: DEMO_UID,
  city: 'Bengaluru',
  preferredAreas: ['Koramangala'],
  orgId: 'org-techcorp-blr',
  orgName: 'Deccan Systems Interns (Sample Employer)',
  currency: 'INR',
  budgetMin: 11000,
  budgetMax: 16500,
  moveInDate: '2027-01-06',
  flexibilityDays: 10,
  lifestyle: {
    sleepSchedule: 'early_bird',
    cleanliness: 'very_tidy',
    guests: 'occasional',
    smoking: 'no_smoking',
    foodHabit: 'vegetarian',
    pets: 'no_pets',
    noise: 'quiet',
    sharedSpace: 'balanced',
  },
  notes: '',
  updatedAt: new Date().toISOString(),
};

function SahwasApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [role, setRole] = useState<UserRole>('client');
  const [showRoleOnboarding, setShowRoleOnboarding] = useState(false);
  const [authMessage, setAuthMessage] = useState('');

  const [view, setView] = useState<ViewKey>('explore');
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [currency, setCurrency] = useState<CurrencyCode>('INR');

  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [organizations, setOrganizations] = useState<Organization[]>(SAMPLE_ORGANIZATIONS);
  const [listings, setListings] = useState<Listing[]>(SAMPLE_LISTINGS);
  const [profiles, setProfiles] = useState<RoommateProfile[]>(SAMPLE_PROFILES);
  const [myProfile, setMyProfile] = useState<RoommateProfile>(INITIAL_DEMO_PROFILE);
  const [myRequirement, setMyRequirement] = useState<RoommateRequirement>(INITIAL_DEMO_REQ);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [connections, setConnections] = useState<ConnectionRequest[]>([]);
  const [blockedUids, setBlockedUids] = useState<Set<string>>(new Set());
  const [unmatchedUids, setUnmatchedUids] = useState<Set<string>>(new Set());
  const [reports, setReports] = useState<ReportRecord[]>(INITIAL_SAMPLE_REPORTS);
  const [verifications, setVerifications] = useState<VerificationRequest[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_SAMPLE_AUDIT_LOGS);
  const [legalContent, setLegalContent] = useState<LegalPageContent>(DEFAULT_LEGAL_CONTENT);

  const [selectedOrgId, setSelectedOrgId] = useState('');
  const [activeListing, setActiveListing] = useState<Listing | null>(null);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [toast, setToast] = useState('');

  const t = TRANSLATIONS[language];
  const currentUid = user?.uid || DEMO_UID;
  const currentName = user?.displayName || myProfile.displayName || 'Guest Student';
  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase(),
  );

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const appendAudit = (
    action: string,
    targetType: AuditLogEntry['targetType'],
    targetId: string,
    summary: string,
  ) => {
    const entry: AuditLogEntry = {
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      actorUid: currentUid,
      actorLabel: user?.email || currentName,
      action,
      targetType,
      targetId,
      summary,
      createdAt: new Date().toISOString(),
    };
    setAuditLogs((prev) => [entry, ...prev]);
    if (user && user.emailVerified) {
      setDoc(doc(db, 'auditLogs', entry.id), entry).catch(() => {});
    }
  };

  useEffect(() => {
    testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (nextUser) {
        try {
          const privRef = doc(db, 'userPrivate', nextUser.uid);
          const privSnap = await getDoc(privRef);
          if (privSnap.exists()) {
            const data = privSnap.data();
            if (data.role) setRole(data.role as UserRole);
            if (data.preferredLanguage === 'en' || data.preferredLanguage === 'hi') {
              setLanguage(data.preferredLanguage);
            }
            if (data.preferredCurrency) setCurrency(data.preferredCurrency as CurrencyCode);
          } else {
            setShowRoleOnboarding(true);
          }

          // Load own profile & requirement if present
          const profSnap = await getDoc(doc(db, 'roommateProfiles', nextUser.uid));
          if (profSnap.exists()) {
            setMyProfile(profSnap.data() as RoommateProfile);
          } else {
            setMyProfile((prev) => ({
              ...prev,
              uid: nextUser.uid,
              displayName: nextUser.displayName || 'New Member',
              isSample: false,
            }));
          }

          const reqSnap = await getDoc(doc(db, 'roommateRequirements', nextUser.uid));
          if (reqSnap.exists()) {
            setMyRequirement(reqSnap.data() as RoommateRequirement);
          } else {
            setMyRequirement((prev) => ({ ...prev, uid: nextUser.uid }));
          }

          // Load public settings
          const setSnap = await getDoc(doc(db, 'settings', 'platform'));
          if (setSnap.exists()) {
            setSettings(setSnap.data() as PlatformSettings);
          }

          // Load user-scoped bookings
          const bQuery = query(
            collection(db, 'bookings'),
            where('clientUid', '==', nextUser.uid),
            limit(50),
          );
          const bSnap = await getDocs(bQuery);
          if (!bSnap.empty) {
            const loaded = bSnap.docs.map((d) => d.data() as BookingRecord);
            setBookings(loaded);
          }
        } catch {
          // Keep clean sample preview state if Firestore reads are empty or restricted
        }
      }
    });
    return () => unsub();
  }, []);

  const handleSignIn = async () => {
    setAuthMessage('');
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Signed in with Google.');
    } catch (err) {
      setAuthMessage(err instanceof Error ? err.message : 'Sign-in could not be completed.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setRole('client');
    notify('Signed out.');
  };

  const handleCompleteOnboarding = async (selectedRole: UserRole) => {
    setRole(selectedRole);
    setShowRoleOnboarding(false);
    if (user && user.emailVerified) {
      await setDoc(doc(db, 'userPrivate', user.uid), {
        uid: user.uid,
        email: user.email || '',
        phone: '',
        role: selectedRole,
        preferredLanguage: language,
        preferredRegion: 'IN',
        preferredCurrency: currency,
        updatedAt: new Date().toISOString(),
      }).catch(() => {});
    }
    notify(`Account configured as ${selectedRole.replace('_', ' ')}.`);
  };

  const selectedOrg = useMemo(
    () => organizations.find((o) => o.id === selectedOrgId) || null,
    [organizations, selectedOrgId],
  );

  const handleSendInquiry = (listing: Listing, moveInDate: string, note: string) => {
    const now = new Date().toISOString();
    const booking: BookingRecord = {
      id: `bk-${Date.now()}`,
      clientUid: currentUid,
      clientName: currentName,
      managerUid: listing.ownerUid,
      managerName: listing.managerName,
      listingId: listing.id,
      listingTitle: listing.title,
      orgId: listing.orgId,
      orgName: listing.orgName,
      city: listing.city,
      currency: listing.currency,
      moveInDate,
      status: 'awaiting_manager',
      seatLockAmount: listing.seatLockAmount,
      feeRatePct: settings.bookingFeeRatePct,
      feeAmount: 0,
      platformSplitPct: settings.platformSplitPct,
      instituteSplitPct: settings.instituteSplitPct,
      platformShare: 0,
      instituteShare: 0,
      totalPaid: 0,
      paymentMode: 'test_mode',
      paymentStatus: 'unpaid',
      refundStatus: 'none',
      payoutStatus: 'pending_window',
      messages: [
        {
          id: `m-${Date.now()}`,
          senderUid: currentUid,
          senderName: currentName,
          senderRole: 'client',
          text: note,
          createdAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    setBookings((prev) => [booking, ...prev]);
    if (user && user.emailVerified) {
      setDoc(doc(db, 'bookings', booking.id), booking).catch(() => {});
    }
    appendAudit('booking.inquiry_created', 'booking', booking.id, `Inquiry sent for ${listing.title}.`);
    setActiveListing(null);
    setView('bookings');
    notify('Inquiry sent. Use the Manager tab to confirm the seat and preview payment.');
  };

  const handleUpdateBooking = (
    updated: BookingRecord,
    auditAction: string,
    summary: string,
  ) => {
    setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
    if (user && user.emailVerified) {
      setDoc(doc(db, 'bookings', updated.id), updated).catch(() => {});
    }
    appendAudit(auditAction, 'booking', updated.id, summary);
    notify(summary);
  };

  const handleManagerBookingAction = (
    bookingId: string,
    action: 'confirm' | 'decline',
    note: string,
  ) => {
    const target = bookings.find((b) => b.id === bookingId);
    if (!target) return;
    const now = new Date().toISOString();
    const nextStatus = action === 'confirm' ? 'confirmed' : 'cancelled';
    const updated: BookingRecord = {
      ...target,
      status: nextStatus,
      payoutStatus: action === 'confirm' ? 'pending_window' : 'cancelled',
      messages: [
        ...target.messages,
        {
          id: `m-${Date.now()}`,
          senderUid: currentUid,
          senderName: currentName,
          senderRole: 'manager',
          text: note,
          createdAt: now,
        },
      ],
      updatedAt: now,
    };
    handleUpdateBooking(
      updated,
      action === 'confirm' ? 'booking.confirmed' : 'booking.declined',
      `Manager ${action === 'confirm' ? 'confirmed seat' : 'declined inquiry'} for ${target.listingTitle}.`,
    );
  };

  const handleSaveProfile = (profile: RoommateProfile) => {
    const clean = { ...profile, uid: currentUid };
    setMyProfile(clean);
    if (user && user.emailVerified) {
      setDoc(doc(db, 'roommateProfiles', user.uid), clean).catch(() => {});
    }
  };

  const handleSaveRequirement = (req: RoommateRequirement) => {
    const clean = { ...req, uid: currentUid };
    setMyRequirement(clean);
    if (user && user.emailVerified) {
      setDoc(doc(db, 'roommateRequirements', user.uid), clean).catch(() => {});
    }
  };

  const handleVerificationComplete = (
    status: VerificationStatus,
    refCode: string,
    message: string,
    docTypes: string[],
  ) => {
    const updatedProfile = { ...myProfile, verificationStatus: status, updatedAt: new Date().toISOString() };
    setMyProfile(updatedProfile);
    const reqRecord: VerificationRequest = {
      id: `ver-${Date.now()}`,
      ownerUid: currentUid,
      ownerName: currentName,
      subjectType:
        myProfile.userStatus === 'student'
          ? 'student'
          : myProfile.userStatus === 'intern'
            ? 'intern'
            : 'working',
      documentTypes: docTypes,
      status: status === 'unverified' ? 'pending' : status,
      provider: 'demo_test_provider',
      isDemo: true,
      referenceCode: refCode,
      note: message,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setVerifications((prev) => [reqRecord, ...prev]);
    if (user && user.emailVerified) {
      setDoc(doc(db, 'verifications', reqRecord.id), reqRecord).catch(() => {});
      setDoc(doc(db, 'roommateProfiles', user.uid), updatedProfile).catch(() => {});
    }
    appendAudit('verification.demo_checked', 'verification', reqRecord.id, `${currentName}: ${status} (${refCode})`);
  };

  const handleRequestConnect = (target: RoommateProfile) => {
    const now = new Date().toISOString();
    const conn: ConnectionRequest = {
      id: `conn-${Date.now()}`,
      fromUid: currentUid,
      fromName: currentName,
      toUid: target.uid,
      toName: target.displayName,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    setConnections((prev) => [conn, ...prev]);
    if (user && user.emailVerified) {
      setDoc(doc(db, 'connections', conn.id), conn).catch(() => {});
    }
    notify(`Connection request sent to ${target.displayName}. Contact stays hidden until accepted.`);
  };

  const handleAcceptConnect = (connectionId: string) => {
    const now = new Date().toISOString();
    setConnections((prev) =>
      prev.map((c) => (c.id === connectionId ? { ...c, status: 'accepted', updatedAt: now } : c)),
    );
    notify('Mutual connection accepted (Demo). Sample contact revealed.');
  };

  const handleUnmatch = (targetUid: string) => {
    setUnmatchedUids((prev) => new Set(prev).add(targetUid));
    notify('Profile unmatched and hidden from your top matches.');
  };

  const handleBlock = (targetUid: string) => {
    setBlockedUids((prev) => new Set(prev).add(targetUid));
    if (user && user.emailVerified) {
      const id = `blk-${Date.now()}`;
      setDoc(doc(db, 'blocks', id), {
        id,
        blockerUid: user.uid,
        blockedUid: targetUid,
        createdAt: new Date().toISOString(),
      }).catch(() => {});
    }
    notify('Profile blocked.');
  };

  const handleReport = (targetType: ReportRecord['targetType'], targetId: string, targetLabel: string, reason: string) => {
    const now = new Date().toISOString();
    const rep: ReportRecord = {
      id: `rep-${Date.now()}`,
      reporterUid: currentUid,
      reporterName: currentName,
      targetType,
      targetId,
      targetLabel,
      reason,
      status: 'open',
      createdAt: now,
      updatedAt: now,
    };
    setReports((prev) => [rep, ...prev]);
    if (user && user.emailVerified) {
      setDoc(doc(db, 'reports', rep.id), rep).catch(() => {});
    }
    appendAudit('report.created', 'report', rep.id, `Reported ${targetType}: ${targetLabel}`);
    notify('Report submitted for admin review.');
  };

  const handleReviewOrg = (orgId: string, status: OrgVerificationStatus, note: string) => {
    setOrganizations((prev) =>
      prev.map((o) =>
        o.id === orgId ? { ...o, verificationStatus: status, verificationNote: note, updatedAt: new Date().toISOString() } : o,
      ),
    );
    appendAudit(`org.${status}`, 'organization', orgId, `Organization status set to ${status}.`);
    notify(`Organization updated to ${status}.`);
  };

  const handleReviewListing = (listingId: string, status: OrgVerificationStatus) => {
    setListings((prev) =>
      prev.map((l) =>
        l.id === listingId ? { ...l, verificationStatus: status, updatedAt: new Date().toISOString() } : l,
      ),
    );
    appendAudit(`listing.${status}`, 'listing', listingId, `Listing status set to ${status}.`);
    notify(`Listing updated to ${status}.`);
  };

  const handleReviewReport = (reportId: string, status: ReportRecord['status']) => {
    setReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status, updatedAt: new Date().toISOString() } : r)),
    );
    appendAudit(`report.${status}`, 'report', reportId, `Report marked ${status}.`);
    notify(`Report marked ${status}.`);
  };

  const handleUpdateSettings = (next: PlatformSettings) => {
    setSettings(next);
    if (isAdmin) {
      setDoc(doc(db, 'settings', 'platform'), next).catch(() => {});
    }
    appendAudit(
      'settings.updated',
      'settings',
      'platform',
      `Fee ${next.bookingFeeRatePct}%, split ${next.platformSplitPct}/${next.instituteSplitPct}, refund ${next.refundWindowHours}h.`,
    );
  };

  const desktopNav: { key: ViewKey; label: string }[] = [
    { key: 'explore', label: t.nav.explore },
    { key: 'roommates', label: t.nav.roommates },
    { key: 'bookings', label: t.nav.bookings },
    { key: 'manager', label: t.nav.manager },
    { key: 'admin', label: t.nav.admin },
  ];

  const mobileTabs: { key: ViewKey; label: string; icon: typeof Compass }[] = [
    { key: 'explore', label: t.nav.explore, icon: Compass },
    { key: 'roommates', label: t.nav.roommates, icon: Users },
    { key: 'bookings', label: t.nav.bookings, icon: CalendarCheck },
    { key: 'manager', label: t.nav.manager, icon: Building2 },
    { key: 'admin', label: t.nav.admin, icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#181A1F] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract on Desktop; Compact Mobile Header */}
      <header className="sticky top-0 z-30 h-[56px] bg-white/95 backdrop-blur-md border-b border-[#E5E3DD]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setView('explore')}
            className="font-display text-lg font-bold tracking-tight text-[#181A1F] whitespace-nowrap shrink-0"
          >
            Sahwas
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5A5F69]">
            {desktopNav.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setView(item.key)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                  view === item.key
                    ? 'text-[#181A1F] border-[#1B3B5F]'
                    : 'border-transparent hover:text-[#181A1F]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="min-h-[38px] px-4 text-xs font-medium bg-[#181A1F] text-white rounded-lg hover:bg-[#2F333C] transition-colors whitespace-nowrap shrink-0"
              >
                {t.nav.signOut}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="min-h-[38px] px-4 text-xs font-medium bg-[#1B3B5F] text-white rounded-lg hover:bg-[#142C47] transition-colors whitespace-nowrap shrink-0"
              >
                {t.nav.signIn}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Subtle Non-Sticky Workspace Utility Bar (Language, Currency, Sample Notice) */}
      <div className="border-b border-[#E5E3DD] bg-[#F3F1EC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A5F69]">
          <p className="truncate max-w-2xl">{t.sampleNotice}</p>
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-0.5 p-0.5 bg-[#E5E3DD] rounded-md" role="group" aria-label="Language switcher">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2 py-1 text-[11px] font-medium rounded transition-colors ${
                  language === 'en' ? 'bg-white text-[#181A1F]' : 'text-[#5A5F69]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('hi')}
                className={`px-2 py-1 text-[11px] font-medium rounded transition-colors ${
                  language === 'hi' ? 'bg-white text-[#181A1F]' : 'text-[#5A5F69]'
                }`}
              >
                हिन्दी
              </button>
            </div>

            <label htmlFor="currency-select" className="sr-only">
              Currency
            </label>
            <select
              id="currency-select"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="text-[11px] bg-white border border-[#E5E3DD] rounded px-2 py-1 text-[#181A1F]"
            >
              {Object.values(CURRENCIES).map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setView('policies')}
              className="text-[11px] font-medium text-[#1B3B5F] hover:underline whitespace-nowrap shrink-0"
            >
              {t.nav.policies}
            </button>
          </div>
        </div>
      </div>

      {authMessage && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-3">
          <div className="px-4 py-2.5 rounded-lg bg-[#FEF3F2] border border-[#FECDCA] text-xs text-[#912018]">
            {authMessage}
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-50 max-w-sm bg-[#181A1F] text-white text-xs px-4 py-3 rounded-xl shadow-lg">
          {toast}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 pb-24 md:pb-12">
        {!authReady ? (
          <div className="py-12 text-sm text-[#5A5F69]">{t.common.loading}</div>
        ) : view === 'explore' ? (
          <ExploreView
            t={t}
            language={language}
            currency={currency}
            organizations={organizations}
            listings={listings}
            selectedOrgId={selectedOrgId}
            onSelectOrg={setSelectedOrgId}
            onOpenListing={setActiveListing}
            onOpenAssistant={() => setAssistantOpen(true)}
            onNavigateRoommates={() => setView('roommates')}
            settings={settings}
          />
        ) : view === 'roommates' ? (
          <RoommatesView
            t={t}
            language={language}
            currentUid={currentUid}
            myProfile={myProfile}
            myRequirement={myRequirement}
            candidates={profiles}
            organizations={organizations}
            connections={connections}
            blockedUids={blockedUids}
            unmatchedUids={unmatchedUids}
            currency={currency}
            onSaveProfile={handleSaveProfile}
            onSaveRequirement={handleSaveRequirement}
            onRequestConnect={handleRequestConnect}
            onAcceptConnect={handleAcceptConnect}
            onUnmatch={handleUnmatch}
            onBlock={handleBlock}
            onReportProfile={(prof, reason) =>
              handleReport('profile', prof.uid, prof.displayName, reason)
            }
            onVerificationComplete={handleVerificationComplete}
          />
        ) : view === 'bookings' ? (
          <BookingsView
            t={t}
            bookings={bookings}
            settings={settings}
            onUpdateBooking={handleUpdateBooking}
            onExploreListings={() => setView('explore')}
          />
        ) : view === 'manager' ? (
          <ManagerView
            currentUid={currentUid}
            currentName={currentName}
            currency={currency}
            organizations={organizations}
            listings={listings}
            bookings={bookings}
            onCreateOrg={(org) => {
              setOrganizations((prev) => [org, ...prev]);
              appendAudit('org.created_pending', 'organization', org.id, `Registered ${org.name} (pending review).`);
            }}
            onCreateListing={(lst) => {
              setListings((prev) => [lst, ...prev]);
              appendAudit('listing.created_pending', 'listing', lst.id, `Created listing ${lst.title} (pending review).`);
            }}
            onToggleListingStatus={(id) => {
              setListings((prev) =>
                prev.map((l) =>
                  l.id === id ? { ...l, status: l.status === 'active' ? 'paused' : 'active' } : l,
                ),
              );
            }}
            onManagerBookingAction={handleManagerBookingAction}
          />
        ) : view === 'admin' ? (
          <AdminView
            isAdmin={isAdmin}
            organizations={organizations}
            listings={listings}
            verifications={verifications}
            reports={reports}
            bookings={bookings}
            auditLogs={auditLogs}
            settings={settings}
            onReviewOrg={handleReviewOrg}
            onReviewListing={handleReviewListing}
            onReviewReport={handleReviewReport}
            onUpdateSettings={handleUpdateSettings}
          />
        ) : (
          <PoliciesView
            content={legalContent}
            isAdmin={isAdmin}
            onSave={(next) => {
              setLegalContent(next);
              notify('Placeholder policy copy updated.');
            }}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="hidden md:block border-t border-[#E5E3DD] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#5A5F69]">
          <div>
            © {new Date().getFullYear()} Sahwas · Region: India (extensible) · Free for clients & institutes
          </div>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => setView('policies')} className="hover:text-[#181A1F]">
              Privacy & Safety
            </button>
            <button type="button" onClick={() => setView('policies')} className="hover:text-[#181A1F]">
              Cancellation ({settings.refundWindowHours}h)
            </button>
            <button type="button" onClick={() => setView('policies')} className="hover:text-[#181A1F]">
              Terms
            </button>
            <span className="font-mono tabular-nums">
              Fee {settings.bookingFeeRatePct}% ({settings.platformSplitPct}/{settings.instituteSplitPct})
            </span>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (combined sticky height 56px + 60px = 116px <= 15% of 812px viewport) */}
      <nav
        aria-label="Primary mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] bg-white/95 backdrop-blur-md border-t border-[#E5E3DD] grid grid-cols-5 items-center pb-safe"
      >
        {mobileTabs.map(({ key, label, icon: Icon }) => {
          const active = view === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setView(key)}
              className={`flex flex-col items-center justify-center h-full transition-colors ${
                active ? 'text-[#1B3B5F]' : 'text-[#5A5F69]'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2.2 : 1.75} />
              <span className="text-[10px] font-medium mt-0.5 truncate max-w-[92%]">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Role Selection Onboarding Modal (only shown after first sign-in) */}
      {showRoleOnboarding && user && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Choose your role"
        >
          <div className="max-w-md w-full bg-white border border-[#E5E3DD] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#181A1F]">
                Select your role
              </h2>
              <button
                type="button"
                onClick={() => setShowRoleOnboarding(false)}
                aria-label="Close"
                className="p-1 text-[#5A5F69]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#5A5F69]">
              Signed in as {user.email}. Choose how you will use Sahwas (free for students, interns, and institutes).
            </p>
            <div className="space-y-2.5">
              {(
                [
                  ['client', 'Student, intern, or resident', 'Find compatible roommates and book stays.'],
                  ['broker', 'Broker / Property manager', 'List rooms and confirm client seat requests.'],
                  ['institute_manager', 'Institute / Employer coordinator', 'Register your organization and review affiliated housing.'],
                ] as const
              ).map(([r, title, desc]) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleCompleteOnboarding(r)}
                  className="w-full text-left p-3.5 rounded-xl border border-[#E5E3DD] hover:border-[#1B3B5F] transition-colors"
                >
                  <div className="text-sm font-semibold text-[#181A1F]">{title}</div>
                  <div className="text-xs text-[#5A5F69] mt-0.5">{desc}</div>
                </button>
              ))}
            </div>
            <div className="text-[11px] text-[#5A5F69]">Current role: {role}</div>
          </div>
        </div>
      )}

      {/* Listing Detail Modal */}
      <ListingDetailModal
        listing={activeListing}
        org={activeListing ? organizations.find((o) => o.id === activeListing.orgId) : undefined}
        language={language}
        settings={settings}
        isSignedIn={Boolean(user)}
        onClose={() => setActiveListing(null)}
        onSendInquiry={handleSendInquiry}
        onReportListing={(lst, reason) => {
          handleReport('listing', lst.id, lst.title, reason);
          setActiveListing(null);
        }}
      />

      {/* Grounded 1-to-1 AI Assistant Drawer */}
      <AssistantDrawer
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        language={language}
        selectedOrg={selectedOrg}
        organizations={organizations}
        listings={listings}
        settings={settings}
        onRequestBrokerContact={(lst) => {
          if (lst) setActiveListing(lst);
          else setView('explore');
        }}
      />

      {/* Vercel Web Analytics */}
      <Analytics />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SahwasApp />
    </ErrorBoundary>
  );
}
