import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Bus,
  CheckCircle2,
  Clock,
  MapPin,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { useBus } from '../hooks/useBus';
import { useRealtimeLocations } from '../hooks/useRealtimeLocations';
import { ROUTES, STOP_MAP } from '../data/busData';
import { getUpcomingBusesForStop } from '../utils/qrStopUtils';
import { resolveBusLocation } from '../utils/locationFreshness';
import ConnectionStatus from '../components/ConnectionStatus';

export default function StopDetail() {
  const { stopId } = useParams();
  const { stops, buses, connectionStatus, lastSyncedAt, retryCloudSync } = useBus();
  const { locationsByTripId } = useRealtimeLocations();
  const [destinationStopId, setDestinationStopId] = useState('');
  const [nowMs] = useState(() => Date.now());

  const stop = STOP_MAP[stopId] || null;

  const servingRoutes = useMemo(
    () => (stop ? ROUTES.filter((r) => r.stopIds.includes(stop.id)) : []),
    [stop]
  );

  const upcomingBuses = useMemo(
    () => (stop ? getUpcomingBusesForStop(buses, stop.id, destinationStopId, nowMs) : []),
    [buses, stop, destinationStopId, nowMs]
  );

  if (!stop) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="card-surface p-8">
          <AlertCircle className="mx-auto h-10 w-10 text-[#EF4444]" />
          <h1 className="mt-3 text-2xl font-extrabold text-[#0F172A]">
            Bus Stop Not Found
          </h1>
          <p className="mt-2 text-sm text-[#64748B]">
            The stop identifier <strong>{stopId}</strong> is not in the GoBus LK
            demonstration corridor.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/qr-stops" className="btn-primary">
              <QrCode className="h-4 w-4" />
              Browse QR Stops
            </Link>
            <Link to="/" className="btn-secondary">
              <ArrowLeft className="h-4 w-4" />
              Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#059669]">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            Smart QR Bus Stop
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
            {stop.name} Bus Stop
          </h1>
          <p className="mt-1 text-xs text-[#64748B]">
            Approximate town-centre corridor stop • Serving {servingRoutes.length}{' '}
            demonstration {servingRoutes.length === 1 ? 'route' : 'routes'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ConnectionStatus
            status={connectionStatus}
            lastSyncedAt={lastSyncedAt}
            onRetry={retryCloudSync}
          />
          <Link to="/qr-stops" className="btn-secondary px-3 py-1.5 text-xs">
            <QrCode className="h-3.5 w-3.5" />
            QR Poster
          </Link>
        </div>
      </div>

      {/* Destination Filter & Guardian CTA */}
      <section className="card-surface mb-6 flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label
            htmlFor="stop-dest-select"
            className="block text-xs font-bold text-[#64748B] uppercase"
          >
            Where are you travelling to?
          </label>
          <select
            id="stop-dest-select"
            value={destinationStopId}
            onChange={(e) => setDestinationStopId(e.target.value)}
            className="mt-1.5 w-full max-w-sm rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold text-[#0F172A]"
          >
            <option value="">All destinations from {stop.name}</option>
            {stops
              .filter((s) => s.id !== stop.id)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
          </select>
        </div>

        {destinationStopId && (
          <div className="flex flex-wrap gap-2">
            <Link
              to={`/find-bus?from=${encodeURIComponent(
                stop.id
              )}&to=${encodeURIComponent(destinationStopId)}`}
              className="btn-secondary text-xs"
            >
              Compare on Find Bus
            </Link>
            <Link
              to={`/journey-guardian?from=${encodeURIComponent(
                stop.id
              )}&to=${encodeURIComponent(destinationStopId)}`}
              className="btn-primary text-xs"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Protect with Journey Guardian
            </Link>
          </div>
        )}
      </section>

      {/* Upcoming Buses */}
      <section className="space-y-4">
        <h2 className="text-lg font-extrabold text-[#0F172A]">
          Upcoming Buses ({upcomingBuses.length})
        </h2>

        {upcomingBuses.length === 0 ? (
          <div className="card-surface p-8 text-center text-sm text-[#64748B]">
            No upcoming direct buses found from {stop.name}
            {destinationStopId ? ` to ${STOP_MAP[destinationStopId]?.name}` : ''}. Try{' '}
            <Link to="/journey-planner" className="font-bold text-[#059669] underline">
              Multi-Bus Transfer Planner
            </Link>
            .
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {upcomingBuses.map((bus) => {
              const gpsLoc = resolveBusLocation(
                bus,
                locationsByTripId[bus.id],
                stop.coordinates,
                nowMs
              );

              return (
                <article key={bus.id} className="card-surface p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Bus className="h-4 w-4 text-[#059669]" />
                        <h3 className="text-base font-extrabold text-[#0F172A]">
                          {bus.name}
                        </h3>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold">
                          {bus.registrationNumber}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        To <strong>{bus.destinationName}</strong> • {bus.route.name}
                      </p>
                    </div>

                    {bus.delayMinutes > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
                        <AlertTriangle className="h-3 w-3 text-[#F59E0B]" />+
                        {bus.delayMinutes} min
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-[#16A34A] ring-1 ring-emerald-200">
                        <CheckCircle2 className="h-3 w-3" />
                        On Time
                      </span>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                    <div className="rounded-lg bg-[#F8FAFC] p-2.5 ring-1 ring-[#E2E8F0]">
                      <span className="text-[10px] font-bold text-[#64748B] uppercase">
                        Est. Arrival
                      </span>
                      <p className="mt-0.5 flex items-center gap-1 font-extrabold text-[#0F172A]">
                        <Clock className="h-3 w-3 text-[#059669]" />
                        {bus.waitMinutes} min ({bus.etaFormatted})
                      </p>
                    </div>
                    <div className="rounded-lg bg-[#F8FAFC] p-2.5 ring-1 ring-[#E2E8F0]">
                      <span className="text-[10px] font-bold text-[#64748B] uppercase">
                        Est. Fare
                      </span>
                      <p className="mt-0.5 font-extrabold text-[#0F172A]">
                        LKR {bus.estimatedFareLKR}
                      </p>
                    </div>
                    <div className="rounded-lg bg-[#F8FAFC] p-2.5 ring-1 ring-[#E2E8F0]">
                      <span className="text-[10px] font-bold text-[#64748B] uppercase">
                        Crowd / GPS
                      </span>
                      <p className="mt-0.5 font-extrabold text-[#0F172A]">
                        {bus.crowdLevel} • {gpsLoc.isGpsActive ? 'GPS Live' : 'Schedule'}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

