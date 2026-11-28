import { Link } from 'react-router-dom';
import { Award, Bus, Code2, ShieldAlert } from 'lucide-react';

export default function About() {
  return (
    <div className="animate-fade-in mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl bg-[#0F172A] p-8 text-white shadow-sm sm:p-10">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#059669]/40 bg-[#059669]/15 px-3 py-1 text-xs font-bold text-emerald-300">
          <Award className="h-3.5 w-3.5" />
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

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="card-surface p-6">
          <Bus className="h-5 w-5 text-[#059669]" />
          <h2 className="mt-3 text-lg font-bold text-[#0F172A]">
            Problem Statement
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
            Passengers struggle to access reliable information about public transport
            routes, arrival times, and delays. GoBus LK provides a practical,
            mobile-first interface to plan journeys and reduce unnecessary waiting.
          </p>
        </div>

        <div className="card-surface p-6">
          <Code2 className="h-5 w-5 text-[#059669]" />
          <h2 className="mt-3 text-lg font-bold text-[#0F172A]">
            Technology Foundation
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
            Built with React JS, Vite, Tailwind CSS, React Router DOM, Lucide React,
            React Leaflet, Context API, LocalStorage, and Vitest.
          </p>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-[#F59E0B]/30 bg-amber-50 p-5 text-sm text-amber-900">
        <div className="flex items-center gap-2 font-bold">
          <ShieldAlert className="h-4 w-4 text-[#F59E0B]" />
          Prototype Scope Notice
        </div>
        <p className="mt-1 text-xs leading-relaxed text-amber-800">
          This application runs in Demo Mode with simulated transportation data. It
          does not connect to official live GPS feeds, authentication, or payment
          gateways.
        </p>
      </div>

      <div className="mt-8">
        <Link to="/find-bus" className="btn-primary">
          Explore Passenger Dashboard
        </Link>
      </div>
    </div>
  );
}

