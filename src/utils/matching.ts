import type { LifestylePreferences, MatchResult, RoommateProfile, RoommateRequirement } from '../types';

function daysBetween(a: string, b: string): number {
  const da = new Date(a).getTime();
  const db = new Date(b).getTime();
  if (Number.isNaN(da) || Number.isNaN(db)) return 999;
  return Math.abs(da - db) / (1000 * 60 * 60 * 24);
}

function budgetOverlapRatio(minA: number, maxA: number, minB: number, maxB: number): number {
  const lowA = Math.min(minA, maxA);
  const highA = Math.max(minA, maxA);
  const lowB = Math.min(minB, maxB);
  const highB = Math.max(minB, maxB);

  const overlapStart = Math.max(lowA, lowB);
  const overlapEnd = Math.min(highA, highB);
  if (overlapEnd >= overlapStart) {
    const overlap = overlapEnd - overlapStart;
    const minSpan = Math.max(1, Math.min(highA - lowA || 1000, highB - lowB || 1000));
    return Math.min(1, 0.65 + 0.35 * (overlap / minSpan));
  }

  const gap = overlapStart - overlapEnd;
  const scale = Math.max(4000, (highA + highB) / 4);
  return Math.max(0, 1 - gap / scale);
}

const LIFESTYLE_KEYS: { key: keyof LifestylePreferences; label: string }[] = [
  { key: 'sleepSchedule', label: 'matching sleep schedule' },
  { key: 'cleanliness', label: 'similar cleanliness habits' },
  { key: 'guests', label: 'aligned guest policy' },
  { key: 'smoking', label: 'matching smoking preference' },
  { key: 'foodHabit', label: 'compatible food habits' },
  { key: 'pets', label: 'aligned pet preference' },
  { key: 'noise', label: 'similar noise preference' },
  { key: 'sharedSpace', label: 'matching shared-space style' },
];

export function matchTopRoommates(
  requirement: RoommateRequirement,
  candidates: RoommateProfile[],
  currentUid: string,
  blockedUids: Set<string>,
  unmatchedUids: Set<string>,
): MatchResult[] {
  const reqCity = requirement.city.trim().toLowerCase();
  const reqAreas = new Set(requirement.preferredAreas.map((a) => a.trim().toLowerCase()).filter(Boolean));

  const eligible = candidates.filter((c) => {
    if (c.uid === currentUid) return false;
    if (blockedUids.has(c.uid)) return false;
    if (unmatchedUids.has(c.uid)) return false;
    if (c.city.trim().toLowerCase() !== reqCity) return false;
    return true;
  });

  const scored: MatchResult[] = eligible.map((candidate) => {
    const reasons: string[] = [];

    // 1. Location (25 points)
    const candAreas = candidate.preferredAreas.map((a) => a.trim().toLowerCase());
    const areaOverlap = candAreas.filter((a) => reqAreas.has(a));
    let locationScore = 13; // Same city baseline
    if (reqAreas.size === 0) {
      locationScore = 20;
      reasons.push(`Same city (${candidate.city})`);
    } else if (areaOverlap.length > 0) {
      locationScore = Math.min(25, 20 + areaOverlap.length * 2.5);
      reasons.push(`Overlapping area (${candidate.preferredAreas.find((a) => reqAreas.has(a.toLowerCase()))})`);
    } else {
      reasons.push(`Same city (${candidate.city})`);
    }

    // 2. Budget (25 points)
    const bRatio = budgetOverlapRatio(
      requirement.budgetMin,
      requirement.budgetMax,
      candidate.budgetMin,
      candidate.budgetMax,
    );
    const budgetScore = Math.round(bRatio * 25);
    if (bRatio >= 0.65) {
      reasons.push('Similar budget range');
    }

    // 3. Lifestyle (25 points)
    let lifestyleMatches = 0;
    const matchedLabels: string[] = [];
    for (const item of LIFESTYLE_KEYS) {
      if (requirement.lifestyle[item.key] === candidate.lifestyle[item.key]) {
        lifestyleMatches += 1;
        matchedLabels.push(item.label);
      }
    }
    const lifestyleScore = Math.round((lifestyleMatches / LIFESTYLE_KEYS.length) * 25);
    if (matchedLabels.length > 0) {
      reasons.push(capitalizeFirst(matchedLabels[0]));
      if (matchedLabels.length > 1) {
        reasons.push(capitalizeFirst(matchedLabels[1]));
      }
    }

    // 4. Move-in date compatibility (25 points)
    const diffDays = daysBetween(requirement.moveInDate, candidate.moveInDate);
    const combinedFlex = Math.max(3, (requirement.flexibilityDays || 0) + (candidate.flexibilityDays || 0));
    let dateScore = 0;
    if (diffDays <= combinedFlex) {
      dateScore = 25;
      reasons.push('Move-in dates align');
    } else if (diffDays <= combinedFlex + 14) {
      dateScore = Math.round(25 * (1 - (diffDays - combinedFlex) / 20));
      reasons.push('Close move-in timing');
    } else {
      dateScore = Math.max(2, Math.round(12 - diffDays / 10));
    }

    // Tie-breaker preference: same selected institute/employer when compatibility is similar
    const sameInstituteBonus =
      Boolean(requirement.orgId) && candidate.orgId === requirement.orgId;
    if (sameInstituteBonus) {
      reasons.unshift('Same selected institute / employer');
    }

    const totalScore = Math.min(100, Math.round(locationScore + budgetScore + lifestyleScore + dateScore));

    return {
      profile: candidate,
      breakdown: {
        locationScore: Math.round(locationScore),
        budgetScore,
        lifestyleScore,
        dateScore,
        sameInstituteBonus,
        totalScore,
        reasons: reasons.slice(0, 4),
      },
    };
  });

  // Sort by score; if within 4 points, prefer same institute/employer
  scored.sort((a, b) => {
    const scoreDiff = Math.abs(a.breakdown.totalScore - b.breakdown.totalScore);
    if (scoreDiff <= 4 && a.breakdown.sameInstituteBonus !== b.breakdown.sameInstituteBonus) {
      return a.breakdown.sameInstituteBonus ? -1 : 1;
    }
    return b.breakdown.totalScore - a.breakdown.totalScore;
  });

  return scored.slice(0, 3);
}

function capitalizeFirst(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
