import { CalendarClock } from 'lucide-react';

export default function ArrivalDeadlineForm({
  enabled,
  deadlineDate,
  deadlineTime,
  walkFromDestMinutes,
  studentMode,
  deadlineError,
  onToggle,
  onDateChange,
  onTimeChange,
  onWalkFromDestChange,
}) {
  return (
    <section className="card-surface p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-[#059669]" aria-hidden="true" />
          <h2 className="text-sm font-extrabold text-[#0F172A]">
            Arrive Before Mode
          </h2>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0F172A] cursor-pointer">
          <input
            type="checkbox"
            checked={enabled}
            disabled={studentMode}
            onChange={(e) => onToggle(e.target.checked)}
            className="h-4 w-4 rounded accent-[#059669]"
          />
          <span>{studentMode ? 'Controlled by Student Mode' : 'Enable'}</span>
        </label>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label
            htmlFor="jg-deadline-date"
            className="block text-[11px] font-bold text-[#64748B] uppercase"
          >
            Arrival Date
          </label>
          <input
            id="jg-deadline-date"
            type="date"
            disabled={!enabled || studentMode}
            value={deadlineDate}
            onChange={(e) => onDateChange(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A] disabled:opacity-50"
          />
        </div>

        <div>
          <label
            htmlFor="jg-deadline-time"
            className="block text-[11px] font-bold text-[#64748B] uppercase"
          >
            Arrival Time (SL)
          </label>
          <input
            id="jg-deadline-time"
            type="time"
            disabled={!enabled || studentMode}
            value={deadlineTime}
            onChange={(e) => onTimeChange(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A] disabled:opacity-50"
          />
        </div>

        <div>
          <label
            htmlFor="jg-walk-from-dest"
            className="block text-[11px] font-bold text-[#64748B] uppercase"
          >
            Dest. Walk (min)
          </label>
          <input
            id="jg-walk-from-dest"
            type="number"
            min={0}
            max={120}
            value={walkFromDestMinutes}
            onChange={(e) => onWalkFromDestChange(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A]"
          />
        </div>
      </div>

      {deadlineError && (
        <p role="alert" className="mt-2.5 text-xs font-semibold text-[#EF4444]">
          {deadlineError}
        </p>
      )}
    </section>
  );
}

