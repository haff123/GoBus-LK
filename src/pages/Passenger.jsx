import { Link } from 'react-router-dom';
import { ArrowLeft, Bus, Clock, MapPin, Sparkles } from 'lucide-react';
import { useTransit } from '../hooks/useTransit';

export default function Passenger() {
  const { locations } = useTransit();

  return (
    <div className="animate-fade-in mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="card-surface p-6 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#059669]">
            <Bus className="h-3.5 w-3.5" />
            Passenger Dashboard
          </span>
          <span className="rounded-full border border-[#F59E0B]/40 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
            Phase 01 Placeholder
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#0F172A]">
          Find Your Bus &amp; Plan Your Journey
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#64748B] sm:text-base">
          This workspace will host the interactive route search, estimated arrival
          calculations, LKR ticket fares, crowd level indicators, and smart bus
          recommendations in the next phase.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <Clock className="h-5 w-5 text-[#059669]" />
            <h2 className="mt-2 text-sm font-bold text-[#0F172A]">
              Arrival Estimates
            </h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Compare upcoming buses and delay statuses at your stop.
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <Sparkles className="h-5 w-5 text-[#059669]" />
            <h2 className="mt-2 text-sm font-bold text-[#0F172A]">
              Smart Recommendation
            </h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Highlight the fastest, least crowded, on-time bus option.
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <MapPin className="h-5 w-5 text-[#059669]" />
            <h2 className="mt-2 text-sm font-bold text-[#0F172A]">
              {locations.length} Corridor Stops
            </h2>
            <p className="mt-1 text-xs text-[#64748B]">
              {locations.map((l) => l.name).join(', ')}.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/track-bus" className="btn-primary">
            Preview Bus Tracking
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

