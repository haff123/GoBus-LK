import { Link } from 'react-router-dom';
import { ArrowLeft, Map, Navigation, Radio } from 'lucide-react';

export default function Tracking() {
  return (
    <div className="animate-fade-in mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="card-surface p-6 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#059669]">
            <Radio className="h-3.5 w-3.5" />
            Bus Tracking
          </span>
          <span className="rounded-full border border-[#F59E0B]/40 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
            Phase 01 Placeholder
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#0F172A]">
          Simulated Live Bus Tracking Map
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#64748B] sm:text-base">
          In upcoming phases, this page will render an interactive Leaflet map with
          simulated bus markers, route polylines, and live stop-by-stop progress along
          the Eastern Province corridor.
        </p>

        <div className="mt-8 flex h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center">
          <Map className="h-10 w-10 text-[#059669]" />
          <p className="mt-3 text-sm font-bold text-[#0F172A]">
            Interactive Leaflet Map Container
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Ready for React Leaflet integration in the tracking phase (Demo Mode).
          </p>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/find-bus" className="btn-primary">
            <Navigation className="h-4 w-4" />
            Go to Find Bus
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

