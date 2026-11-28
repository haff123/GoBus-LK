import { ROUTE_MAP, ROUTES } from '../data/busData';

/**
 * Computes actual snapshot operational metrics from current buses, GPS locations,
 * disruptions, and community reports. Never fabricates passenger counts.
 */
export function computeOperatorMetrics({
  buses = [],
  locationsByTripId = {},
  disruptions = [],
  communityReports = [],
  routeFilter = 'all',
}) {
  const scopedBuses =
    routeFilter === 'all'
      ? buses
      : buses.filter((b) => b.routeId === routeFilter);

  const totalBuses = scopedBuses.length;
  const scheduledTrips = scopedBuses.filter((b) => b.status === 'Scheduled').length;
  const activeTrips = scopedBuses.filter((b) => b.status === 'Active').length;
  const completedTrips = scopedBuses.filter((b) => b.status === 'Completed').length;
  const cancelledTrips = scopedBuses.filter((b) => b.status === 'Cancelled').length;
  const delayedTrips = scopedBuses.filter((b) => (b.delayMinutes || 0) > 0).length;
  const fullBuses = scopedBuses.filter((b) => b.crowdLevel === 'Full').length;

  const totalDelay = scopedBuses.reduce(
    (sum, b) => sum + (Number(b.delayMinutes) || 0),
    0
  );
  const averageDelayMinutes =
    totalBuses > 0 ? Math.round((totalDelay / totalBuses) * 10) / 10 : 0;

  const gpsSharingVehicles = scopedBuses.filter(
    (b) => locationsByTripId[b.id]?.sharingActive
  ).length;

  const activeDisruptions = disruptions.filter((d) =>
    routeFilter === 'all' ? true : d.routeId === routeFilter
  ).length;

  const unresolvedReportsCount = communityReports.filter(
    (r) => r.verificationStatus !== 'Resolved'
  ).length;

  const routeBreakdown = ROUTES.filter((r) =>
    routeFilter === 'all' ? true : r.id === routeFilter
  ).map((route) => {
    const routeBuses = scopedBuses.filter((b) => b.routeId === route.id);
    const delaySum = routeBuses.reduce((s, b) => s + (b.delayMinutes || 0), 0);
    return {
      routeId: route.id,
      routeName: route.name,
      tripCount: routeBuses.length,
      delayedCount: routeBuses.filter((b) => (b.delayMinutes || 0) > 0).length,
      avgDelay:
        routeBuses.length > 0
          ? Math.round((delaySum / routeBuses.length) * 10) / 10
          : 0,
    };
  });

  return {
    totalBuses,
    scheduledTrips,
    activeTrips,
    completedTrips,
    cancelledTrips,
    delayedTrips,
    averageDelayMinutes,
    fullBuses,
    activeDisruptions,
    gpsSharingVehicles,
    communityReportsCount: communityReports.length,
    unresolvedReportsCount,
    routeBreakdown,
  };
}

export function buildOperatorCsv(buses = []) {
  const header = [
    'Route',
    'Bus Name',
    'Registration',
    'Status',
    'Reported Delay (min)',
    'Crowd Level',
    'Last Updated',
  ].join(',');

  const rows = buses.map((b) => {
    const routeName = ROUTE_MAP[b.routeId]?.name || b.routeId;
    const cols = [
      `"${routeName}"`,
      `"${b.name}"`,
      `"${b.registrationNumber}"`,
      `"${b.status}"`,
      b.delayMinutes || 0,
      `"${b.crowdLevel}"`,
      `"${new Date(b.lastUpdated || Date.now()).toISOString()}"`,
    ];
    return cols.join(',');
  });

  return [header, ...rows].join('\n');
}

