export const COMMUNITY_STORAGE_KEY = 'gobus-lk-community-v1';

export const COMMUNITY_REPORT_TYPES = [
  'Bus has arrived',
  'Bus is delayed',
  'Seats available',
  'Bus is overcrowded',
  'Bus breakdown',
  'Road disruption',
  'Incorrect information',
];

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
const DUPLICATE_WINDOW_MS = 5 * 60 * 1000;

export function loadLocalCommunityReports(
  storage = globalThis.localStorage,
  nowMs = Date.now()
) {
  try {
    const raw = storage?.getItem(COMMUNITY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (r) => r && (r.expiresAt > nowMs || r.verificationStatus === 'Resolved')
    );
  } catch {
    return [];
  }
}

export function saveLocalCommunityReports(reports, storage = globalThis.localStorage) {
  try {
    storage?.setItem(COMMUNITY_STORAGE_KEY, JSON.stringify(reports));
    return true;
  } catch {
    return false;
  }
}

export function submitCommunityReport({
  existingReports = [],
  tripId = null,
  stopId = null,
  reportType,
  description = '',
  nowMs = Date.now(),
}) {
  if (!COMMUNITY_REPORT_TYPES.includes(reportType)) {
    return { ok: false, error: 'Please select a valid report type.' };
  }
  if (!tripId && !stopId) {
    return { ok: false, error: 'Please select a bus or stop for this report.' };
  }
  const cleanDesc = (description || '').trim();
  if (cleanDesc.length > 240) {
    return { ok: false, error: 'Description must be 240 characters or fewer.' };
  }

  const isDuplicate = existingReports.some(
    (r) =>
      r.tripId === tripId &&
      r.stopId === stopId &&
      r.reportType === reportType &&
      nowMs - r.createdAt < DUPLICATE_WINDOW_MS
  );
  if (isDuplicate) {
    return {
      ok: false,
      error: 'A similar report was recently submitted. Please wait before submitting again.',
    };
  }

  const newReport = {
    id: `rep-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
    tripId,
    stopId,
    reportType,
    description: cleanDesc,
    createdAt: nowMs,
    expiresAt: nowMs + TWO_HOURS_MS,
    verificationStatus: 'Unconfirmed',
  };

  return {
    ok: true,
    report: newReport,
    reports: [newReport, ...existingReports],
  };
}

