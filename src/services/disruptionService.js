import { ROUTE_MAP } from '../data/busData';

/**
 * Derives active operational disruptions from current bus states and optional cloud disruptions.
 * Never infers a breakdown merely because GPS sharing stopped.
 */
export function buildActiveDisruptions({
  buses = [],
  cloudDisruptions = [],
  nowMs = Date.now(),
}) {
  const list = [];

  for (const d of cloudDisruptions) {
    if (!d || d.status === 'Resolved' || d.status === 'Expired') continue;
    if (d.expiresAt && d.expiresAt <= nowMs) continue;
    list.push(d);
  }

  for (const bus of buses) {
    const route = ROUTE_MAP[bus.routeId];
    const routeName = route?.name || bus.routeId;

    if (bus.status === 'Cancelled') {
      list.push({
        id: `auto-cancel-${bus.id}`,
        tripId: bus.id,
        busName: bus.name,
        routeId: bus.routeId,
        routeName,
        disruptionType: 'Service cancellation',
        severity: 'High',
        status: 'Active',
        description: `${bus.name} (${bus.registrationNumber}) has been cancelled.`,
        updatedAt: bus.lastUpdated,
        suggestedAction: 'Search for the next available bus on this corridor.',
      });
    } else if ((bus.delayMinutes || 0) > 0) {
      list.push({
        id: `auto-delay-${bus.id}`,
        tripId: bus.id,
        busName: bus.name,
        routeId: bus.routeId,
        routeName,
        disruptionType: 'Traffic delay',
        severity: bus.delayMinutes >= 15 ? 'High' : 'Medium',
        status: 'Active',
        description: `${bus.name} reported a +${bus.delayMinutes} min delay${
          bus.delayReason ? ` (${bus.delayReason})` : ''
        }.`,
        updatedAt: bus.lastUpdated,
        suggestedAction: 'Check Journey Guardian for faster alternatives.',
      });
    } else if (bus.crowdLevel === 'Full' && bus.status !== 'Completed') {
      list.push({
        id: `auto-full-${bus.id}`,
        tripId: bus.id,
        busName: bus.name,
        routeId: bus.routeId,
        routeName,
        disruptionType: 'Overcrowding',
        severity: 'Low',
        status: 'Active',
        description: `${bus.name} is currently reported as Full.`,
        updatedAt: bus.lastUpdated,
        suggestedAction: 'Consider non-Full buses on the same route.',
      });
    }
  }

  return list;
}

