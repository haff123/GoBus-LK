import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { formatColomboTime } from '../utils/journeyGuardian';

const SEVERITY_STYLE = {
  error: 'border-[#EF4444]/30 bg-rose-50 text-[#B91C1C]',
  warning: 'border-[#F59E0B]/40 bg-amber-50 text-amber-950',
  info: 'border-blue-200 bg-blue-50 text-blue-950',
  success: 'border-emerald-200 bg-emerald-50 text-[#047857]',
};

export default function JourneyAlert({ alerts, onDismiss }) {
  if (!Array.isArray(alerts) || alerts.length === 0) return null;

  return (
    <div className="space-y-2" aria-label="Journey alerts">
      {alerts.map((alert) => {
        const Icon =
          alert.severity === 'error'
            ? XCircle
            : alert.severity === 'warning'
            ? AlertTriangle
            : alert.severity === 'success'
            ? CheckCircle2
            : Info;

        return (
          <div
            key={alert.id}
            role={alert.severity === 'error' ? 'alert' : 'status'}
            className={`flex items-start justify-between gap-3 rounded-2xl border p-3.5 text-xs sm:text-sm ${
              SEVERITY_STYLE[alert.severity] || SEVERITY_STYLE.info
            }`}
          >
            <div className="flex items-start gap-2.5">
              <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-bold">
                  {alert.title}{' '}
                  <span className="font-normal opacity-75">
                    • {formatColomboTime(alert.timestamp)}
                  </span>
                </p>
                <p className="mt-0.5 text-xs opacity-90">{alert.description}</p>
              </div>
            </div>

            {onDismiss && (
              <button
                type="button"
                onClick={() => onDismiss(alert.id)}
                aria-label={`Dismiss ${alert.title}`}
                className="rounded-lg p-1 opacity-70 hover:bg-black/5 hover:opacity-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

