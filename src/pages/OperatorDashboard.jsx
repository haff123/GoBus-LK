import { useMemo, useState } from 'react';
import { BarChart3, Download, ShieldAlert } from 'lucide-react';
import { useBus } from '../hooks/useBus';
import { useRealtimeLocations } from '../hooks/useRealtimeLocations';
import { ROUTES } from '../data/busData';
import { buildActiveDisruptions } from '../services/disruptionService';
import { loadLocalCommunityReports } from '../services/communityService';
import { buildOperatorCsv, computeOperatorMetrics } from '../services/operatorService';
import { loadLocalDemoBookings } from '../services/bookingService';
import ConnectionStatus from '../components/ConnectionStatus';

export default function OperatorDashboard() {
  const { buses, isCloudMode, connectionStatus, lastSyncedAt, retryCloudSync } =
    useBus();
  const { locationsByTripId } = useRealtimeLocations();

  const [routeFilter, setRouteFilter] = useState('all');
  const [reports] = useState(() => loadLocalCommunityReports());
  const [demoBookings] = useState(() => loadLocalDemoBookings());
  const [nowMs] = useState(() => Date.now());

  const bookingStats = useMemo(() => {
    const total = demoBookings.length;
    const confirmed = demoBookings.filter((b) => b.bookingStatus === 'Confirmed').length;
    const cancelled = demoBookings.filter((b) => b.bookingStatus === 'Cancelled').length;
    const rebooked = demoBookings.filter((b) => b.bookingStatus === 'Rebooked').length;
    const boarded = demoBookings.filter((b) => b.bookingStatus === 'Boarded').length;
    const reservedFare = demoBookings
      .filter((b) => b.bookingStatus !== 'Cancelled' && b.bookingStatus !== 'Rebooked')
      .reduce((s, b) => s + (b.totalFare || 0), 0);
    const collectedFare = demoBookings
      .filter((b) => b.paymentStatus === 'Paid')
      .reduce((s, b) => s + (b.totalFare || 0), 0);
    return { total, confirmed, cancelled, rebooked, boarded, reservedFare, collectedFare };
  }, [demoBookings]);

  const disruptions = useMemo(
    () => buildActiveDisruptions({ buses, nowMs }),
    [buses, nowMs]
  );

  const metrics = useMemo(
    () =>
      computeOperatorMetrics({
        buses,
        locationsByTripId,
        disruptions,
        communityReports: reports,
        routeFilter,
      }),
    [buses, locationsByTripId, disruptions, reports, routeFilter]
  );

  const handleExportCsv = () => {
    const scoped =
      routeFilter === 'all' ? buses : buses.filter((b) => b.routeId === routeFilter);
    const csv = buildOperatorCsv(scoped);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gobus-lk-operator-summary.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="animate-fade-in mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#059669]">
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            Transport Operator Analytics
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
            Operator Operations Overview
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Current snapshot metrics derived from active trips, delays, GPS
            sharing, and community reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ConnectionStatus
            status={connectionStatus}
            lastSyncedAt={lastSyncedAt}
            onRetry={retryCloudSync}
          />
          <button type="button" onClick={handleExportCsv} className="btn-primary text-xs">
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {!isCloudMode && (
        <div className="mb-6 flex items-center gap-2 rounded-2xl border border-[#F59E0B]/40 bg-amber-50 p-3.5 text-xs font-semibold text-amber-950">
          <ShieldAlert className="h-4 w-4 shrink-0 text-[#F59E0B]" />
          <span>
            Local Demo Mode: Showing current browser demonstration snapshot. Cloud
            mode enforces database-backed <code>operator_roles</code> authorization.
          </span>
        </div>
      )}

      {/* Route Filter */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <label
          htmlFor="op-route-filter"
          className="text-xs font-bold text-[#64748B] uppercase"
        >
          Filter by Route:
        </label>
        <select
          id="op-route-filter"
          value={routeFilter}
          onChange={(e) => setRouteFilter(e.target.value)}
          className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A]"
        >
          <option value="all">All Corridor Routes</option>
          {ROUTES.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Total Buses', value: metrics.totalBuses },
          { label: 'Active Trips', value: metrics.activeTrips },
          { label: 'Scheduled', value: metrics.scheduledTrips },
          { label: 'Delayed Trips', value: metrics.delayedTrips },
          { label: 'Avg Delay (min)', value: metrics.averageDelayMinutes },
          { label: 'GPS Sharing', value: metrics.gpsSharingVehicles },
          { label: 'Full Buses', value: metrics.fullBuses },
          { label: 'Completed', value: metrics.completedTrips },
          { label: 'Cancelled', value: metrics.cancelledTrips },
          { label: 'Disruptions', value: metrics.activeDisruptions },
          { label: 'Reports', value: metrics.communityReportsCount },
          { label: 'Unresolved', value: metrics.unresolvedReportsCount },
        ].map((kpi) => (
          <div key={kpi.label} className="card-surface p-4">
            <p className="text-[11px] font-bold text-[#64748B] uppercase">
              {kpi.label}
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Booking & Fare Summary */}
      <section className="card-surface mt-6 p-6">
        <h2 className="text-base font-extrabold text-[#0F172A]">
          Reservation &amp; Fare Collection Summary (Local Demo Snapshot)
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <p className="text-[10px] font-bold text-[#64748B] uppercase">Reservations</p>
            <p className="mt-1 text-lg font-extrabold">{bookingStats.total}</p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <p className="text-[10px] font-bold text-[#64748B] uppercase">Confirmed</p>
            <p className="mt-1 text-lg font-extrabold text-[#059669]">{bookingStats.confirmed}</p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <p className="text-[10px] font-bold text-[#64748B] uppercase">Boarded</p>
            <p className="mt-1 text-lg font-extrabold">{bookingStats.boarded}</p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <p className="text-[10px] font-bold text-[#64748B] uppercase">Cancelled / Rebooked</p>
            <p className="mt-1 text-lg font-extrabold">{bookingStats.cancelled + bookingStats.rebooked}</p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <p className="text-[10px] font-bold text-[#64748B] uppercase">Reserved Value</p>
            <p className="mt-1 text-lg font-extrabold">LKR {bookingStats.reservedFare}</p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <p className="text-[10px] font-bold text-[#64748B] uppercase">Collected Fares</p>
            <p className="mt-1 text-lg font-extrabold text-[#047857]">LKR {bookingStats.collectedFare}</p>
          </div>
        </div>
      </section>

      {/* Route Delay Breakdown Bar Chart */}
      <section className="card-surface mt-6 p-6">
        <h2 className="text-base font-extrabold text-[#0F172A]">
          Average Reported Delay by Route (Current Snapshot)
        </h2>
        <div className="mt-4 space-y-3">
          {metrics.routeBreakdown.map((r) => {
            const widthPct = Math.min(100, Math.round((r.avgDelay / 30) * 100));
            return (
              <div key={r.routeId} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold text-[#0F172A]">
                  <span>{r.routeName}</span>
                  <span>
                    {r.avgDelay} min avg ({r.delayedCount}/{r.tripCount} delayed)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#059669]"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

