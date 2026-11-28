import { LocateFixed, MapPin, Radio } from 'lucide-react';
import { mpsToKmh } from '../utils/gpsValidation';
import { classifyGpsAccuracy } from '../utils/locationFreshness';

export default function GPSStatusIndicator({ resolvedLocation }) {
  if (!resolvedLocation) return null;

  const isGps = resolvedLocation.isGpsActive;
  const acc = resolvedLocation.accuracyMeters
    ? classifyGpsAccuracy(resolvedLocation.accuracyMeters)
    : null;
  const speedKmh = mpsToKmh(resolvedLocation.speedMps);

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-bold text-[#0F172A]">
          {isGps ? (
            <LocateFixed className="h-4 w-4 text-[#059669]" aria-hidden="true" />
          ) : (
            <MapPin className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
          )}
          Location Source: {resolvedLocation.sourceLabel}
        </span>

        {isGps ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-[#047857] ring-1 ring-emerald-200">
            <Radio className="h-3 w-3" aria-hidden="true" />
            {resolvedLocation.freshness.status} (
            {resolvedLocation.freshness.ageSeconds}s ago)
          </span>
        ) : (
          <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-[11px] font-semibold text-[#64748B]">
            Manual / Schedule Fallback
          </span>
        )}
      </div>

      {isGps && (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#64748B]">
          <span>
            Reported accuracy:{' '}
            <strong className="text-[#0F172A]">
              {acc ? acc.label : 'Unknown'}
            </strong>
          </span>
          <span>
            Speed:{' '}
            <strong className="text-[#0F172A]">
              {speedKmh !== null ? `${speedKmh} km/h` : 'Not available'}
            </strong>
          </span>
        </div>
      )}
    </div>
  );
}

