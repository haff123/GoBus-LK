import { AlertTriangle } from 'lucide-react';

export default function DelayAlert({ delayedBuses, recommendedBus }) {
  if (!Array.isArray(delayedBuses) || delayedBuses.length === 0) return null;

  return (
    <div
      role="status"
      className="animate-fade-in space-y-2 rounded-2xl border border-[#F59E0B]/40 bg-amber-50 p-4 text-amber-950"
    >
      <div className="flex items-center gap-2 text-xs font-extrabold tracking-wide text-amber-900 uppercase">
        <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
        Delay Alert ({delayedBuses.length})
      </div>

      <ul className="space-y-1.5 text-sm font-medium">
        {delayedBuses.map((bus) => {
          const hasFasterAlt =
            recommendedBus &&
            recommendedBus.id !== bus.id &&
            recommendedBus.totalJourneyMinutes < bus.totalJourneyMinutes;

          return (
            <li key={bus.id}>
              <strong>{bus.name}</strong> has reported a{' '}
              <strong>{bus.delayMinutes}-minute delay</strong>
              {bus.delayReason ? ` (${bus.delayReason})` : ''}.
              {hasFasterAlt && (
                <>
                  {' '}
                  <strong>{recommendedBus.name}</strong> is now your fastest
                  alternative.
                </>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

