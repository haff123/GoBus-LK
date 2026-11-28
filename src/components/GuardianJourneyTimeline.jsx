import { BusFront, Clock, Flag, Footprints, MapPin } from 'lucide-react';
import { formatColomboTime } from '../utils/journeyGuardian';

export default function GuardianJourneyTimeline({
  journey,
  nowMs,
  walkToStopMinutes,
  walkFromDestMinutes,
}) {
  if (!journey) return null;

  const steps = [
    { icon: Clock, label: 'Current Time', time: formatColomboTime(nowMs) },
    {
      icon: Footprints,
      label: 'Recommended Departure',
      time: formatColomboTime(journey.recommendedDepartureMs),
      highlight: true,
    },
    {
      icon: Footprints,
      label: `Walk to ${journey.fromStopName}`,
      time: `${walkToStopMinutes} min`,
    },
    {
      icon: MapPin,
      label: `Estimated Boarding (${journey.name})`,
      time: formatColomboTime(journey.estimatedBoardingMs),
    },
    {
      icon: BusFront,
      label: `Bus Journey (${journey.fromStopName} → ${journey.toStopName})`,
      time: `${journey.estimatedTravelMinutes} min`,
    },
    {
      icon: MapPin,
      label: `Arrive at ${journey.toStopName}`,
      time: formatColomboTime(journey.estimatedDestinationArrivalMs),
    },
  ];

  if (walkFromDestMinutes > 0) {
    steps.push({
      icon: Footprints,
      label: 'Walk to Final Destination',
      time: `${walkFromDestMinutes} min`,
    });
  }

  steps.push({
    icon: Flag,
    label: 'Estimated Final Arrival',
    time: formatColomboTime(journey.estimatedFinalArrivalMs),
    highlight: true,
  });

  return (
    <section className="card-surface p-5">
      <h2 className="text-sm font-extrabold text-[#0F172A]">
        Door-to-Door Journey Timeline (Sri Lanka Time)
      </h2>
      <ol className="mt-4 space-y-2.5">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <li
              key={step.label}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5"
            >
              <div className="flex items-center gap-2.5">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    step.highlight ? 'text-[#059669]' : 'text-[#64748B]'
                  }`}
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold text-[#0F172A] sm:text-sm">
                  {step.label}
                </span>
              </div>
              <span
                className={`text-xs font-extrabold ${
                  step.highlight ? 'text-[#059669]' : 'text-[#0F172A]'
                }`}
              >
                {step.time}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

