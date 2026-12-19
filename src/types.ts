export type LanguageCode = 'en' | 'hi';
export type RegionCode = 'IN';
export type CurrencyCode = 'INR' | 'USD' | 'GBP';

export type UserRole = 'client' | 'broker' | 'institute_manager';
export type ClientStatus = 'student' | 'intern' | 'working' | 'other';

export type VerificationStatus = 'unverified' | 'pending' | 'demo_verified' | 'verified' | 'rejected';
export type OrgVerificationStatus = 'pending' | 'demo_verified' | 'verified' | 'rejected';

export type BookingStatus =
  | 'inquiry'
  | 'awaiting_manager'
  | 'confirmed'
  | 'payment_pending'
  | 'refund_window'
  | 'completed'
  | 'cancelled';

export type PaymentMode = 'test_mode' | 'live';
export type PaymentStatus = 'unpaid' | 'test_held' | 'refunded' | 'released';
export type RefundStatus = 'none' | 'eligible' | 'refunded' | 'expired';
export type PayoutStatus = 'pending_window' | 'released' | 'cancelled';

export type SleepSchedule = 'early_bird' | 'moderate' | 'night_owl';
export type CleanlinessLevel = 'very_tidy' | 'balanced' | 'relaxed';
export type GuestPreference = 'no_guests' | 'occasional' | 'frequent';
export type SmokingPreference = 'no_smoking' | 'outside_only' | 'smoker';
export type FoodHabit = 'vegetarian' | 'eggetarian' | 'non_vegetarian' | 'vegan';
export type PetPreference = 'no_pets' | 'pet_friendly' | 'has_pet';
export type NoisePreference = 'quiet' | 'moderate' | 'lively';
export type SharedSpacePreference = 'separate' | 'balanced' | 'social';

export interface LifestylePreferences {
  sleepSchedule: SleepSchedule;
  cleanliness: CleanlinessLevel;
  guests: GuestPreference;
  smoking: SmokingPreference;
  foodHabit: FoodHabit;
  pets: PetPreference;
  noise: NoisePreference;
  sharedSpace: SharedSpacePreference;
}

export interface PlatformSettings {
  bookingFeeRatePct: number;
  platformSplitPct: number;
  instituteSplitPct: number;
  refundWindowHours: number;
  payoutReleaseDelayHours: number;
  defaultRegion: RegionCode;
  defaultCurrency: CurrencyCode;
  updatedAt?: string;
  updatedBy?: string;
}

export interface Organization {
  id: string;
  ownerUid: string;
  name: string;
  type: 'institute' | 'employer' | 'organization';
  city: string;
  area: string;
  region: RegionCode;
  description: string;
  housingNotes?: string;
  mapX?: number; // Approximate schematic coordinate (0-100)
  mapY?: number;
  verificationStatus: OrgVerificationStatus;
  verificationNote?: string;
  registrationRef?: string; // Non-sensitive reference code only
  isSample: boolean;
  updatedAt: string;
}

export interface Listing {
  id: string;
  ownerUid: string;
  managerName: string;
  orgId: string;
  orgName: string;
  title: string;
  description: string;
  city: string;
  area: string;
  approxAddress: string;
  distanceNote: string;
  mapX?: number;
  mapY?: number;
  region: RegionCode;
  currency: CurrencyCode;
  monthlyRent: number;
  deposit: number;
  seatLockAmount: number;
  availableSeats: number;
  occupancyType: 'Single' | 'Twin Sharing' | 'Triple Sharing' | 'Private Studio';
  genderPreference: 'All Welcome' | 'Women Only' | 'Men Only' | 'Not Specified';
  availableFrom: string; // YYYY-MM-DD
  amenities: string[];
  houseRules: string[];
  imageUrl?: string;
  verificationStatus: OrgVerificationStatus;
  status: 'active' | 'paused' | 'hidden';
  isSample: boolean;
  updatedAt: string;
}

