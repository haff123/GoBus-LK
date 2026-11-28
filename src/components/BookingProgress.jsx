import { Check } from 'lucide-react';

const STEPS = [
  { id: 1, label: 'Select Seats' },
  { id: 2, label: 'Passenger Details' },
  { id: 3, label: 'Payment & Review' },
  { id: 4, label: 'Ticket & Receipt' },
];

export default function BookingProgress({ currentStep = 1 }) {
  return (
    <nav aria-label="Booking progress" className="mb-6">
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STEPS.map((step) => {
          const isDone = currentStep > step.id;
          const isCurrent = currentStep === step.id;
          return (
            <li
              key={step.id}
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors ${
                isCurrent
                  ? 'border-[#059669] bg-emerald-50 text-[#047857]'
                  : isDone
                    ? 'border-emerald-200 bg-white text-[#059669]'
                    : 'border-[#E2E8F0] bg-white text-[#64748B]'
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
                  isCurrent
                    ? 'bg-[#059669] text-white'
                    : isDone
                      ? 'bg-[#047857] text-white'
                      : 'bg-slate-100 text-[#64748B]'
                }`}
              >
                {isDone ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : step.id}
              </span>
              <span className="truncate">{step.label}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

