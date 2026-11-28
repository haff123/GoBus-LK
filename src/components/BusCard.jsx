import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Bookmark,
  Bus,
  CheckCircle2,
  Clock,
  MapPin,
  Sparkles,
  Timer,
  Users,
} from 'lucide-react';

const CROWD_STYLES = {
  Low: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Moderate: 'bg-amber-50 text-amber-700 ring-amber-200',
  High: 'bg-rose-50 text-rose-700 ring-rose-200',
};

export default function BusCard({ bus, isSaved, onToggleSave, featured = false }) {
  const isDelayed = bus.status === 'Delayed';

  return (
    <article
      className={`animate-fade-up relative overflow-hidden rounded-2xl bg-white p-5 transition-all duration-200 sm:p-6 ${
        featured
          ? 'ring-2 ring-emerald-500 shadow-xl shadow-emerald-950/10'
          : 'ring-1 ring-slate-200/90 shadow-sm hover:shadow-md hover:ring-slate-300'
      }`}
    >
      {/* Recommended Header Strip */}
      {featured && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-gradient-to-r from-[#0B1426] to-slate-900 px-4 py-2.5 text-white">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wide uppercase">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            <span className="text-emerald-300">Recommended Bus</span>
            <span className="hidden text-slate-400 sm:inline">• Best balance of arrival, status &amp; comfort</span>
          </div>
          <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
            Fastest Option
          </span>
        </div>
      )}

      {/* Top Row: Bus Info & Status */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
              featured
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                : 'bg-[#0B1426] text-emerald-400'
            }`}
          >
            <Bus className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-lg font-extrabold text-slate-900">
                {bus.busNumber}
              </span>
              <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                {bus.routeCode}
              </span>
              <span className="rounded-lg bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
                {bus.serviceType}
              </span>
              {bus.isSample && (
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-slate-500 uppercase">
                  Sample Data
                </span>
              )}
            </div>
            <p className="mt-1 text-sm font-medium text-slate-600">
              {bus.routeName} • <span className="text-slate-500">{bus.operator}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Status Badge */}
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ring-1 ${
              isDelayed
                ? 'bg-rose-50 text-rose-700 ring-rose-200'
                : 'bg-emerald-50 text-emerald-700 ring-emerald-200'
            }`}
          >
            {isDelayed ? (
              <>
                <AlertTriangle className="h-3.5 w-3.5" />
                Delayed (+{bus.delayMinutes} min)
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                On Time
              </>
            )}
          </span>

          {/* Save / Bookmark Button */}
          {onToggleSave && (
            <button
              type="button"
              onClick={() => onToggleSave(bus.id)}
              title={isSaved ? 'Remove from saved buses' : 'Save bus'}
              aria-label={isSaved ? 'Remove from saved buses' : 'Save bus'}
              className={`flex h-8 w-8 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                isSaved
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-600'
                  : 'border-slate-200 bg-white text-slate-400 hover:border-slate-300 hover:text-slate-700'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/70">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
            <Clock className="h-3.5 w-3.5 text-emerald-600" />
            Est. Arrival
          </div>
          <p className="mt-1 font-display text-base font-extrabold text-slate-900">
            {bus.arrivalMinutes} min
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/70">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
            <Timer className="h-3.5 w-3.5 text-slate-700" />
            Travel Time
          </div>
          <p className="mt-1 font-display text-base font-extrabold text-slate-900">
            ~{bus.estimatedDuration} min
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/70">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
            <Banknote className="h-3.5 w-3.5 text-emerald-600" />
            Est. Fare
          </div>
          <p className="mt-1 font-display text-base font-extrabold text-slate-900">
            LKR {bus.estimatedFare}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/70">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
            <Users className="h-3.5 w-3.5 text-slate-700" />
            Crowd Level
          </div>
          <span
            className={`mt-1 inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold ring-1 ${
              CROWD_STYLES[bus.crowdLevel] || CROWD_STYLES.Moderate
            }`}
          >
            {bus.crowdLevel}
          </span>
        </div>
      </div>

      {/* Bottom Route Segment & Live Note */}
      <div className="mt-4 flex flex-col justify-between gap-2 border-t border-slate-100 pt-3.5 text-xs text-slate-500 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-1.5 font-medium text-slate-700">
          <span>{bus.from}</span>
          {bus.intermediateStops.length > 0 && (
            <>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              <span className="text-slate-500">
                via {bus.intermediateStops.join(', ')}
              </span>
            </>
          )}
          <ArrowRight className="h-3.5 w-3.5 text-emerald-600" />
          <span className="font-bold text-slate-900">{bus.to}</span>
        </div>

        <div className="flex items-center gap-1.5 text-slate-500">
          <MapPin className="h-3.5 w-3.5 text-emerald-600" />
          <span>{bus.currentLocation}</span>
        </div>
      </div>
    </article>
  );
}

