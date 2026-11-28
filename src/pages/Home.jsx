import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bus,
  CheckCircle2,
  Clock,
  Compass,
  LayoutDashboard,
  Radio,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
} from 'lucide-react';
import SearchForm from '../components/SearchForm';

const FEATURES = [
  {
    icon: Search,
    title: 'Smart Bus Search',
    description:
      'Find direct buses along the Eastern Province corridor between any two stops in seconds.',
    badge: 'Available Now',
  },
  {
    icon: Clock,
    title: 'Estimated Arrival Times',
    description:
      'View scheduled arrivals adjusted for reported delays, waiting time, and total journey duration.',
    badge: 'Available Now',
  },
  {
    icon: AlertTriangle,
    title: 'Delay Alerts',
    description:
      'Receive immediate visibility when a bus reports a delay so you can switch to a faster option.',
    badge: 'Available Now',
  },
  {
    icon: Sparkles,
    title: 'Smart Journey Recommendations',
    description:
      'Deterministic ranking highlights the fastest non-full bus and shows minutes saved.',
    badge: 'Available Now',
  },
  {
    icon: LayoutDashboard,
    title: 'Driver Updates',
    description:
      'Drivers can update current stops, delays, and crowd levels, syncing across tabs in real time.',
    badge: 'Available Now',
  },
  {
    icon: Radio,
    title: 'Bus Tracking – Coming in Phase 03',
    description:
      'Interactive Leaflet map visualization for simulated route tracking will be added in Phase 03.',
    badge: 'Phase 03',
    upcoming: true,
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Choose your starting point and destination',
    description:
      'Select your boarding stop and destination from our 11-stop Eastern Province corridor.',
  },
  {
    step: '02',
    title: 'Compare available buses',
    description:
      'Review waiting times, travel durations, LKR fares, crowd levels, and reported delays.',
  },
  {
    step: '03',
    title: 'Select the best journey',
    description:
      'Follow the Smart Journey Recommendation to board the fastest, most comfortable bus.',
  },
];

const BENEFITS = [
  'Reduce unnecessary waiting at bus stands',
  'Make better travel decisions with clear ETAs',
  'Compare transportation costs in LKR upfront',
  'Receive updated journey information when delays occur',
  'Improve communication between drivers and passengers',
];