// Public non-PII profile (no phone, email, or raw documents)
export interface RoommateProfile {
  uid: string;
  displayName: string;
  avatarUrl?: string;
  userStatus: ClientStatus;
  orgId: string;
  orgName: string;
  city: string;
  preferredAreas: string[];
  currency: CurrencyCode;
  budgetMin: number;
  budgetMax: number;
  moveInDate: string; // YYYY-MM-DD
  flexibilityDays: number;
  lifestyle: LifestylePreferences;
  roommatePreferences: string;
  bio: string;
  verificationStatus: VerificationStatus;
  isSample: boolean;
  updatedAt: string;
}

// Strictly private PII record
export interface UserPrivate {
  uid: string;
  email: string;
  phone: string;
  role: UserRole;
  preferredLanguage: LanguageCode;
  preferredRegion: RegionCode;
  preferredCurrency: CurrencyCode;
  updatedAt: string;
}

export interface RoommateRequirement {
  uid: string;
  city: string;
  preferredAreas: string[];
  orgId: string;
  orgName: string;
  currency: CurrencyCode;
  budgetMin: number;
  budgetMax: number;
  moveInDate: string;
  flexibilityDays: number;
  lifestyle: LifestylePreferences;
  notes: string;
  updatedAt: string;
}

export interface MatchBreakdown {
  locationScore: number; // 0-25
  budgetScore: number; // 0-25
  lifestyleScore: number; // 0-25
  dateScore: number; // 0-25
  sameInstituteBonus: boolean;
  totalScore: number; // 0-100
  reasons: string[];
}

export interface MatchResult {
  profile: RoommateProfile;
  breakdown: MatchBreakdown;
}

export interface BookingMessage {
  id: string;
  senderUid: string;
  senderName: string;
  senderRole: 'client' | 'manager' | 'system';
  text: string;
  createdAt: string;
}

export interface BookingRecord {
  id: string;
  clientUid: string;
  clientName: string;
  managerUid: string;
  managerName: string;
  listingId: string;
  listingTitle: string;
  orgId: string;
  orgName: string;
  city: string;
  currency: CurrencyCode;
  moveInDate: string;
  status: BookingStatus;
  seatLockAmount: number;
  feeRatePct: number;
  feeAmount: number;
  platformSplitPct: number;
  instituteSplitPct: number;
  platformShare: number;
  instituteShare: number;
  totalPaid: number;
  paymentMode: PaymentMode;
  paymentStatus: PaymentStatus;
  refundStatus: RefundStatus;
  payoutStatus: PayoutStatus;
  paymentIntentId?: string;
  receiptNumber?: string;
  paidAt?: string;
  refundWindowEndsAt?: string;
  refundedAt?: string;
  payoutReleasedAt?: string;
  messages: BookingMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface ConnectionRequest {
  id: string;
  fromUid: string;
  fromName: string;
  toUid: string;
  toName: string;
  status: 'pending' | 'accepted' | 'unmatched';
  sampleContactEmail?: string;
  sampleContactPhone?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BlockRecord {
  id: string;
  blockerUid: string;
  blockedUid: string;
  createdAt: string;
}

export interface ReportRecord {
  id: string;
  reporterUid: string;
  reporterName: string;
  targetType: 'profile' | 'listing' | 'organization';
  targetId: string;
  targetLabel: string;
  reason: string;
  status: 'open' | 'reviewing' | 'resolved' | 'dismissed';
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VerificationRequest {
  id: string;
  ownerUid: string;
  ownerName: string;
  subjectType: 'student' | 'intern' | 'working' | 'organization';
  documentTypes: string[];
  status: 'pending' | 'demo_verified' | 'verified' | 'rejected';
  provider: string;
  isDemo: boolean;
  referenceCode: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  actorLabel: string;
  action: string;
  targetType: 'organization' | 'listing' | 'verification' | 'report' | 'booking' | 'payment' | 'settings';
  targetId: string;
  summary: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestBroker?: boolean;
  isError?: boolean;
  createdAt: string;
}

export interface LegalPageContent {
  privacy: string;
  safety: string;
  cancellation: string;
  terms: string;
}
