import type { DeadlineItem, SavedUniversityAsset, UniversityProfile } from '../types/universe';

export type DeadlineUrgency = 'urgent' | 'soon' | 'upcoming';

export interface ResolvedDeadlineAlert {
  alertKey: string;
  universityId: string;
  universityName: string;
  universityShortName: string;
  university: UniversityProfile;
  label: string;
  category: 'Scholarship' | 'Admission' | 'Custom';
  deadlineIso: string;
  daysRemaining: number;
  urgency: DeadlineUrgency;
  note?: string;
  isLiveVerified: boolean;
}

const MONTH_INDEX: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

function toStartOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDateLocal(iso: string): Date | null {
  const match = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dt = new Date(year, month, day);
  if (dt.getFullYear() !== year || dt.getMonth() !== month || dt.getDate() !== day) {
    return null;
  }
  return dt;
}

/**
 * Resolves a human-readable deadline string (e.g. "Dec 1–15", "February 15", "October 31")
 * into the next upcoming YYYY-MM-DD relative to `referenceDate`.
 */
export function inferUpcomingDeadlineIso(rawNote: string, referenceDate = new Date()): string | null {
  const text = rawNote.trim();
  if (!text) return null;

  // 1. Direct ISO date inside text
  const isoMatch = text.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (isoMatch) {
    const parsed = parseIsoDateLocal(isoMatch[1]);
    if (parsed) return formatIsoDate(parsed);
  }

  const today = toStartOfDay(referenceDate);

  // 2. "Month Day" e.g., "Feb 15", "Dec 1–15" -> pick Dec 15 or Dec 1, "October 31"
  const monthDayRegex =
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s*[–-]\s*(\d{1,2}))?/i;
  const md = text.match(monthDayRegex);
  if (md) {
    const month = MONTH_INDEX[md[1].toLowerCase()];
    const day = Number(md[3] ?? md[2]);
    if (month !== undefined && day >= 1 && day <= 31) {
      let candidate = new Date(today.getFullYear(), month, day);
      if (candidate.getTime() < today.getTime()) {
        candidate = new Date(today.getFullYear() + 1, month, day);
      }
      return formatIsoDate(candidate);
    }
  }

  // 3. "Month" only (without explicit day) e.g., "December or January graduate deadline" -> pick 15th of first month
  const monthOnlyRegex =
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i;
  const mo = text.match(monthOnlyRegex);
  if (mo && !/verify live/i.test(text)) {
    const month = MONTH_INDEX[mo[1].toLowerCase()];
    if (month !== undefined) {
      let candidate = new Date(today.getFullYear(), month, 28);
      if (candidate.getTime() < today.getTime()) {
        candidate = new Date(today.getFullYear() + 1, month, 28);
      }
      return formatIsoDate(candidate);
    }
  }

  return null;
}

export function getDaysRemaining(deadlineIso: string, referenceDate = new Date()): number | null {
  const parsed = parseIsoDateLocal(deadlineIso);
  if (!parsed) return null;
  const today = toStartOfDay(referenceDate);
  const diffMs = parsed.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function formatDeadlineCountdown(daysRemaining: number): string {
  if (daysRemaining < 0) return `Ended ${Math.abs(daysRemaining)}d ago`;
  if (daysRemaining === 0) return 'Closes Today';
  if (daysRemaining === 1) return 'Closes Tomorrow';
  return `${daysRemaining} days left`;
}

export function formatFriendlyDate(iso: string): string {
  const parsed = parseIsoDateLocal(iso);
  if (!parsed) return iso;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function extractDeadlinesForUniversity(
  university: UniversityProfile,
  customDeadlines: DeadlineItem[] = [],
  referenceDate = new Date()
): ResolvedDeadlineAlert[] {
  const results: ResolvedDeadlineAlert[] = [];
  const seenKeys = new Set<string>();
  const isLiveVerified = Boolean(university.verifiedAt);

  const pushIfValid = (
    label: string,
    deadlineIso: string | null | undefined,
    category: 'Scholarship' | 'Admission' | 'Custom',
    note?: string
  ) => {
    if (!deadlineIso) return;
    const days = getDaysRemaining(deadlineIso, referenceDate);
    if (days === null || days < 0) return;

    const dedupeKey = `${university.id}::${label.toLowerCase()}::${deadlineIso}`;
    if (seenKeys.has(dedupeKey)) return;
    seenKeys.add(dedupeKey);

    const urgency: DeadlineUrgency =
      days <= 14 ? 'urgent' : days <= 45 ? 'soon' : 'upcoming';

    results.push({
      alertKey: dedupeKey,
      universityId: university.id,
      universityName: university.name,
      universityShortName: university.shortName,
      university,
      label,
      category,
      deadlineIso,
      daysRemaining: days,
      urgency,
      note,
      isLiveVerified,
    });
  };

  // 1. Custom deadlines pinned by student in My Assets
  for (const custom of customDeadlines) {
    pushIfValid(custom.label, custom.deadlineIso, custom.category || 'Custom', custom.note);
  }

  // 2. Structured applicationDeadlines returned by live verification
  if (Array.isArray(university.applicationDeadlines)) {
    for (const item of university.applicationDeadlines) {
      pushIfValid(item.label, item.deadlineIso, item.category || 'Admission', item.note);
    }
  }

  // 3. Scholarship deadlines (explicit deadlineIso or inferred from deadlineNote)
  for (const sch of university.scholarships) {
    const iso = sch.deadlineIso || inferUpcomingDeadlineIso(sch.deadlineNote, referenceDate);
    pushIfValid(sch.name, iso, 'Scholarship', sch.deadlineNote);
  }

  // 4. Admission timeline milestones with explicit dates
  for (const step of university.howToGetIn.applicationTimeline) {
    const colonIdx = step.indexOf(':');
    const datePart = colonIdx > 0 ? step.slice(0, colonIdx) : step;
    const labelPart = colonIdx > 0 ? step.slice(colonIdx + 1).trim() : step;
    // Only extract timeline entries with an explicit day number (e.g. "November 1", "January 15", "May 31")
    if (/\b\d{1,2}\b/.test(datePart)) {
      const iso = inferUpcomingDeadlineIso(datePart, referenceDate);
      if (iso) {
        pushIfValid(
          labelPart.length > 56 ? `${labelPart.slice(0, 53)}…` : labelPart,
          iso,
          'Admission',
          datePart.trim()
        );
      }
    }
  }

  results.sort((a, b) => a.daysRemaining - b.daysRemaining);
  return results;
}

export function getAllSavedDeadlineAlerts(
  savedUniversities: SavedUniversityAsset[],
  maxDaysWindow = 45,
  referenceDate = new Date()
): ResolvedDeadlineAlert[] {
  const alerts: ResolvedDeadlineAlert[] = [];
  for (const asset of savedUniversities) {
    const items = extractDeadlinesForUniversity(
      asset.university,
      asset.customDeadlines ?? [],
      referenceDate
    );
    for (const item of items) {
      if (item.daysRemaining <= maxDaysWindow) {
        alerts.push(item);
      }
    }
  }
  alerts.sort((a, b) => a.daysRemaining - b.daysRemaining);
  return alerts;
}
