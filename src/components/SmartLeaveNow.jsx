import { Clock, Footprints, ShieldAlert } from 'lucide-react';
import { formatColomboTime } from '../utils/journeyGuardian';

const DEPARTURE_STYLES = {
  'Leave Later': 'bg-emerald-50 text-[#16A34A] border-emerald-200',
  'Leave Now': 'bg-amber-50 text-amber-800 border-amber-300',
  'Boarding Risk': 'bg-amber-50 text-amber-900 border-amber-300',
  'Bus Unreachable': 'bg-rose-50 text-[#EF4444] border-rose-200',
};

export default function SmartLeaveNow({
  walkToStopMinutes,
  safetyBufferMinutes,
  onWalkChange,
  onBufferChange,
  recommendedJourney,
}) {
  return (
    <section className="card-surface p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Footprints className="h-4 w-4 text-[#059669]" aria-hidden="true" />
          <h2 className="text-sm font-extrabold text-[#0F172A]">Smart Leave Now</h2>
        </div>
        <span className="text-[11px] font-medium text-[#64748B]">
          Manual walking inputs
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="jg-walk-to-stop"
            className="block text-[11px] font-bold text-[#64748B] uppercase"
          >
            Walk to Stop (min)
          </label>
          <input
            id="jg-walk-to-stop"
            type="number"
            min={0}
            max={120}
            value={walkToStopMinutes}
            onChange={(e) => onWalkChange(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm font-semibold text-[#0F172A] focus:border-[#059669] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="jg-safety-buffer"
            className="block text-[11px] font-bold text-[#64748B] uppercase"
          >
            Safety Buffer (min)
          </label>
          <input
            id="jg-safety-buffer"
            type="number"
            min={0}
            max={30}
            value={safetyBufferMinutes}
            onChange={(e) => onBufferChange(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm font-semibold text-[#0F172A] focus:border-[#059669] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {recommendedJourney && (
        <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
              <Clock className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
              Leave at{' '}
              {formatColomboTime(recommendedJourney.recommendedDepartureMs)}
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                DEPARTURE_STYLES[recommendedJourney.departureStatus] ||
                DEPARTURE_STYLES['Leave Later']
              }`}
            >
              {recommendedJourney.departureStatus}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#64748B]">
            {recommendedJourney.departureMessage} (Boarding{' '}
            {recommendedJourney.name} at{' '}
            {formatColomboTime(recommendedJourney.estimatedBoardingMs)})
          </p>
        </div>
      )}

      {!recommendedJourney && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-[#64748B]">
          <ShieldAlert className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
          No reachable bus matches your walking time and constraints.
        </p>
      )}
    </section>
  );
}

