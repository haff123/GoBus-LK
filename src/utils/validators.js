import { ROUTE_MAP } from '../data/busData';

export const VALID_STATUSES = ['Scheduled', 'Active', 'Completed', 'Cancelled'];
export const VALID_CROWD_LEVELS = ['Low', 'Medium', 'Full'];

export const ALLOWED_STATUS_TRANSITIONS = {
  Scheduled: ['Scheduled', 'Active', 'Cancelled'],
  Active: ['Active', 'Completed', 'Cancelled'],
  Completed: ['Completed'],
  Cancelled: ['Cancelled'],
};

export function isValidStatusTransition(currentStatus, nextStatus) {
  if (!VALID_STATUSES.includes(currentStatus) || !VALID_STATUSES.includes(nextStatus)) {
    return false;
  }
  return ALLOWED_STATUS_TRANSITIONS[currentStatus].includes(nextStatus);
}

export function isValidOptionalGpsFields(bus) {
  if (bus.latitude !== undefined && bus.latitude !== null && !Number.isFinite(bus.latitude)) {
    return false;
  }
  if (bus.longitude !== undefined && bus.longitude !== null && !Number.isFinite(bus.longitude)) {
    return false;
  }
  if (
    bus.accuracyMeters !== undefined &&
    bus.accuracyMeters !== null &&
    (!Number.isFinite(bus.accuracyMeters) || bus.accuracyMeters < 0)
  ) {
    return false;
  }
  if (
    bus.locationUpdatedAt !== undefined &&
    bus.locationUpdatedAt !== null &&
    !Number.isFinite(bus.locationUpdatedAt)
  ) {
    return false;
  }
  return true;
}

export function isValidBusRecord(bus) {
  if (!bus || typeof bus !== 'object') return false;
  if (typeof bus.id !== 'string' || !bus.id.trim()) return false;
  if (typeof bus.routeId !== 'string' || !ROUTE_MAP[bus.routeId]) return false;
  if (!Number.isFinite(bus.scheduledStartTime)) return false;
  if (!Array.isArray(bus.stopOffsets) || bus.stopOffsets.length === 0) return false;
  if (!VALID_STATUSES.includes(bus.status)) return false;
  if (!VALID_CROWD_LEVELS.includes(bus.crowdLevel)) return false;

  const route = ROUTE_MAP[bus.routeId];
  const stopIdx = bus.currentStopIndex;
  if (!Number.isInteger(stopIdx) || stopIdx < 0 || stopIdx >= route.stopIds.length) {
    return false;
  }

  if (
    bus.delayMinutes !== undefined &&
    (!Number.isFinite(bus.delayMinutes) || bus.delayMinutes < 0 || bus.delayMinutes > 180)
  ) {
    return false;
  }

  return isValidOptionalGpsFields(bus);
}

export function validateDelayInput(value) {
  if (value === '' || value === null || value === undefined) {
    return { ok: false, error: 'Delay value is required.' };
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0 || num > 180) {
    return { ok: false, error: 'Delay must be between 0 and 180 minutes.' };
  }
  return { ok: true, value: Math.round(num) };
}

export function validateBusUpdate(existingBus, patch) {
  if (!existingBus) {
    return { ok: false, error: 'Selected bus record was not found.' };
  }
  if (!patch || typeof patch !== 'object') {
    return { ok: false, error: 'Invalid update payload.' };
  }

  const route = ROUTE_MAP[existingBus.routeId];
  if (!route) {
    return { ok: false, error: 'Assigned route does not exist.' };
  }

  if (patch.status !== undefined) {
    if (!isValidStatusTransition(existingBus.status, patch.status)) {
      return {
        ok: false,
        error: `Cannot transition journey from ${existingBus.status} to ${patch.status}.`,
      };
    }
  }

  if (patch.crowdLevel !== undefined && !VALID_CROWD_LEVELS.includes(patch.crowdLevel)) {
    return { ok: false, error: `Invalid crowd level: ${patch.crowdLevel}.` };
  }

  if (patch.delayMinutes !== undefined) {
    const delayCheck = validateDelayInput(patch.delayMinutes);
    if (!delayCheck.ok) return delayCheck;
  }

  if (patch.currentStopIndex !== undefined) {
    const idx = Number(patch.currentStopIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx >= route.stopIds.length) {
      return { ok: false, error: 'Selected stop is outside the assigned route.' };
    }
    if (existingBus.status === 'Active' && idx < existingBus.currentStopIndex) {
      return {
        ok: false,
        error: 'Cannot move backward to an earlier stop during an active journey.',
      };
    }
  }

  return { ok: true };
}