export default function Home() {
  return (
    <div className="animate-fade-in">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#0F172A] text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <div className="inline-flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#059669]/40 bg-[#059669]/15 px-3 py-1 text-xs font-bold text-emerald-300">
                  <Bus className="h-3.5 w-3.5" />
                  GoBus LK • Less Waiting. Smarter Travelling.
                </span>
                <span className="rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-3 py-1 text-xs font-bold text-[#FBBF24]">
                  Demo Mode
                </span>
              </div>

              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                Your Journey, Made{' '}
                <span className="text-[#10B981]">Smarter.</span>
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Find available buses, check estimated arrival times and discover the
                best journey without unnecessary waiting.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link to="/find-bus?from=kalmunai&to=oluvil" className="btn-primary px-6 py-3">
                  <Compass className="h-4 w-4" />
                  <span>Explore Kalmunai → Oluvil Demo</span>
                </Link>
                <Link
                  to="/track-bus"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
                >
                  <Radio className="h-4 w-4 text-[#10B981]" />
                  <span>Track Bus (Phase 03)</span>
                </Link>
              </div>
            </div>

            {/* Local Transportation SVG Illustration */}
            <div className="hidden justify-center lg:flex" aria-hidden="true">
              <svg
                viewBox="0 0 380 260"
                className="w-full max-w-sm drop-shadow-2xl"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect x="10" y="18" width="360" height="224" rx="24" fill="#1E293B" stroke="#334155" />
                <path
                  d="M42 182C96 182 118 92 190 92C262 92 282 146 338 146"
                  stroke="#059669"
                  strokeWidth="4"
                  strokeDasharray="8 6"
                  strokeLinecap="round"
                />
                <circle cx="42" cy="182" r="9" fill="#10B981" />
                <circle cx="190" cy="92" r="9" fill="#F59E0B" />
                <circle cx="338" cy="146" r="9" fill="#10B981" />
                <rect x="128" y="48" width="124" height="72" rx="14" fill="#FFFFFF" />
                <rect x="140" y="60" width="100" height="28" rx="6" fill="#0F172A" />
                <circle cx="154" cy="104" r="7" fill="#059669" />
                <circle cx="226" cy="104" r="7" fill="#059669" />
                <rect x="40" y="200" width="90" height="12" rx="6" fill="#334155" />
                <rect x="145" y="200" width="110" height="12" rx="6" fill="#059669" fillOpacity="0.45" />
                <rect x="270" y="200" width="70" height="12" rx="6" fill="#334155" />
              </svg>
            </div>
          </div>

          {/* Journey Search Form */}
          <div className="mt-10">
            <SearchForm initialFrom="kalmunai" initialTo="oluvil" variant="hero" />
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-bold tracking-wider text-[#059669] uppercase">
            Capabilities
          </p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
            Built for Sri Lankan Commuters
          </h2>
          <p className="mt-2 text-sm text-[#64748B]">
            Practical tools for passengers and drivers—clearly separating live Phase 02
            features from upcoming Phase 03 map tracking.
          </p>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="card-surface p-6">
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                      item.upcoming
                        ? 'bg-amber-50 text-[#F59E0B]'
                        : 'bg-emerald-50 text-[#059669]'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      item.upcoming
                        ? 'bg-amber-50 text-amber-800 ring-1 ring-[#F59E0B]/30'
                        : 'bg-emerald-50 text-[#059669]'
                    }`}
                  >
                    {item.badge}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-bold text-[#0F172A]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works Section */}
      <section className="border-y border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-bold tracking-wider text-[#059669] uppercase">
              How It Works
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
              Three Simple Steps to Plan Your Trip
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {HOW_IT_WORKS.map((step) => (
              <div
                key={step.step}
                className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F172A] text-xs font-extrabold text-[#10B981]">
                  {step.step}
                </span>
                <h3 className="mt-4 text-base font-bold text-[#0F172A]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Smart Bus Booking Feature Highlight */}
      <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
        <div className="card-surface flex flex-col justify-between gap-6 border-[#059669]/30 bg-emerald-50/50 p-6 sm:p-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#059669] px-3 py-1 text-xs font-bold text-white">
              <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
              GoBus Smart Booking
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
              Book Your Bus. Secure Your Seat.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B] sm:text-base">
              Find suitable buses, select available seats, reserve your journey and
              receive a digital ticket.
            </p>
          </div>
          <Link to="/book-bus" className="btn-primary shrink-0 px-6 py-3">
            <Ticket className="h-4 w-4" aria-hidden="true" />
            <span>Book a Bus</span>
          </Link>
        </div>
      </section>

      {/* Journey Guardian Feature Highlight */}
      <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-[#0F172A] p-6 text-white shadow-sm sm:p-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#059669]/40 bg-[#059669]/15 px-3 py-1 text-xs font-bold text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                GoBus LK 2.0 • Journey Guardian
              </span>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                Your journey, protected from unexpected delays.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
                Know when to leave, stay within your budget and discover better
                alternatives when your travel plans change.
              </p>
            </div>
            <Link to="/journey-guardian" className="btn-primary shrink-0 px-6 py-3">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Plan My Journey</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="card-surface grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#059669] uppercase">
              Why GoBus LK
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
              Practical Benefits for Everyday Travel
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
              By connecting driver status updates directly to passenger journey
              recommendations, GoBus LK helps commuters make informed decisions before
              heading to the bus halt.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/find-bus?from=kalmunai&to=oluvil" className="btn-primary">
                <span>Try Passenger Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/driver" className="btn-secondary">
                <span>Open Driver Dashboard</span>
              </Link>
            </div>
          </div>

          <ul className="space-y-3">
            {BENEFITS.map((benefit) => (
              <li
                key={benefit}
                className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm font-semibold text-[#0F172A]"
              >
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#16A34A]" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
