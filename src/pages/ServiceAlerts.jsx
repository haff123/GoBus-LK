import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useBus } from '../hooks/useBus';
import { buildActiveDisruptions } from '../services/disruptionService';
import { formatTimeClock } from '../utils/transitEngine';
import ConnectionStatus from '../components/ConnectionStatus';

const SEVERITY_BADGE = {
  High: 'bg-rose-50 text-[#B91C1C] border-rose-200',
  Medium: 'bg-amber-50 text-amber-900 border-amber-200',
  Low: 'bg-slate-100 text-[#0F172A] border-slate-200',
};

export default function ServiceAlerts() {
  const { buses, connectionStatus, lastSyncedAt, retryCloudSync } = useBus();
  const [severityFilter, setSeverityFilter] = useState('All');
  const [nowMs] = useState(() => Date.now());

  const disruptions = useMemo(
    () => buildActiveDisruptions({ buses, nowMs }),
    [buses, nowMs]
  );

  const filtered = useMemo(
    () =>
      severityFilter === 'All'
        ? disruptions
        : disruptions.filter((d) => d.severity === severityFilter),
    [disruptions, severityFilter]
  );

  return (
    <div className="animate-fade-in mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900 ring-1 ring-amber-200">
            <ShieldAlert className="h-3.5 w-3.5 text-[#F59E0B]" />
            Service Alerts &amp; Disruptions
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
            Active Corridor Disruptions
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Confirmed driver-reported delays, cancellations, and capacity notices.
          </p>
        </div>

        <ConnectionStatus
          status={connectionStatus}
          lastSyncedAt={lastSyncedAt}
          onRetry={retryCloudSync}
        />
      </div>

      {/* Filters */}
      <div className="mb-6 flex flex-wrap gap-2">
        {['All', 'High', 'Medium', 'Low'].map((sev) => (
          <button
            key={sev}
            type="button"
            onClick={() => setSeverityFilter(sev)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
              severityFilter === sev
                ? 'bg-[#0F172A] text-white'
                : 'border border-[#E2E8F0] bg-white text-[#0F172A]'
            }`}
          >
            {sev} Severity
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card-surface p-10 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[#16A34A]" />
          <h2 className="mt-3 text-lg font-bold text-[#0F172A]">
            No Active Disruptions
          </h2>
          <p className="mt-1 text-sm text-[#64748B]">
            All tracked services matching your filter are operating normally.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((d) => (
            <article key={d.id} className="card-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
                    <h2 className="text-base font-extrabold text-[#0F172A]">
                      {d.disruptionType} — {d.busName}
                    </h2>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        SEVERITY_BADGE[d.severity] || SEVERITY_BADGE.Medium
                      }`}
                    >
                      {d.severity}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-[#64748B]">
                    Route: {d.routeName} • Updated {formatTimeClock(d.updatedAt)}
                  </p>
                </div>

                <Link to="/journey-guardian" className="btn-primary px-3.5 py-1.5 text-xs">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Replan in Guardian
                </Link>
              </div>

              <p className="mt-3 text-sm text-[#0F172A]">{d.description}</p>
              <p className="mt-1.5 text-xs font-semibold text-[#059669]">
                Suggested action: {d.suggestedAction}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

