import {
  ArrowRight,
  Banknote,
  Bus,
  CheckCircle2,
  Clock,
  Compass,
  MapPin,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import JourneySearchForm from '../components/JourneySearchForm';
import { LOCATIONS } from '../data/busData';

const FEATURES = [
  {
    icon: Clock,
    title: 'Accurate Arrival Windows',
    description:
      'Know when the next bus reaches your halt before leaving home, cutting down long roadside waits.',
  },
  {
    icon: ShieldAlert,
    title: 'On Time & Delay Alerts',
    description:
      'Spot delayed buses immediately with clear delay durations so you can pick a faster alternative.',
  },
  {
    icon: Users,
    title: 'Crowd Level Visibility',
    description:
      'Check Low, Moderate, or High occupancy indicators to choose a more comfortable ride.',
  },
  {
    icon: Banknote,
    title: 'Transparent LKR Fares',
    description:
      'View estimated ticket prices in Sri Lankan Rupees upfront across Normal, Semi-Luxury, and A/C services.',
  },
  {
    icon: Sparkles,
    title: 'Smart Bus Recommendation',
    description:
      'Our ranking highlights the best overall bus balancing arrival time, punctuality, and crowd comfort.',
  },
  {
    icon: Compass,
    title: 'Built for Eastern Transit',
    description:
      'Tailored for commuters and university students travelling between Akkaraipattu, Oluvil, Kalmunai, and Batticaloa.',
  },
];

const POPULAR_ROUTES = [
  { from: 'Oluvil', to: 'Batticaloa' },
  { from: 'Kalmunai', to: 'Batticaloa' },
  { from: 'Akkaraipattu', to: 'Oluvil' },
  { from: 'Sammanthurai', to: 'Kalmunai' },
];

export default function HomePage({
  from,
  to,
  onFromChange,
  onToChange,
  onSearch,
  onNavigate,
}) {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#0B1426] text-white">
        {/* Subtle Decorative Background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute -top-24 right-0 h-96 w-96 rounded-full bg-emerald-500/15 blur-3xl" />
          <div className="absolute bottom-0 -left-24 h-80 w-80 rounded-full bg-emerald-600/10 blur-3xl" />
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
              backgroundSize: '28px 28px',
            }}
          />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <div className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-semibold text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse-soft" />
              Sri Lanka Smart Public Transit • Eastern Corridor
            </div>

            <h1 className="animate-fade-up mt-6 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Your Journey, Made{' '}
              <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
                Smarter.
              </span>
            </h1>

            <p className="animate-fade-up mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              <span className="font-semibold text-white">
                Less Waiting. Smarter Travelling.
              </span>{' '}
              Plan your bus commute across Kalmunai, Sainthamaruthu, Oluvil,
              Akkaraipattu, Sammanthurai, and Batticaloa with clear arrival times,
              fares, crowd levels, and delay updates.
            </p>
          </div>

          {/* Journey Search Form */}
          <div className="animate-fade-up mx-auto mt-10 max-w-4xl">
            <JourneySearchForm
              from={from}
              to={to}
              onFromChange={onFromChange}
              onToChange={onToChange}
              onSearch={onSearch}
              variant="hero"
            />

            {/* Quick Popular Routes */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="font-medium text-slate-400">Popular routes:</span>
              {POPULAR_ROUTES.map((route) => (
                <button
                  key={`${route.from}-${route.to}`}
                  type="button"
                  onClick={() => onSearch(route.from, route.to)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-800/70 px-3 py-1 font-medium text-slate-200 transition-colors hover:border-emerald-500/50 hover:bg-emerald-500/15 hover:text-emerald-300 cursor-pointer"
                >
                  <span>{route.from}</span>
                  <ArrowRight className="h-3 w-3 text-emerald-400" />
                  <span>{route.to}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Quick Trust Stats */}
          <div className="mx-auto mt-12 grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              { label: 'Covered Key Towns', value: '6 Transit Hubs', icon: MapPin },
              { label: 'Active Sample Routes', value: 'Routes 98, 214 & 312', icon: Bus },
              { label: 'Live Status Indicators', value: 'On Time & Delay Alerts', icon: CheckCircle2 },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="flex items-center gap-3.5 rounded-2xl border border-slate-800 bg-slate-900/60 px-4 py-3.5 backdrop-blur-sm"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-400">{stat.label}</p>
                    <p className="font-display text-sm font-bold text-white">{stat.value}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Benefits & Features Section */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold tracking-wider text-emerald-600 uppercase">
            Why GoBus LK
          </span>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Everything you need before stepping out
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Designed to solve everyday uncertainty for Sri Lankan bus passengers—from
            university commuters at SEUSL Oluvil to daily travellers heading to Batticaloa.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="group rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80 transition-all duration-200 hover:-translate-y-1 hover:shadow-md hover:ring-emerald-500/40"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-slate-900">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Corridor Coverage & CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl bg-[#0B1426] p-8 text-white shadow-xl sm:p-10 lg:flex lg:items-center lg:justify-between lg:gap-10">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
              <MapPin className="h-3.5 w-3.5" />
              Eastern Province Network
            </span>
            <h2 className="mt-4 font-display text-2xl font-extrabold sm:text-3xl">
              Explore live schedules across 6 connected hubs
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
              Select your origin and destination in the Passenger Dashboard to compare
              available buses, LKR fares, crowd levels, and our top recommendation.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {LOCATIONS.map((loc) => (
                <span
                  key={loc.id}
                  className="rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs font-semibold text-slate-200"
                >
                  {loc.name}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-8 flex shrink-0 flex-col gap-3 sm:flex-row lg:mt-0 lg:flex-col">
            <button
              type="button"
              onClick={() => onNavigate('find-bus')}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-400 cursor-pointer"
            >
              <span>Open Passenger Dashboard</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

