import {
  AlertTriangle,
  Banknote,
  BusFront,
  CalendarClock,
  Footprints,
  ShieldCheck,
  Timer,
  Users,
} from 'lucide-react';
import { formatColomboTime } from '../utils/journeyGuardian';

const STATUS_BADGE = {
  'On Track': 'bg-emerald-500 text-white',
  'Leave Soon': 'bg-[#F59E0B] text-slate-950',
  'Boarding Risk': 'bg-[#F59E0B] text-slate-950',
  'Deadline Risk': 'bg-[#F59E0B] text-slate-950',
  'Journey Disrupted': 'bg-[#EF4444] text-white',
  'Alternative Available': 'bg-blue-600 text-white',
  'No Suitable Alternative': 'bg-[#EF4444] text-white',
  'Monitoring Stopped': 'bg-slate-600 text-white',
};

export default function GuardianRecommendationCard({ evaluation }) {
  const {
    recommendedJourney,
    guardianStatus,
    capacityWarning,
    recommendationReason,
  } = evaluation;

  if (!recommendedJourney) {
    return (
      <section className="card-surface p-6 text-center">
        <AlertTriangle className="mx-auto h-9 w-9 text-[#F59E0B]" aria-hidden="true" />
        <h2 className="mt-3 text-lg font-extrabold text-[#0F172A]">
          No Suitable Journey Found
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-[#64748B]">
          {recommendationReason}
        </p>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border-2 border-[#059669] bg-white shadow-lg shadow-emerald-950/10">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0F172A] px-5 py-3.5 text-white">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#10B981]" aria-hidden="true" />
          <h2 className="text-sm font-extrabold tracking-wide uppercase">
            Guardian Recommendation
          </h2>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${
            STATUS_BADGE[guardianStatus] || STATUS_BADGE['Monitoring Stopped']
          }`}
        >
          {guardianStatus}
        </span>
      </div>

      <div className="p-5 sm:p-6">
        {capacityWarning && (
          <div
            role="alert"
            className="mb-4 flex items-center gap-2 rounded-xl border border-[#EF4444]/30 bg-rose-50 p-3 text-xs font-semibold text-[#B91C1C]"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#EF4444]" aria-hidden="true" />
            <span>
              All eligible buses are currently Full. Boarding is not guaranteed.
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <BusFront className="h-5 w-5 text-[#059669]" aria-hidden="true" />
            <h3 className="text-xl font-extrabold text-[#0F172A]">
              {recommendedJourney.name}
            </h3>
            <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-bold text-[#0F172A]">
              {recommendedJourney.registrationNumber}
            </span>
          </div>
          <span className="text-xs font-semibold text-[#64748B]">
            Freshness: {recommendedJourney.freshness?.status || 'Unknown'}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-[#059669]/30 bg-emerald-50/70 p-3">
            <div className="flex items-center gap-1 text-[10px] font-bold text-[#047857] uppercase">
              <Footprints className="h-3.5 w-3.5" aria-hidden="true" />
              Leave Home
            </div>
            <p className="mt-1 text-sm font-extrabold text-[#047857]">
              {formatColomboTime(recommendedJourney.recommendedDepartureMs)}
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="text-[10px] font-bold text-[#64748B] uppercase">
              Est. Boarding
            </div>
            <p className="mt-1 text-sm font-extrabold text-[#0F172A]">
              {formatColomboTime(recommendedJourney.estimatedBoardingMs)}
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="flex items-center gap-1 text-[10px] font-bold text-[#64748B] uppercase">
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
              Final Arrival
            </div>
            <p className="mt-1 text-sm font-extrabold text-[#0F172A]">
              {formatColomboTime(recommendedJourney.estimatedFinalArrivalMs)}
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="flex items-center gap-1 text-[10px] font-bold text-[#64748B] uppercase">
              <Timer className="h-3.5 w-3.5" aria-hidden="true" />
              Duration
            </div>
            <p className="mt-1 text-sm font-extrabold text-[#0F172A]">
              {recommendedJourney.totalDoorToDoorMinutes} min
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="flex items-center gap-1 text-[10px] font-bold text-[#64748B] uppercase">
              <Banknote className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
              Est. Fare
            </div>
            <p className="mt-1 text-sm font-extrabold text-[#0F172A]">
              LKR {recommendedJourney.estimatedFareLKR}
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="flex items-center gap-1 text-[10px] font-bold text-[#64748B] uppercase">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Crowd / Margin
            </div>
            <p className="mt-1 text-xs font-extrabold text-[#0F172A]">
              {recommendedJourney.crowdLevel}
              {recommendedJourney.deadlineMarginMinutes !== null &&
                ` • +${recommendedJourney.deadlineMarginMinutes}m`}
            </p>
          </div>
        </div>

        <p className="mt-4 rounded-xl bg-[#F8FAFC] px-4 py-3 text-xs font-medium text-[#0F172A] ring-1 ring-[#E2E8F0] sm:text-sm">
          {recommendationReason}
        </p>
      </div>
    </section>
  );
}

