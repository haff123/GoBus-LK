import { ArrowLeft, Compass, Construction, LayoutDashboard, Radio } from 'lucide-react';

const PLACEHOLDER_CONFIG = {
  'track-bus': {
    badge: 'Coming in Next Step',
    title: 'Live Bus Tracking',
    subtitle:
      'Real-time route progress, interactive stop-by-stop timeline, and live ETA updates along the Eastern Province corridor.',
    icon: Radio,
    highlights: [
      'Live stop-by-stop bus progress indicator',
      'Interactive route map between Kalmunai, Oluvil & Batticaloa',
      'Instant delay notifications for waiting passengers',
    ],
  },
  'driver-dashboard': {
    badge: 'Coming in Next Step',
    title: 'Driver & Conductor Dashboard',
    subtitle:
      'A lightweight control panel for bus crews to broadcast their current stop, update crowd levels, and report traffic delays.',
    icon: LayoutDashboard,
    highlights: [
      'One-tap On Time / Delayed status updates',
      'Quick crowd level selector (Low, Moderate, High)',
      'Real-time sync with Passenger Dashboard via LocalStorage',
    ],
  },
};

export default function PlaceholderPage({ type, onNavigate }) {
  const config = PLACEHOLDER_CONFIG[type] || PLACEHOLDER_CONFIG['track-bus'];
  const Icon = config.icon;

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="animate-fade-up overflow-hidden rounded-3xl bg-white p-8 shadow-sm ring-1 ring-slate-200 sm:p-12">
        <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0B1426] text-emerald-400 shadow-lg shadow-slate-900/10">
            <Icon className="h-8 w-8" />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-amber-700 ring-1 ring-amber-200">
            <Construction className="h-3.5 w-3.5" />
            {config.badge}
          </span>
        </div>

        <h1 className="mt-6 font-display text-3xl font-extrabold tracking-tight text-slate-900">
          {config.title}
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600">
          {config.subtitle}
        </p>

        <div className="mt-8 rounded-2xl bg-slate-50 p-6 ring-1 ring-slate-200/80">
          <h2 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
            Planned Capabilities
          </h2>
          <ul className="mt-4 space-y-3">
            {config.highlights.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm font-medium text-slate-700">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('find-bus')}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition-colors hover:bg-emerald-500 cursor-pointer"
          >
            <Compass className="h-4 w-4" />
            Go to Passenger Dashboard
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-5 py-3 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-200 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}

