import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Banknote,
  Bus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Hourglass,
  MapPin,
  Radio,
  ShieldCheck,
  Sparkles,
  Ticket,
  Timer,
  Users,
  XCircle,
} from 'lucide-react';
import { formatTimeClock } from '../utils/transitEngine';
import { evaluateEtaReliability } from '../utils/etaReliability';
import ReliabilityBadge from './ReliabilityBadge';

const CROWD_BADGE = {
  Low: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
  Medium: 'bg-amber-50 text-amber-800 border-amber-200',
  Full: 'bg-rose-50 text-[#EF4444] border-rose-200',
};

export default function BusCard({
  bus,
  isRecommended = false,
  isCheapest = false,
  isLeastCrowded = false,
}) {
  const [showStops, setShowStops] = useState(false);

  const isDelayed = bus.delayMinutes > 0;
  const isUnavailable = bus.status === 'Cancelled' || bus.status === 'Completed';
  const reliability = evaluateEtaReliability({ bus });

  return (
    <article
      className={`card-surface animate-fade-in overflow-hidden p-5 transition-shadow hover:shadow-md sm:p-6 ${
        isRecommended ? 'ring-2 ring-[#059669]' : ''
      }`}
    >
      {/* Top Row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
              isRecommended
                ? 'bg-[#059669] text-white'
                : 'bg-[#0F172A] text-[#10B981]'
            }`}
          >
            <Bus className="h-6 w-6" />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-extrabold text-[#0F172A]">{bus.name}</h3>
              <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-[#0F172A]">
                {bus.registrationNumber}
              </span>
              <span className="rounded-lg bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-[#059669]">
                {bus.type}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-[#64748B] uppercase">
                Demo Data
              </span>
            </div>

            <p className="mt-1 text-sm font-medium text-[#64748B]">
              {bus.fromStopName} → {bus.toStopName} • {bus.route.name}
            </p>

            {/* Recommendation Tags */}
            {(isRecommended || isCheapest || isLeastCrowded) && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {isRecommended && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#059669] px-2.5 py-0.5 text-[11px] font-bold text-white">
                    <Sparkles className="h-3 w-3" />
                    Recommended
                  </span>
                )}
                {isCheapest && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-[#047857] ring-1 ring-[#059669]/30">
                    Lowest Fare
                  </span>
                )}
                {isLeastCrowded && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-[#0F172A]">
                    Least Crowded
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Status Indicators (Icon + Text, never colour alone) */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-bold text-[#0F172A]">
            Status: {bus.status}
          </span>

          {isUnavailable ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-bold text-[#EF4444]">
              <XCircle className="h-3.5 w-3.5" />
              Unavailable
            </span>
          ) : isDelayed ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
              <AlertTriangle className="h-3.5 w-3.5 text-[#F59E0B]" />
              Delayed (+{bus.delayMinutes} min)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-[#16A34A]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              On Time
            </span>
          )}
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
          <div className="flex items-center gap-1 text-[11px] font-bold text-[#64748B] uppercase">
            <Clock className="h-3.5 w-3.5 text-[#059669]" />
            Est. Arrival
          </div>
          <p className="mt-1 text-sm font-extrabold text-[#0F172A]">
            {formatTimeClock(bus.adjustedArrivalMs)}
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
          <div className="flex items-center gap-1 text-[11px] font-bold text-[#64748B] uppercase">
            <Clock className="h-3.5 w-3.5 text-[#0F172A]" />
            Wait Time
          </div>
          <p className="mt-1 text-sm font-extrabold text-[#0F172A]">
            {bus.remainingWaitMinutes} min
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
          <div className="flex items-center gap-1 text-[11px] font-bold text-[#64748B] uppercase">
            <Hourglass className="h-3.5 w-3.5 text-[#0F172A]" />
            Travel Time
          </div>
          <p className="mt-1 text-sm font-extrabold text-[#0F172A]">
            {bus.estimatedTravelMinutes} min
          </p>
        </div>

        <div className="rounded-xl border border-[#059669]/30 bg-emerald-50/60 p-3">
          <div className="flex items-center gap-1 text-[11px] font-bold text-[#047857] uppercase">
            <Timer className="h-3.5 w-3.5 text-[#059669]" />
            Total Journey
          </div>
          <p className="mt-1 text-sm font-extrabold text-[#047857]">
            {bus.totalJourneyMinutes} min
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
          <div className="flex items-center gap-1 text-[11px] font-bold text-[#64748B] uppercase">
            <Banknote className="h-3.5 w-3.5 text-[#059669]" />
            Est. Fare
          </div>
          <p className="mt-1 text-sm font-extrabold text-[#0F172A]">
            LKR {bus.estimatedFareLKR}
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
          <div className="flex items-center gap-1 text-[11px] font-bold text-[#64748B] uppercase">
            <Users className="h-3.5 w-3.5 text-[#0F172A]" />
            Crowd
          </div>
          <span
            className={`mt-1 inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-bold ${
              CROWD_BADGE[bus.crowdLevel] || CROWD_BADGE.Medium
            }`}
          >
            {bus.crowdLevel}
          </span>
        </div>
      </div>

      {/* Footer Info & Actions */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-3.5 text-xs text-[#64748B]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#0F172A]">
            <MapPin className="h-3.5 w-3.5 text-[#059669]" />
            Current stop: <strong>{bus.currentStopName}</strong>
          </span>
          <ReliabilityBadge reliability={reliability} />
          <span>Updated {formatTimeClock(bus.lastUpdated)}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {bus.bookingEnabled && !isUnavailable && (
            <Link
              to={`/booking/${encodeURIComponent(
                bus.id
              )}?from=${encodeURIComponent(bus.fromStopId)}&to=${encodeURIComponent(
                bus.toStopId
              )}`}
              className="btn-primary px-3 py-1.5 text-xs"
            >
              <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Book Now</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setShowStops((prev) => !prev)}
            aria-expanded={showStops}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            <span>Route Details</span>
            {showStops ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          <Link
            to={`/journey-guardian?from=${encodeURIComponent(
              bus.fromStopId
            )}&to=${encodeURIComponent(bus.toStopId)}&bus=${encodeURIComponent(
              bus.id
            )}`}
            className="btn-primary px-3 py-1.5 text-xs"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Protect This Journey</span>
          </Link>

          <Link
            to={`/track-bus?bus=${encodeURIComponent(bus.id)}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
          >
            <Radio className="h-3.5 w-3.5 text-[#10B981]" />
            <span>Track Bus</span>
          </Link>
        </div>
      </div>

      {/* Expandable Ordered Route Stops */}
      {showStops && (
        <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
          <p className="text-xs font-bold tracking-wide text-[#64748B] uppercase">
            Ordered Route Stops ({bus.route.name})
          </p>
          <ol className="mt-3 flex flex-wrap items-center gap-2">
            {bus.orderedStops.map((stop, idx) => (
              <li key={stop.id} className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    stop.isBoard || stop.isDest
                      ? 'bg-[#059669] text-white'
                      : stop.isCurrent
                      ? 'bg-[#0F172A] text-[#10B981]'
                      : 'border border-[#E2E8F0] bg-white text-[#0F172A]'
                  }`}
                >
                  {stop.name}
                  {stop.isBoard && ' (Board)'}
                  {stop.isDest && ' (Drop)'}
                  {stop.isCurrent && ' (Current)'}
                </span>
                {idx < bus.orderedStops.length - 1 && (
                  <span className="text-xs text-[#64748B]">→</span>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}
    </article>
  );
}
