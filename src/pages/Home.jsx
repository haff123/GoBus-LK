import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bus,
  Clock,
  Compass,
  LayoutDashboard,
  MapPin,
  Radio,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useTransit } from '../hooks/useTransit';

const PLANNED_MODULES = [
  {
    icon: Bus,
    title: 'Passenger Dashboard',
    description:
      'Search routes, compare arrival windows, check LKR fares, and view smart bus recommendations.',
    to: '/find-bus',
    cta: 'Open Find Bus',
  },
  {
    icon: Radio,
    title: 'Live Bus Tracking',
    description:
      'Follow simulated route progress on an interactive Leaflet map with stop-by-stop ETAs.',
    to: '/track-bus',
    cta: 'Open Track Bus',
  },
  {
    icon: LayoutDashboard,
    title: 'Driver Dashboard',
    description:
      'Allow drivers and conductors to publish delay alerts and crowd level updates.',
    to: '/driver',
    cta: 'Open Driver View',
  },
];

export default function Home() {
  const { locations, selectedCorridor } = useTransit();

  return (
    <div className="animate-fade-in">
      {/* Hero Section */}
      <section className="bg-[#0F172A] text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#059669]/40 bg-[#059669]/15 px-3.5 py-1 text-xs font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              Phase 01 Foundation • {selectedCorridor}
            </span>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              Your Journey, Made{' '}
              <span className="text-[#10B981]">Smarter.</span>
            </h1>

            <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
              <strong className="text-white">Less Waiting. Smarter Travelling.</strong>{' '}
              GoBus LK is an intelligent public transportation web application for Sri
              Lanka helping passengers plan routes, check arrival estimates, and avoid
              unnecessary travel delays.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to="/find-bus" className="btn-primary px-6 py-3">
                <Compass className="h-4 w-4" />
                <span>Find My Bus</span>
              </Link>
              <Link
                to="/track-bus"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
              >
                <Radio className="h-4 w-4 text-[#10B981]" />
                <span>Track Bus</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Foundation Modules Overview */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#059669] uppercase">
              Platform Architecture
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
              Core Transit Modules
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#64748B]">
            Phase 01 establishes the routing, design system, and modular architecture
            for the upcoming development phases.
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {PLANNED_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <div key={mod.title} className="card-surface flex flex-col justify-between p-6">
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-[#059669]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-[#0F172A]">
                    {mod.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                    {mod.description}
                  </p>
                </div>

                <div className="mt-6">
                  <Link
                    to={mod.to}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#059669] transition-colors hover:text-[#047857]"
                  >
                    <span>{mod.cta}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Corridor Hubs & Demo Notice */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="card-surface p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-[#059669] uppercase">
                <Clock className="h-4 w-4" />
                Target Corridor Hubs
              </div>
              <h2 className="mt-2 text-xl font-bold text-[#0F172A]">
                Eastern Province Bus Network
              </h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {locations.map((loc) => (
                  <span
                    key={loc.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A]"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#059669]" />
                    {loc.name}
                  </span>
                ))}
              </div>
            </div>

            <div className="max-w-sm rounded-xl border border-[#F59E0B]/30 bg-amber-50 p-4 text-xs text-amber-900">
              <div className="flex items-center gap-2 font-bold text-[#B45309]">
                <ShieldAlert className="h-4 w-4 text-[#F59E0B]" />
                Demo Mode Prototype
              </div>
              <p className="mt-1 leading-relaxed text-amber-800">
                Built for MLH Campus Hack Days SEUSL 2026. Route schedules and GPS
                positions in upcoming phases use simulated demonstration data.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

