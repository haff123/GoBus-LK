import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Map, Navigation, Radio } from 'lucide-react';
import { useBus } from '../hooks/useBus';
import { ROUTE_MAP, STOP_MAP } from '../data/busData';

export default function Tracking() {
  const [searchParams] = useSearchParams();
  const busId = searchParams.get('busId');
  const { buses } = useBus();

  const selectedBus = busId ? buses.find((b) => b.id === busId) : null;
  const route = selectedBus ? ROUTE_MAP[selectedBus.routeId] : null;
  const currentStopName =
    selectedBus && route
      ? STOP_MAP[route.stopIds[selectedBus.currentStopIndex]]?.name || 'En route'
      : null;

  return (
    <div className="animate-fade-in mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="card-surface p-6 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#059669]">
            <Radio className="h-3.5 w-3.5" />
            Bus Tracking
          </span>
          <span className="rounded-full border border-[#F59E0B]/40 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
            Map Integration Coming in Phase 03
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#0F172A]">
          {selectedBus
            ? `Tracking ${selectedBus.name} (${selectedBus.registrationNumber})`
            : 'Simulated Live Bus Tracking Map'}
        </h1>

        {selectedBus && route ? (
          <p className="mt-2 text-sm text-[#64748B]">
            Route: <strong className="text-[#0F172A]">{route.name}</strong> • Status:{' '}
            <strong className="text-[#0F172A]">{selectedBus.status}</strong> • Current
            Stop: <strong className="text-[#059669]">{currentStopName}</strong>
          </p>
        ) : (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#64748B] sm:text-base">
            Interactive Leaflet map tracking will be implemented in Phase 03 using
            simulated route coordinates. No live GPS claims are made in Demo Mode.
          </p>
        )}

        <div className="mt-8 flex h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center">
          <Map className="h-10 w-10 text-[#059669]" />
          <p className="mt-3 text-sm font-bold text-[#0F172A]">
            Interactive Leaflet Map Container (Phase 03)
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            {selectedBus
              ? `Ready to plot ${selectedBus.name} along ${route?.stopIds.length || 0} stops.`
              : 'Select any bus from the Passenger Dashboard to preview tracking.'}
          </p>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/find-bus?from=kalmunai&to=oluvil" className="btn-primary">
            <Navigation className="h-4 w-4" />
            Back to Passenger Dashboard
          </Link>
          <Link to="/" className="btn-secondary">
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
