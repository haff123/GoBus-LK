import { useState } from 'react';
import { CheckCircle2, MessageSquarePlus, ShieldAlert, Users } from 'lucide-react';
import { useBus } from '../hooks/useBus';
import { STOP_MAP } from '../data/busData';
import { formatTimeClock } from '../utils/transitEngine';
import {
  COMMUNITY_REPORT_TYPES,
  loadLocalCommunityReports,
  saveLocalCommunityReports,
  submitCommunityReport,
} from '../services/communityService';

export default function Community() {
  const { buses, stops } = useBus();
  const [reports, setReports] = useState(() => loadLocalCommunityReports());

  const [targetType, setTargetType] = useState('bus');
  const [tripId, setTripId] = useState('bus-demo-a');
  const [stopId, setStopId] = useState('kalmunai');
  const [reportType, setReportType] = useState(COMMUNITY_REPORT_TYPES[0]);
  const [description, setDescription] = useState('');
  const [feedback, setFeedback] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    const res = submitCommunityReport({
      existingReports: reports,
      tripId: targetType === 'bus' ? tripId : null,
      stopId: targetType === 'stop' ? stopId : null,
      reportType,
      description,
    });

    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }

    setReports(res.reports);
    saveLocalCommunityReports(res.reports);
    setDescription('');
    setFeedback({
      type: 'success',
      text: 'Observation submitted as Unconfirmed community report.',
    });
  };

  return (
    <div className="animate-fade-in mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#059669]">
          <Users className="h-3.5 w-3.5" aria-hidden="true" />
          Community Observations
        </span>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
          Passenger Community Reporting
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Share transit observations with fellow commuters. Unconfirmed reports are
          kept separate from authoritative ETA calculations.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <form onSubmit={handleSubmit} className="card-surface space-y-4 p-5">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
            <MessageSquarePlus className="h-4 w-4 text-[#059669]" />
            Submit Observation
          </h2>

          {feedback && (
            <div
              role={feedback.type === 'error' ? 'alert' : 'status'}
              className={`rounded-xl border p-3 text-xs font-semibold ${
                feedback.type === 'error'
                  ? 'border-rose-200 bg-rose-50 text-[#B91C1C]'
                  : 'border-emerald-200 bg-emerald-50 text-[#047857]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTargetType('bus')}
              className={`flex-1 rounded-xl py-2 text-xs font-bold cursor-pointer ${
                targetType === 'bus'
                  ? 'bg-[#0F172A] text-white'
                  : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A]'
              }`}
            >
              Report on Bus
            </button>
            <button
              type="button"
              onClick={() => setTargetType('stop')}
              className={`flex-1 rounded-xl py-2 text-xs font-bold cursor-pointer ${
                targetType === 'stop'
                  ? 'bg-[#0F172A] text-white'
                  : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A]'
              }`}
            >
              Report on Stop
            </button>
          </div>

          {targetType === 'bus' ? (
            <div>
              <label
                htmlFor="comm-bus"
                className="block text-[11px] font-bold text-[#64748B] uppercase"
              >
                Select Bus
              </label>
              <select
                id="comm-bus"
                value={tripId}
                onChange={(e) => setTripId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold"
              >
                {buses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.registrationNumber})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label
                htmlFor="comm-stop"
                className="block text-[11px] font-bold text-[#64748B] uppercase"
              >
                Select Stop
              </label>
              <select
                id="comm-stop"
                value={stopId}
                onChange={(e) => setStopId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold"
              >
                {stops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label
              htmlFor="comm-type"
              className="block text-[11px] font-bold text-[#64748B] uppercase"
            >
              Observation Type
            </label>
            <select
              id="comm-type"
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold"
            >
              {COMMUNITY_REPORT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="comm-desc"
              className="block text-[11px] font-bold text-[#64748B] uppercase"
            >
              Short Note (Optional, max 240 chars)
            </label>
            <textarea
              id="comm-desc"
              rows={3}
              maxLength={240}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Heavy traffic near town junction..."
              className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs"
            />
          </div>

          <button type="submit" className="btn-primary w-full">
            Submit Report
          </button>
        </form>

        <section className="space-y-4">
          <h2 className="text-base font-extrabold text-[#0F172A]">
            Recent Public Reports ({reports.length})
          </h2>

          {reports.length === 0 ? (
            <div className="card-surface p-8 text-center text-sm text-[#64748B]">
              No active community reports yet. Submit an observation on the left.
            </div>
          ) : (
            reports.map((rep) => {
              const busObj = rep.tripId ? buses.find((b) => b.id === rep.tripId) : null;
              const stopObj = rep.stopId ? STOP_MAP[rep.stopId] : null;
              const label = busObj
                ? `${busObj.name} (${busObj.registrationNumber})`
                : stopObj?.name || 'Corridor';

              return (
                <article key={rep.id} className="card-surface p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {rep.verificationStatus === 'Resolved' ? (
                        <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                      ) : (
                        <ShieldAlert className="h-4 w-4 text-[#F59E0B]" />
                      )}
                      <h3 className="text-sm font-extrabold text-[#0F172A]">
                        {rep.reportType} — {label}
                      </h3>
                    </div>
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 ring-1 ring-amber-200">
                      {rep.verificationStatus}
                    </span>
                  </div>
                  {rep.description && (
                    <p className="mt-2 text-xs text-[#0F172A]">{rep.description}</p>
                  )}
                  <p className="mt-2 text-[11px] text-[#64748B]">
                    Reported {formatTimeClock(rep.createdAt)} • Expires{' '}
                    {formatTimeClock(rep.expiresAt)} • Reporter identity kept private
                  </p>
                </article>
              );
            })
          )}
        </section>
      </div>
    </div>
  );
}

