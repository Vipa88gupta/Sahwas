import type { CurrencyCode, PlatformSettings, RegionCode } from '../types';

export interface RegionConfig {
  code: RegionCode;
  label: string;
  defaultCurrency: CurrencyCode;
  supportedLanguages: ('en' | 'hi')[];
  cities: {
    name: string;
    areas: string[];
  }[];
}

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  locale: string;
  label: string;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: { code: 'INR', symbol: '₹', locale: 'en-IN', label: 'INR (₹)' },
  USD: { code: 'USD', symbol: '$', locale: 'en-US', label: 'USD ($)' },
  GBP: { code: 'GBP', symbol: '£', locale: 'en-GB', label: 'GBP (£)' },
};

// Structured to add more regions (e.g., SG, GB, AE) without changing core app components
export const REGIONS: Record<RegionCode, RegionConfig> = {
  IN: {
    code: 'IN',
    label: 'India',
    defaultCurrency: 'INR',
    supportedLanguages: ['en', 'hi'],
    cities: [
      {
        name: 'Bengaluru',
        areas: ['Koramangala', 'Malleshwaram', 'Indiranagar', 'HSR Layout', 'Electronic City', 'Whitefield'],
      },
      {
        name: 'New Delhi',
        areas: ['Hauz Khas', 'Saket', 'Malviya Nagar', 'North Campus', 'Vasant Vihar'],
      },
      {
        name: 'Mumbai',
        areas: ['Powai', 'Andheri West', 'Bandra East', 'Lower Parel', 'Dadar'],
      },
      {
        name: 'Hyderabad',
        areas: ['Gachibowli', 'Kondapur', 'Madhapur', 'Banjara Hills', 'Kukatpally'],
      },
      {
        name: 'Pune',
        areas: ['Hinjewadi', 'Viman Nagar', 'Baner', 'Kothrud', 'Koregaon Park'],
      },
    ],
  },
};

export const ALL_AMENITIES = [
  'Wi-Fi',
  'Study Desk',
  'AC',
  'Laundry',
  'Power Backup',
  'Meals Included',
  'Attached Bath',
  'Kitchen Access',
  'Security Guard',
  'Biometric Entry',
  'Gym',
  'Parking',
] as const;

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  bookingFeeRatePct: 5,
  platformSplitPct: 60,
  instituteSplitPct: 40,
  refundWindowHours: 72,
  payoutReleaseDelayHours: 72,
  defaultRegion: 'IN',
  defaultCurrency: 'INR',
};

export function formatMoney(amount: number, currency: CurrencyCode = 'INR'): string {
  const cfg = CURRENCIES[currency] ?? CURRENCIES.INR;
  return new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency: cfg.code,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function calculateFeeBreakdown(seatLockAmount: number, settings: PlatformSettings) {
  const feeRatePct = Math.max(0, Math.min(25, Number(settings.bookingFeeRatePct) || 5));
  const platformSplitPct = Math.max(0, Math.min(100, Number(settings.platformSplitPct) || 60));
  const instituteSplitPct = Math.max(0, 100 - platformSplitPct);

  const feeAmount = Math.round((seatLockAmount * feeRatePct) / 100);
  const platformShare = Math.round((feeAmount * platformSplitPct) / 100);
  const instituteShare = feeAmount - platformShare;
  const totalDue = seatLockAmount + feeAmount;

  return {
    seatLockAmount,
    feeRatePct,
    feeAmount,
    platformSplitPct,
    instituteSplitPct,
    platformShare,
    instituteShare,
    totalDue,
  };
}
