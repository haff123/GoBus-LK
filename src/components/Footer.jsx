import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

const QUICK_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/find-bus', label: 'Find Bus' },
  { to: '/journey-planner', label: 'Transfer Planner' },
  { to: '/journey-guardian', label: 'Journey Guardian' },
  { to: '/track-bus', label: 'Track Bus' },
  { to: '/qr-stops', label: 'QR Bus Stops' },
  { to: '/service-alerts', label: 'Service Alerts' },
  { to: '/community', label: 'Community Reports' },
  { to: '/driver', label: 'Driver Dashboard' },
  { to: '/operator', label: 'Operator Analytics' },
  { to: '/about', label: 'About' },
];

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-[#E2E8F0] bg-[#0F172A] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          {/* Brand & Description */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <img
                src="/images/gobus-logo.svg"
                alt="GoBus LK Logo"
                className="h-9 w-9 rounded-lg"
              />
              <div>
                <p className="text-base font-extrabold text-white">
                  GoBus <span className="text-[#10B981]">LK</span>
                </p>
                <p className="text-xs font-medium text-[#10B981]">
                  Less Waiting. Smarter Travelling.
                </p>
              </div>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-slate-400">
              An intelligent public transportation web application for Sri Lanka
              designed to help passengers plan bus journeys, estimate arrivals, and
              avoid unnecessary waiting.
            </p>
          </div>

          {/* Quick Navigation Links */}
          <div>
            <h2 className="text-xs font-bold tracking-wider text-white uppercase">
              Quick Navigation
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {QUICK_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-slate-400 transition-colors hover:text-[#10B981]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Hackathon & Demo Info */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold tracking-wider text-white uppercase">
              Hackathon Prototype
            </h2>
            <p className="text-sm font-semibold text-white">
              MLH Campus Hack Days SEUSL 2026
            </p>
            <div className="inline-flex items-start gap-2 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-3 text-xs text-amber-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
              <span>
                <strong>Demo Mode:</strong> Simulated transportation data is used
                for prototype demonstration.
              </span>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} GoBus LK. All rights reserved.</p>
          <p>Phase 01: Project Foundation • Transportation &amp; Mobility</p>
        </div>
      </div>
    </footer>
  );
}
