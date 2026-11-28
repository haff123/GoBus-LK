import { ShieldAlert, ShieldCheck, Clock } from 'lucide-react';

const TONE_CLASSES = {
  success: 'bg-emerald-50 text-[#047857] border-emerald-200',
  warning: 'bg-amber-50 text-amber-900 border-amber-200',
  neutral: 'bg-slate-100 text-[#64748B] border-slate-200',
};

export default function ReliabilityBadge({ reliability }) {
  if (!reliability) return null;
  const Icon =
    reliability.tone === 'success'
      ? ShieldCheck
      : reliability.tone === 'warning'
      ? ShieldAlert
      : Clock;

  return (
    <span
      title={reliability.description}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
        TONE_CLASSES[reliability.tone] || TONE_CLASSES.neutral
      }`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{reliability.category}</span>
    </span>
  );
}

