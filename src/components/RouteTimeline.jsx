import { CheckCircle2, Flag, MapPin, Navigation } from 'lucide-react';
import { STOP_MAP } from '../data/busData';

export default function RouteTimeline({ route, currentStopIndex = 0 }) {
  if (!route || !Array.isArray(route.stopIds)) return null;

  const totalStops = route.stopIds.length;
  const progressPct =
    totalStops > 1 ? Math.round((currentStopIndex / (totalStops - 1)) * 100) : 0;

  return (
    <div className="card-surface p-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-[#0F172A]">
            Route Progress Timeline
          </h3>
          <p className="text-xs text-[#64748B]">{route.name}</p>
        </div>
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-[#059669]">
          {progressPct}%
        </span>
      </div>

      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-[#059669] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <ol className="mt-4 space-y-2.5">
        {route.stopIds.map((stopId, idx) => {
          const stopName = STOP_MAP[stopId]?.name || stopId;
          const isCompleted = idx < currentStopIndex;
          const isCurrent = idx === currentStopIndex;
          const isStart = idx === 0;
          const isFinal = idx === totalStops - 1;

          let statusLabel = 'Upcoming';
          if (isCurrent) statusLabel = 'Driver-Reported Stop';
          else if (isCompleted) statusLabel = 'Completed';
          else if (isFinal) statusLabel = 'Final Destination';
          else if (isStart) statusLabel = 'Start';

          return (
            <li key={stopId} className="flex items-center gap-3">
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  isCurrent
                    ? 'bg-[#2563EB] text-white ring-4 ring-blue-100'
                    : isCompleted
                    ? 'bg-[#0F172A] text-[#10B981]'
                    : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]'
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : isCurrent ? (
                  <Navigation className="h-3.5 w-3.5" />
                ) : isFinal ? (
                  <Flag className="h-3.5 w-3.5" />
                ) : (
                  <MapPin className="h-3.5 w-3.5" />
                )}
              </div>

              <div className="flex flex-1 items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
                <span className="text-xs font-bold text-[#0F172A] sm:text-sm">
                  {stopName}
                </span>
                <span
                  className={`text-[11px] font-bold uppercase ${
                    isCurrent
                      ? 'text-[#2563EB]'
                      : isCompleted
                      ? 'text-[#059669]'
                      : 'text-[#64748B]'
                  }`}
                >
                  {statusLabel}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

