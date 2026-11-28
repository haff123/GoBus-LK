import { STOP_MAP } from '../data/busData';
import {
  clampBufferMinutes,
  clampWalkMinutes,
  getColomboDateTimeDefaults,
} from '../utils/journeyGuardian';

export const GUARDIAN_STORAGE_KEY = 'gobus-lk-guardian-v1';

export function createDefaultGuardianPreferences(nowMs = Date.now()) {
  const defaults = getColomboDateTimeDefaults(40, nowMs);
  return {
    fromStopId: 'kalmunai',
    toStopId: 'oluvil',
    walkToStopMinutes: 3,
    walkFromDestMinutes: 0,
    safetyBufferMinutes: 2,
    arriveBeforeEnabled: false,
    deadlineDate: defaults.dateStr,
    deadlineTime: defaults.timeStr,
    studentMode: false,
    activityType: 'Lecture',
    activityDate: defaults.dateStr,
    activityTime: defaults.timeStr,
    earlyArrivalMarginMinutes: 10,
    budgetEnabled: false,
    maxBudgetLKR: 100,
    preference: 'fastest',
    isMonitoring: false,
    monitoredBusId: null,
    monitoringActivatedAt: null,
  };
}

export function sanitizeGuardianPreferences(raw, nowMs = Date.now()) {
  const fallback = createDefaultGuardianPreferences(nowMs);
  if (!raw || typeof raw !== 'object') return fallback;

  const fromStopId = STOP_MAP[raw.fromStopId] ? raw.fromStopId : fallback.fromStopId;
  const toStopId =
    STOP_MAP[raw.toStopId] && raw.toStopId !== fromStopId
      ? raw.toStopId
      : fromStopId === 'oluvil'
      ? 'batticaloa'
      : 'oluvil';

  const validPrefs = ['fastest', 'cheapest', 'least-crowded', 'max-margin'];
  const validActivities = [
    'Lecture',
    'Examination',
    'Practical Session',
    'University Event',
    'Other',
  ];

  const parsedBudget = Number(raw.maxBudgetLKR);
  const maxBudgetLKR =
    Number.isFinite(parsedBudget) && parsedBudget >= 0
      ? Math.round(parsedBudget)
      : fallback.maxBudgetLKR;

  return {
    fromStopId,
    toStopId,
    walkToStopMinutes: clampWalkMinutes(raw.walkToStopMinutes, 3),
    walkFromDestMinutes: clampWalkMinutes(raw.walkFromDestMinutes, 0),
    safetyBufferMinutes: clampBufferMinutes(raw.safetyBufferMinutes, 2),
    arriveBeforeEnabled: Boolean(raw.arriveBeforeEnabled),
    deadlineDate:
      typeof raw.deadlineDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.deadlineDate)
        ? raw.deadlineDate
        : fallback.deadlineDate,
    deadlineTime:
      typeof raw.deadlineTime === 'string' && /^\d{2}:\d{2}$/.test(raw.deadlineTime)
        ? raw.deadlineTime
        : fallback.deadlineTime,
    studentMode: Boolean(raw.studentMode),
    activityType: validActivities.includes(raw.activityType)
      ? raw.activityType
      : 'Lecture',
    activityDate:
      typeof raw.activityDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.activityDate)
        ? raw.activityDate
        : fallback.activityDate,
    activityTime:
      typeof raw.activityTime === 'string' && /^\d{2}:\d{2}$/.test(raw.activityTime)
        ? raw.activityTime
        : fallback.activityTime,
    earlyArrivalMarginMinutes: clampBufferMinutes(raw.earlyArrivalMarginMinutes, 10),
    budgetEnabled: Boolean(raw.budgetEnabled),
    maxBudgetLKR,
    preference: validPrefs.includes(raw.preference) ? raw.preference : 'fastest',
    isMonitoring: Boolean(raw.isMonitoring),
    monitoredBusId: typeof raw.monitoredBusId === 'string' ? raw.monitoredBusId : null,
    monitoringActivatedAt: Number.isFinite(raw.monitoringActivatedAt)
      ? raw.monitoringActivatedAt
      : null,
  };
}

export function loadGuardianPreferences(
  storage = globalThis.localStorage,
  nowMs = Date.now()
) {
  try {
    const raw = storage?.getItem(GUARDIAN_STORAGE_KEY);
    if (!raw) {
      return { ok: true, preferences: createDefaultGuardianPreferences(nowMs), warning: '' };
    }
    const parsed = JSON.parse(raw);
    return {
      ok: true,
      preferences: sanitizeGuardianPreferences(parsed, nowMs),
      warning: '',
    };
  } catch {
    return {
      ok: false,
      preferences: createDefaultGuardianPreferences(nowMs),
      warning: 'Saved Journey Guardian preferences were invalid and have been reset.',
    };
  }
}

export function saveGuardianPreferences(prefs, storage = globalThis.localStorage) {
  try {
    if (!storage) {
      return {
        ok: false,
        warning: 'Browser storage unavailable; preferences kept in memory only.',
      };
    }
    storage.setItem(GUARDIAN_STORAGE_KEY, JSON.stringify(prefs));
    return { ok: true, warning: '' };
  } catch {
    return {
      ok: false,
      warning: 'Unable to save Journey Guardian preferences to browser storage.',
    };
  }
}

export function clearGuardianPreferences(storage = globalThis.localStorage) {
  try {
    storage?.removeItem(GUARDIAN_STORAGE_KEY);
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

