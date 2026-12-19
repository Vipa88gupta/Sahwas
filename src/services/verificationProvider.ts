import type { VerificationStatus } from '../types';

export interface VerificationSubmissionInput {
  ownerUid: string;
  subjectType: 'student' | 'intern' | 'working' | 'organization';
  documentTypes: string[];
  declaredLastFourRef?: string; // Optional non-sensitive demo ref code only; NEVER raw ID images or full numbers
}

export interface VerificationProviderResult {
  provider: string;
  isDemo: boolean;
  status: Extract<VerificationStatus, 'pending' | 'demo_verified' | 'verified' | 'rejected'>;
  referenceCode: string;
  message: string;
}

/**
 * Provider-agnostic interface so a real KYC/KYB provider
 * (e.g., DigiLocker/Setu/HyperVerge/Persona/IDfy) can be plugged in server-side.
 */
export interface VerificationProvider {
  name: string;
  isDemo: boolean;
  initiate(input: VerificationSubmissionInput): Promise<VerificationProviderResult>;
}

export function getRequiredDocuments(subjectType: VerificationSubmissionInput['subjectType']): string[] {
  if (subjectType === 'student') return ['Government ID (provider session)', 'College / Student ID'];
  if (subjectType === 'organization') return ['Official government registration / entity document'];
  return ['Government ID (provider session)', 'Employer / Work ID'];
}

export async function initiateVerificationRequest(
  input: VerificationSubmissionInput,
): Promise<VerificationProviderResult> {
  const res = await fetch('/api/verify/initiate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Could not initiate verification request.');
  }
  return res.json();
}
