import { ArrowRight, Award, Bus, Clock, MapPin, Users } from 'lucide-react';
import { LOCATIONS } from '../data/busData';

export default function AboutPage({ onNavigate }) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="animate-fade-up rounded-3xl bg-[#0B1426] p-8 text-white shadow-xl sm:p-12">
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3.5 py-1 text-xs font-bold text-emerald-300 ring-1 ring-emerald-500/30">
          <Award className="h-3.5 w-3.5" />
          MLH Campus Hack Days SEUSL 2026
        </span>
        <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          About GoBus LK
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-300">
          <strong className="text-white">Less Waiting. Smarter Travelling.</strong> GoBus
          LK is a practical public transport assistant built to reduce uncertainty for
          Sri Lankan bus passengers—starting with the busy Eastern Province corridor.
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Clock className="h-5 w-5" />
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-slate-900">
            The Problem We Solve
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Passengers often wait at bus stands without knowing when the next bus will
            arrive, whether it is delayed, how crowded it is, or what the fare will be.
            GoBus LK brings all of this into a single, fast, mobile-friendly view.
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Users className="h-5 w-5" />
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-slate-900">
            Practical &amp; Lightweight
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Built with React, Vite, Tailwind CSS, Lucide icons, and LocalStorage—no
            accounts, paid APIs, or heavy setup required. Everything works smoothly on
            both mobile phones and desktop browsers.
          </p>
        </div>
      </div>

      <div className="mt-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
        <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-emerald-600 uppercase">
          <Bus className="h-4 w-4" />
          Supported Locations
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {LOCATIONS.map((loc) => (
            <div
              key={loc.id}
              className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200/70"
            >
              <MapPin className="h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <p className="text-sm font-bold text-slate-900">{loc.name}</p>
                <p className="text-xs text-slate-500">{loc.subtitle}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={() => onNavigate('find-bus')}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-500 cursor-pointer"
          >
            <span>Plan a Journey Now</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

