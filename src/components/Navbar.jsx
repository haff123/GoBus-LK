import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Globe, LogOut, Menu, UserCheck, X } from 'lucide-react';
import { useBus } from '../hooks/useBus';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';

const NAV_LINKS = [
  { to: '/', key: 'nav.home', end: true },
  { to: '/find-bus', key: 'nav.findBus' },
  { to: '/book-bus', key: 'nav.bookBus' },
  { to: '/journey-planner', key: 'nav.planner' },
  { to: '/journey-guardian', key: 'nav.guardian' },
  { to: '/track-bus', key: 'nav.trackBus' },
  { to: '/my-bookings', key: 'nav.myBookings' },
  { to: '/qr-stops', key: 'nav.qrStops' },
  { to: '/driver', key: 'nav.driver' },
  { to: '/operator', key: 'nav.operator' },
  { to: '/about', key: 'nav.about' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { demoMode, isCloudMode } = useBus();
  const { user, signOut } = useAuth();
  const { language, setLanguage, t } = useLanguage();

  return (
    <header className="sticky top-0 z-50 border-b border-[#E2E8F0]/20 bg-[#0F172A] text-white shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6 lg:px-8">
        {/* GoBus LK Brand & SVG Logo */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex shrink-0 items-center gap-2.5 rounded-xl py-1 pr-2 transition-opacity hover:opacity-95"
        >
          <img
            src="/images/gobus-logo.svg"
            alt="GoBus LK Logo"
            className="h-9 w-9 rounded-xl shadow-md shadow-emerald-950/30"
          />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-extrabold tracking-tight text-white sm:text-lg">
                GoBus <span className="text-[#10B981]">LK</span>
              </span>
              {demoMode && (
                <span className="hidden rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#FBBF24] uppercase sm:inline">
                  Demo
                </span>
              )}
            </div>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav
          className="hidden flex-wrap items-center gap-0.5 xl:flex"
          aria-label="Primary navigation"
        >
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#059669] text-white shadow-sm'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              {t(link.key)}
            </NavLink>
          ))}
        </nav>

        {/* Language Selector & Auth */}
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800/80 px-2 py-1">
            <Globe className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
            <select
              aria-label="Select language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option
                  key={lang.code}
                  value={lang.code}
                  className="bg-[#0F172A] text-white"
                >
                  {lang.nativeLabel}
                </option>
              ))}
            </select>
          </div>

          {isCloudMode && user && (
            <button
              type="button"
              onClick={() => signOut()}
              title={`Signed in as ${user.email}`}
              className="hidden items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-slate-700 sm:inline-flex cursor-pointer"
            >
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <LogOut className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            </button>
          )}

          {/* Mobile / Tablet Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-xl p-2 text-slate-300 transition-colors hover:bg-white/10 hover:text-white xl:hidden cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Navigation Drawer */}
      {mobileOpen && (
        <nav
          className="border-t border-slate-800 bg-[#0F172A] px-4 py-3 xl:hidden"
          aria-label="Mobile navigation"
        >
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#059669] text-white'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                {t(link.key)}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
