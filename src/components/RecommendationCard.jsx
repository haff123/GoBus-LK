import {
  AlertTriangle,
  Banknote,
  Clock,
  Hourglass,
  Sparkles,
  Timer,
  Users,
} from 'lucide-react';

export default function RecommendationCard({ analysis }) {
  if (!analysis || !analysis.recommendedBus) return null;

  const { recommendedBus, timeSavedMinutes, capacityWarning, reason } = analysis;

  return (
    <section
      aria-label="Smart Journey Recommendation"
      className="animate-fade-in overflow-hidden rounded-2xl border-2 border-[#059669] bg-white shadow-lg shadow-emerald-950/10"
    >
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0F172A] px-5 py-3.5 text-white sm:px-6">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-[#10B981]" />
          <h2 className="text-sm font-extrabold tracking-wide uppercase sm:text-base">
            Smart Journey Recommendation
          </h2>
        </div>

        {timeSavedMinutes > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#059669] px-3 py-1 text-xs font-bold text-white">
            <Timer className="h-3.5 w-3.5" />
            Saves {timeSavedMinutes} min vs. next alternative
          </span>
        )}
      </div>

      <div className="p-5 sm:p-6">
        {capacityWarning && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#EF4444]/30 bg-rose-50 p-3.5 text-xs font-semibold text-[#B91C1C]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" />
            <span>
              Capacity Warning: All matching buses are currently reported as{' '}
              <strong>Full</strong>. Boarding is not guaranteed.
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xl font-extrabold text-[#0F172A]">
                {recommendedBus.name}
              </h3>
              <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-[#0F172A]">
                {recommendedBus.registrationNumber}
              </span>
              <span className="rounded-lg bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-[#059669]">
                {recommendedBus.type}
              </span>
            </div>
            <p className="mt-1 text-xs font-medium text-[#64748B]">
              {recommendedBus.fromStopName} → {recommendedBus.toStopName} •{' '}
              {recommendedBus.route.name}
            </p>
          </div>
        </div>

        {/* Computed Metrics */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="flex items-center gap-1 text-[11px] font-bold text-[#64748B] uppercase">
              <Clock className="h-3.5 w-3.5 text-[#059669]" />
              Wait Time
            </div>
            <p className="mt-1 text-base font-extrabold text-[#0F172A]">
              {recommendedBus.remainingWaitMinutes} min
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="flex items-center gap-1 text-[11px] font-bold text-[#64748B] uppercase">
              <Hourglass className="h-3.5 w-3.5 text-[#0F172A]" />
              Travel Time
            </div>
            <p className="mt-1 text-base font-extrabold text-[#0F172A]">
              {recommendedBus.estimatedTravelMinutes} min
            </p>
          </div>

          <div className="rounded-xl border border-[#059669]/30 bg-emerald-50/70 p-3">
            <div className="flex items-center gap-1 text-[11px] font-bold text-[#047857] uppercase">
              <Timer className="h-3.5 w-3.5 text-[#059669]" />
              Total Journey
            </div>
            <p className="mt-1 text-base font-extrabold text-[#047857]">
              {recommendedBus.totalJourneyMinutes} min
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="flex items-center gap-1 text-[11px] font-bold text-[#64748B] uppercase">
              <Banknote className="h-3.5 w-3.5 text-[#059669]" />
              Est. Fare
            </div>
            <p className="mt-1 text-base font-extrabold text-[#0F172A]">
              LKR {recommendedBus.estimatedFareLKR}
            </p>
          </div>

          <div className="col-span-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 sm:col-span-1">
            <div className="flex items-center gap-1 text-[11px] font-bold text-[#64748B] uppercase">
              <Users className="h-3.5 w-3.5 text-[#0F172A]" />
              Crowd Level
            </div>
            <p className="mt-1 text-base font-extrabold text-[#0F172A]">
              {recommendedBus.crowdLevel}
            </p>
          </div>
        </div>

        {/* Deterministic Explanation */}
        <p className="mt-4 rounded-xl bg-[#F8FAFC] px-4 py-3 text-xs leading-relaxed font-medium text-[#0F172A] ring-1 ring-[#E2E8F0] sm:text-sm">
          {reason}
        </p>
      </div>
    </section>
  );
}

