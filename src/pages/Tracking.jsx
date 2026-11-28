import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  Bus,
  CheckCircle2,
  MapPin,
  Radio,
  Route as RouteIcon,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { useBus } from '../hooks/useBus';
import { useRealtimeLocations } from '../hooks/useRealtimeLocations';
import { ROUTE_MAP, STOP_MAP } from '../data/busData';
import { formatTimeClock } from '../utils/transitEngine';
import { resolveBusLocation } from '../utils/locationFreshness';
import BusMap from '../components/BusMap';
import MapLegend from '../components/MapLegend';
import RouteTimeline from '../components/RouteTimeline';
import ConnectionStatus from '../components/ConnectionStatus';
import GPSStatusIndicator from '../components/GPSStatusIndicator';

export default function Tracking() {
  const { buses, lastSyncedAt, connectionStatus, retryCloudSync } = useBus();
  const { locationsByTripId } = useRealtimeLocations();
  const [searchParams, setSearchParams] = useSearchParams();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  const urlBusId = searchParams.get('bus') || searchParams.get('busId') || '';

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // all | on-time | delayed | active
  const [resetTrigger, setResetTrigger] = useState(0);

  // Exclude completed & cancelled journeys from active tracking
  const trackableBuses = useMemo(
    () =>
      buses.filter(
        (b) => b.status !== 'Completed' && b.status !== 'Cancelled'
      ),
    [buses]
  );

  const filteredBuses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return trackableBuses.filter((bus) => {
      if (statusFilter === 'on-time' && bus.delayMinutes > 0) return false;
      if (statusFilter === 'delayed' && bus.delayMinutes === 0) return false;
      if (statusFilter === 'active' && bus.status !== 'Active') return false;
      if (q) {
        const matchesName = bus.name.toLowerCase().includes(q);
        const matchesReg = bus.registrationNumber.toLowerCase().includes(q);
        if (!matchesName && !matchesReg) return false;
      }
      return true;
    });
  }, [trackableBuses, query, statusFilter]);

  const urlBusInvalid =
    Boolean(urlBusId) && !trackableBuses.some((b) => b.id === urlBusId);

  const selectedBus = useMemo(() => {
    if (urlBusId) {
      const found = trackableBuses.find((b) => b.id === urlBusId);
      if (found) return found;
    }
    return filteredBuses[0] || trackableBuses[0] || null;
  }, [urlBusId, trackableBuses, filteredBuses]);

  const selectedRoute = selectedBus ? ROUTE_MAP[selectedBus.routeId] : null;
  const selectedCurrentStopId =
    selectedRoute?.stopIds[selectedBus?.currentStopIndex || 0] || selectedRoute?.stopIds[0];
  const selectedResolvedLocation = selectedBus
    ? resolveBusLocation(
        selectedBus,
        locationsByTripId[selectedBus.id],
        STOP_MAP[selectedCurrentStopId]?.coordinates,
        nowMs
      )
    : null;

  // Actual dashboard statistics
  const delayedCount = trackableBuses.filter((b) => b.delayMinutes > 0).length;
  const activeRouteCount = new Set(trackableBuses.map((b) => b.routeId)).size;

  const handleSelectBus = (busId) => {
    setSearchParams({ bus: busId });
  };

  const handleResetView = () => {
    setResetTrigger((n) => n + 1);
  };

  return (
    <div className="animate-fade-in mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#059669]">
            <Radio className="h-3.5 w-3.5" />
            Demo Tracking Dashboard
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
            Simulated Bus Tracking
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Inspect driver-reported stops, route progress, and reported delays across
            the Eastern Province corridor.
          </p>
        </div>

        {/* Actual Data Stats */}
        <div className="grid grid-cols-3 gap-2.5 text-center sm:flex sm:items-center">
          <div className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2">
            <p className="text-[10px] font-bold text-[#64748B] uppercase">
              Trackable
            </p>
            <p className="text-base font-extrabold text-[#0F172A]">
              {trackableBuses.length}
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2">
            <p className="text-[10px] font-bold text-[#64748B] uppercase">
              Delayed
            </p>
            <p className="text-base font-extrabold text-[#F59E0B]">
              {delayedCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2">
            <p className="text-[10px] font-bold text-[#64748B] uppercase">
              Routes
            </p>
            <p className="text-base font-extrabold text-[#059669]">
              {activeRouteCount}
            </p>
          </div>
        </div>
      </div>

      {/* Required Simulation Transparency Notice */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F59E0B]/40 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-950">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0 text-[#F59E0B]" />
          <span>
            Demo Tracking – Bus locations are simulated using driver-reported stops.
            This prototype does not use actual GPS tracking.
          </span>
        </div>
        <ConnectionStatus
          status={connectionStatus}
          lastSyncedAt={lastSyncedAt}
          onRetry={retryCloudSync}
        />
      </div>

      {/* Invalid / Unavailable URL Bus ID Warning */}
      {urlBusInvalid && (
        <div
          role="alert"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EF4444]/30 bg-rose-50 px-4 py-3 text-xs font-semibold text-[#B91C1C]"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#EF4444]" />
            <span>
              The requested bus (<strong>{urlBusId}</strong>) is unavailable,
              completed, or cancelled. Showing an active trackable bus instead.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSearchParams({})}
            className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-[#0F172A] ring-1 ring-[#E2E8F0] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Two-Column Desktop / Stacked Mobile Layout */}
      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        {/* Left Column: Search, Filters & Bus List */}
        <aside className="space-y-4">
          <div className="card-surface p-4">
            <label htmlFor="track-bus-search" className="sr-only">
              Search by bus name or registration number
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                id="track-bus-search"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search bus name or reg. number..."
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2.5 pr-3 pl-9 text-sm font-medium text-[#0F172A] focus:border-[#059669] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: 'All' },
                { id: 'on-time', label: 'On Time' },
                { id: 'delayed', label: 'Delayed' },
                { id: 'active', label: 'Active' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-[#059669] text-white'
                      : 'bg-[#F8FAFC] text-[#0F172A] ring-1 ring-[#E2E8F0] hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filteredBuses.length === 0 ? (
              <div className="card-surface p-6 text-center text-sm text-[#64748B]">
                No trackable buses match your filter.
              </div>
            ) : (
              filteredBuses.map((bus) => {
                const route = ROUTE_MAP[bus.routeId];
                const stopId =
                  route?.stopIds[bus.currentStopIndex] || route?.stopIds[0];
                const stopName = STOP_MAP[stopId]?.name || stopId;
                const isSelected = selectedBus?.id === bus.id;
                const isDelayed = bus.delayMinutes > 0;

                return (
                  <button
                    key={bus.id}
                    type="button"
                    onClick={() => handleSelectBus(bus.id)}
                    className={`card-surface w-full p-4 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'ring-2 ring-[#2563EB] bg-blue-50/30'
                        : 'hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-[#0F172A]">
                            {bus.name}
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-[#0F172A]">
                            {bus.registrationNumber}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#64748B]">
                          {route?.name}
                        </p>
                      </div>

                      {isDelayed ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200">
                          <AlertTriangle className="h-3 w-3 text-[#F59E0B]" />
                          +{bus.delayMinutes}m
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-[#16A34A] ring-1 ring-emerald-200">
                          <CheckCircle2 className="h-3 w-3" />
                          On Time
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                      <span className="inline-flex items-center gap-1 font-medium text-[#0F172A]">
                        <MapPin className="h-3.5 w-3.5 text-[#059669]" />
                        {stopName}
                      </span>
                      <span>
                        {bus.status} • Crowd: {bus.crowdLevel}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Column: Interactive Map, Legend & Route Timeline */}
        <div className="space-y-5">
          <BusMap
            buses={filteredBuses}
            selectedBus={selectedBus}
            locationsByTripId={locationsByTripId}
            nowMs={nowMs}
            onSelectBus={handleSelectBus}
            resetTrigger={resetTrigger}
            onResetView={handleResetView}
          />

          <MapLegend />

          {selectedBus && selectedRoute && (
            <div className="grid gap-5 xl:grid-cols-2">
              {/* Selected Bus Details Card */}
              <div className="card-surface p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Bus className="h-5 w-5 text-[#2563EB]" />
                    <h2 className="text-base font-extrabold text-[#0F172A]">
                      Selected Bus Details
                    </h2>
                  </div>
                  <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-bold text-[#0F172A]">
                    {selectedBus.registrationNumber}
                  </span>
                </div>

                <div className="mt-4">
                  <GPSStatusIndicator resolvedLocation={selectedResolvedLocation} />
                </div>

                <dl className="mt-4 space-y-2.5 text-xs sm:text-sm">
                  <div className="flex justify-between gap-2 border-b border-[#E2E8F0] pb-2">
                    <dt className="text-[#64748B]">Bus Name</dt>
                    <dd className="font-bold text-[#0F172A]">
                      {selectedBus.name} ({selectedBus.type})
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 border-b border-[#E2E8F0] pb-2">
                    <dt className="text-[#64748B]">Assigned Route</dt>
                    <dd className="font-bold text-[#0F172A]">
                      {selectedRoute.name}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 border-b border-[#E2E8F0] pb-2">
                    <dt className="text-[#64748B]">Journey Status</dt>
                    <dd className="font-bold text-[#0F172A]">
                      {selectedBus.status}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 border-b border-[#E2E8F0] pb-2">
                    <dt className="text-[#64748B]">Reported Delay</dt>
                    <dd className="font-bold text-[#0F172A]">
                      {selectedBus.delayMinutes > 0
                        ? `+${selectedBus.delayMinutes} min${
                            selectedBus.delayReason
                              ? ` (${selectedBus.delayReason})`
                              : ''
                          }`
                        : 'No Delay (0 min)'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 border-b border-[#E2E8F0] pb-2">
                    <dt className="text-[#64748B]">Crowd Level</dt>
                    <dd className="font-bold text-[#0F172A]">
                      {selectedBus.crowdLevel}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#64748B]">Last Updated</dt>
                    <dd className="font-bold text-[#0F172A]">
                      {formatTimeClock(selectedBus.lastUpdated)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-5 flex flex-wrap gap-2">
                  <Link
                    to={`/find-bus?from=${selectedRoute.startStopId}&to=${selectedRoute.destinationStopId}`}
                    className="btn-primary text-xs"
                  >
                    <RouteIcon className="h-3.5 w-3.5" />
                    Compare on Passenger Dashboard
                  </Link>
                  <Link to="/driver" className="btn-secondary text-xs">
                    Update in Driver Dashboard
                  </Link>
                </div>
              </div>

              {/* Route Timeline Fallback & Live Progress */}
              <RouteTimeline
                route={selectedRoute}
                currentStopIndex={selectedBus.currentStopIndex}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
