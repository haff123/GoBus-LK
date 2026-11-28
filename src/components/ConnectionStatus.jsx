import {
  AlertTriangle,
  Cloud,
  CloudOff,
  HardDrive,
  RefreshCw,
} from 'lucide-react';
import { formatTimeClock } from '../utils/transitEngine';

const STATUS_META = {
  'Local Demo Mode': {
    icon: HardDrive,
    style: 'border-slate-200 bg-slate-100 text-[#0F172A]',
  },
  'Connecting to Cloud': {
    icon: RefreshCw,
    style: 'border-amber-200 bg-amber-50 text-amber-900',
  },
  'Cloud Connected': {
    icon: Cloud,
    style: 'border-emerald-200 bg-emerald-50 text-[#047857]',
  },
  Reconnecting: {
    icon: RefreshCw,
    style: 'border-amber-200 bg-amber-50 text-amber-900',
  },
  'Offline Cached Data': {
    icon: CloudOff,
    style: 'border-amber-300 bg-amber-50 text-amber-950',
  },
  'Cloud Configuration Missing': {
    icon: AlertTriangle,
    style: 'border-amber-300 bg-amber-50 text-amber-950',
  },
  'Cloud Connection Error': {
    icon: CloudOff,
    style: 'border-rose-200 bg-rose-50 text-[#B91C1C]',
  },
};

export default function ConnectionStatus({
  status = 'Local Demo Mode',
  lastSyncedAt,
  onRetry,
}) {
  const meta = STATUS_META[status] || STATUS_META['Local Demo Mode'];
  const Icon = meta.icon;

  return (
    <div
      role="status"
      className={`inline-flex flex-wrap items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold ${meta.style}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
      {Number.isFinite(lastSyncedAt) && (
        <span className="font-medium opacity-80">
          • {formatTimeClock(lastSyncedAt)}
        </span>
      )}
      {onRetry &&
        (status === 'Cloud Connection Error' || status === 'Offline Cached Data') && (
          <button
            type="button"
            onClick={onRetry}
            className="ml-1 rounded-md bg-white/80 px-2 py-0.5 text-[11px] font-bold text-[#0F172A] ring-1 ring-black/10 hover:bg-white cursor-pointer"
          >
            Retry
          </button>
        )}
    </div>
  );
}

