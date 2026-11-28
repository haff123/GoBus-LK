import { Link } from 'react-router-dom';
import {
  Award,
  Bus,
  Code2,
  Compass,
  GraduationCap,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';

const TARGET_USERS = [
  { icon: GraduationCap, label: 'University students (including SEUSL commuters)' },
  { icon: Bus, label: 'Daily commuters along the Eastern Province corridor' },
  { icon: Users, label: 'General passengers planning occasional inter-town trips' },
  { icon: Compass, label: 'Bus drivers and conductors sharing trip updates' },
];

const IMPLEMENTED_TECH = [
  'React JS 19 & Vite',
  'Tailwind CSS v4',
  'React Router DOM',
  'Lucide React Icons',
  'React Context API & LocalStorage',
  'Leaflet & React Leaflet (OpenStreetMap)',
  'Vitest & ESLint',
];

const FUTURE_VISION = [
  'Verified public transport schedules',
  'Real-time GPS tracking',
  'Centralized transportation database',
  'Authenticated driver accounts',
  'Cross-device synchronization',
  'Multilingual accessibility (Tamil, Sinhala, English)',
  'Islandwide expansion',
];

export default function About() {
  return (
    <div className="animate-fade-in mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-[#0F172A] p-8 text-white shadow-sm sm:p-10">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#059669]/40 bg-[#059669]/15 px-3 py-1 text-xs font-bold text-emerald-300">
          <Award className="h-3.5 w-3.5" aria-hidden="true" />
          MLH Campus Hack Days SEUSL 2026
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
          About GoBus LK
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          <strong className="text-white">Less Waiting. Smarter Travelling.</strong> GoBus
          LK is a Transportation &amp; Mobility prototype built in 3 hours to help Sri
          Lankan commuters access reliable route, arrival, and delay information.
        </p>
      </div>

      {/* Problem, Solution & Innovation */}
      <div className="mt-6 grid gap-6 md:grid-cols-3">
        <section className="card-surface p-6">
          <Bus className="h-5 w-5 text-[#059669]" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-[#0F172A]">Our Problem</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
            Passengers experience unnecessary waiting because reliable public
            transportation information is difficult to access.
          </p>
        </section>

        <section className="card-surface p-6">
          <Compass className="h-5 w-5 text-[#059669]" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-[#0F172A]">Our Solution</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
            GoBus LK provides journey search, arrival estimates, delay information,
            intelligent bus comparisons, and driver-reported status updates.
          </p>
        </section>

        <section className="card-surface p-6">
          <Sparkles className="h-5 w-5 text-[#059669]" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-[#0F172A]">Our Innovation</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
            Dynamic Smart Journey Recommendation automatically identifies better
            alternatives when transportation conditions change.
          </p>
        </section>
      </div>

      {/* Target Users & Implemented Technology */}
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="card-surface p-6">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#059669]" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[#0F172A]">Target Users</h2>
          </div>
          <ul className="mt-4 space-y-2.5">
            {TARGET_USERS.map((item) => {
              const Icon = item.icon;
              return (
                <li
                  key={item.label}
                  className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium text-[#0F172A]"
                >
                  <Icon className="h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
                  <span>{item.label}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card-surface p-6">
          <div className="flex items-center gap-2">
            <Code2 className="h-5 w-5 text-[#059669]" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[#0F172A]">
              Implemented Technology
            </h2>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {IMPLEMENTED_TECH.map((tech) => (
              <span
                key={tech}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A]"
              >
                {tech}
              </span>
            ))}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-[#64748B]">
            All data currently runs in Demo Mode using client-side state and
            LocalStorage synchronization within the same browser origin.
          </p>
        </section>
      </div>

      {/* Future Vision (Clearly Distinguished from Implemented Functionality) */}
      <section className="card-surface mt-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#0F172A]">Future Vision</h2>
          <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-bold text-[#64748B]">
            Planned Post-Hackathon Roadmap
          </span>
        </div>
        <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {FUTURE_VISION.map((item) => (
            <li
              key={item}
              className="flex items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-semibold text-[#0F172A]"
            >
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#059669]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Prototype Scope Notice */}
      <div className="mt-6 rounded-2xl border border-[#F59E0B]/30 bg-amber-50 p-5 text-sm text-amber-900">
        <div className="flex items-center gap-2 font-bold">
          <ShieldAlert className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
          Prototype Scope Notice
        </div>
        <p className="mt-1 text-xs leading-relaxed text-amber-800">
          This application runs in Demo Mode with simulated transportation data. It
          does not connect to official live GPS feeds, authenticated driver accounts,
          or payment gateways.
        </p>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/find-bus?from=kalmunai&to=oluvil" className="btn-primary">
          Explore Passenger Dashboard
        </Link>
        <Link to="/track-bus" className="btn-secondary">
          Open Bus Tracking
        </Link>
      </div>
    </div>
  );
}
