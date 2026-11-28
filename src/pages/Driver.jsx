import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, LayoutDashboard, Users } from 'lucide-react';

export default function Driver() {
  return (
    <div className="animate-fade-in mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="card-surface p-6 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#059669]">
            <LayoutDashboard className="h-3.5 w-3.5" />
            Driver Dashboard
          </span>
          <span className="rounded-full border border-[#F59E0B]/40 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
            Phase 01 Placeholder
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#0F172A]">
          Driver &amp; Conductor Control Panel
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#64748B] sm:text-base">
          This dashboard will enable bus crews to update trip status, report traffic
          delays, and broadcast crowd levels so passengers stay informed in real time.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
            <AlertTriangle className="h-5 w-5 text-[#F59E0B]" />
            <h2 className="mt-2 text-sm font-bold text-[#0F172A]">
              Delay Reporting
            </h2>
            <p className="mt-1 text-xs text-[#64748B]">
              One-tap On Time or Delayed status updates synced via LocalStorage.
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
            <Users className="h-5 w-5 text-[#059669]" />
            <h2 className="mt-2 text-sm font-bold text-[#0F172A]">
              Crowd Level Updates
            </h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Broadcast Low, Moderate, or High passenger occupancy to waiting riders.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/find-bus" className="btn-primary">
            Open Passenger View
          </Link>
          <Link to="/" className="btn-secondary">
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

