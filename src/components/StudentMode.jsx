import { GraduationCap } from 'lucide-react';
import { formatColomboTime, parseColomboDeadlineMs } from '../utils/journeyGuardian';

const ACTIVITIES = [
  'Lecture',
  'Examination',
  'Practical Session',
  'University Event',
  'Other',
];

const EARLY_MARGINS = [5, 10, 15, 30];

export default function StudentMode({
  enabled,
  activityType,
  activityDate,
  activityTime,
  earlyArrivalMarginMinutes,
  onToggle,
  onChange,
}) {
  const activityStartMs = parseColomboDeadlineMs(activityDate, activityTime);
  const deadlineMs =
    Number.isFinite(activityStartMs)
      ? activityStartMs - earlyArrivalMarginMinutes * 60 * 1000
      : null;

  return (
    <section className="card-surface p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-4 w-4 text-[#059669]" aria-hidden="true" />
          <h2 className="text-sm font-extrabold text-[#0F172A]">
            Student Travel Mode
          </h2>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0F172A] cursor-pointer">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => onToggle(e.target.checked)}
            className="h-4 w-4 rounded accent-[#059669]"
          />
          <span>Enable</span>
        </label>
      </div>

      {enabled && (
        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="jg-student-activity"
                className="block text-[11px] font-bold text-[#64748B] uppercase"
              >
                Activity
              </label>
              <select
                id="jg-student-activity"
                value={activityType}
                onChange={(e) => onChange({ activityType: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A]"
              >
                {ACTIVITIES.map((act) => (
                  <option key={act} value={act}>
                    {act}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="jg-student-date"
                className="block text-[11px] font-bold text-[#64748B] uppercase"
              >
                Date
              </label>
              <input
                id="jg-student-date"
                type="date"
                value={activityDate}
                onChange={(e) => onChange({ activityDate: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A]"
              />
            </div>

            <div>
              <label
                htmlFor="jg-student-time"
                className="block text-[11px] font-bold text-[#64748B] uppercase"
              >
                Start Time (SL)
              </label>
              <input
                id="jg-student-time"
                type="time"
                value={activityTime}
                onChange={(e) => onChange({ activityTime: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A]"
              />
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-bold text-[#64748B] uppercase">
              Early-Arrival Margin
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {EARLY_MARGINS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChange({ earlyArrivalMarginMinutes: m })}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer ${
                    earlyArrivalMarginMinutes === m
                      ? 'bg-[#059669] text-white'
                      : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A]'
                  }`}
                >
                  {m} min early
                </button>
              ))}
            </div>
          </div>

          {deadlineMs && (
            <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-[#047857]">
              Your {activityType.toLowerCase()} starts at{' '}
              <strong>{formatColomboTime(activityStartMs)}</strong>. Arriving{' '}
              {earlyArrivalMarginMinutes} min early sets your deadline to{' '}
              <strong>{formatColomboTime(deadlineMs)}</strong>. Note: Oluvil
              represents the approximate SEUSL stop area.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

