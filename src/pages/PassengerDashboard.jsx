import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Bus,
  CheckCircle2,
  Filter,
  History,
  RotateCcw,
  SearchX,
  Sparkles,
  Users,
} from 'lucide-react';
import BusCard from '../components/BusCard';
import JourneySearchForm from '../components/JourneySearchForm';
import { findMatchingBuses } from '../data/busData';

export default function PassengerDashboard({
  buses,
  from,
  to,
  onFromChange,
  onToChange,
  onSearch,
  recentSearches,
  savedBusIds,
  onToggleSaveBus,
}) {
  const [statusFilter, setStatusFilter] = useState('all'); // all | on-time
  const [crowdFilter, setCrowdFilter] = useState('all'); // all | comfortable
  const [savedOnly, setSavedOnly] = useState(false);

  const allMatchingBuses = useMemo(
    () => findMatchingBuses(buses, from, to),
    [buses, from, to]
  );

  const filteredBuses = useMemo(() => {
    return allMatchingBuses.filter((bus) => {
      if (statusFilter === 'on-time' && bus.status !== 'On Time') return false;
      if (crowdFilter === 'comfortable' && bus.crowdLevel === 'High') return false;
      if (savedOnly && !savedBusIds.includes(bus.id)) return false;
      return true;
    });
  }, [allMatchingBuses, statusFilter, crowdFilter, savedOnly, savedBusIds]);

  const recommendedBus = filteredBuses.find((b) => b.isRecommended) || filteredBuses[0] || null;
  const otherBuses = recommendedBus
    ? filteredBuses.filter((b) => b.id !== recommendedBus.id)
    : [];

  const hasActiveFilters =
    statusFilter !== 'all' || crowdFilter !== 'all' || savedOnly;

  const resetFilters = () => {
    setStatusFilter('all');
    setCrowdFilter('all');
    setSavedOnly(false);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
            <Bus className="h-3.5 w-3.5" />
            Passenger Dashboard
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Find Your Next Bus
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Compare arrival times, travel duration, LKR fares, crowd levels, and punctuality.
          </p>
        </div>

        {from && to && from !== to && (
          <div className="inline-flex items-center gap-2 rounded-xl bg-[#0B1426] px-4 py-2.5 text-xs font-semibold text-white shadow-sm">
            <span className="text-slate-300">Route:</span>
            <span>{from}</span>
            <ArrowRight className="h-3.5 w-3.5 text-emerald-400" />
            <span className="text-emerald-300">{to}</span>
          </div>
        )}
      </div>

      {/* Journey Search Form */}
      <JourneySearchForm
        from={from}
        to={to}
        onFromChange={onFromChange}
        onToChange={onToChange}
        onSearch={(newFrom, newTo) => {
          resetFilters();
          onSearch(newFrom, newTo);
        }}
        variant="dashboard"
      />

      {/* Recent Searches (LocalStorage) */}
      {recentSearches.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <History className="h-3.5 w-3.5" />
            Recent:
          </span>
          {recentSearches.map((item) => {
            const isCurrent = item.from === from && item.to === to;
            return (
              <button
                key={`${item.from}-${item.to}`}
                type="button"
                onClick={() => {
                  resetFilters();
                  onSearch(item.from, item.to);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{item.from}</span>
                <ArrowRight className="h-3 w-3" />
                <span>{item.to}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Filter Bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200/80">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 uppercase">
            <Filter className="h-3.5 w-3.5 text-emerald-600" />
            Filters:
          </span>

          <button
            type="button"
            onClick={() =>
              setStatusFilter((prev) => (prev === 'on-time' ? 'all' : 'on-time'))
            }
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              statusFilter === 'on-time'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            On Time Only
          </button>

          <button
            type="button"
            onClick={() =>
              setCrowdFilter((prev) =>
                prev === 'comfortable' ? 'all' : 'comfortable'
              )
            }
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              crowdFilter === 'comfortable'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Low / Moderate Crowd
          </button>

          <button
            type="button"
            onClick={() => setSavedOnly((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              savedOnly
                ? 'bg-[#0B1426] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            Saved ({savedBusIds.length})
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs font-semibold text-slate-500">
          <span>
            Showing <strong className="text-slate-900">{filteredBuses.length}</strong>{' '}
            {filteredBuses.length === 1 ? 'bus' : 'buses'}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-emerald-600 hover:text-emerald-700 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Results Area */}
      <div className="mt-6 space-y-6">
        {!from || !to || from === to ? (
          <div className="rounded-2xl bg-white p-10 text-center shadow-sm ring-1 ring-slate-200">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <Bus className="h-7 w-7" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-slate-900">
              Select your starting point and destination
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Choose two different stops above and click <strong>Find My Bus</strong> to
              view available schedules and fares.
            </p>
          </div>
        ) : filteredBuses.length === 0 ? (
          /* Empty Search Result Handling */
          <div className="animate-fade-up rounded-2xl bg-white p-10 text-center shadow-sm ring-1 ring-slate-200">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-200">
              <SearchX className="h-7 w-7" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-slate-900">
              No matching buses found
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-600">
              {hasActiveFilters ? (
                <>
                  No buses from <strong>{from}</strong> to <strong>{to}</strong> match
                  your active filters. Try clearing your filters to see all available
                  services.
                </>
              ) : (
                <>
                  There are currently no direct sample buses scheduled between{' '}
                  <strong>{from}</strong> and <strong>{to}</strong>. Try connecting via{' '}
                  <strong>Kalmunai</strong> or <strong>Akkaraipattu</strong>, or test
                  one of our main corridor routes.
                </>
              )}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0B1426] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-slate-800 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  Clear All Filters
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  resetFilters();
                  onSearch('Oluvil', 'Batticaloa');
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-500 cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                Try Oluvil → Batticaloa
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Recommended Bus Section */}
            {recommendedBus && (
              <section aria-label="Recommended bus">
                <BusCard
                  bus={recommendedBus}
                  featured
                  isSaved={savedBusIds.includes(recommendedBus.id)}
                  onToggleSave={onToggleSaveBus}
                />
              </section>
            )}

            {/* Other Available Buses */}
            {otherBuses.length > 0 && (
              <section aria-label="Other available buses" className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Other Available Buses ({otherBuses.length})
                  </h2>
                  <span className="text-xs font-medium text-slate-500">
                    Sorted by fastest &amp; most reliable
                  </span>
                </div>
                <div className="grid gap-4">
                  {otherBuses.map((bus) => (
                    <BusCard
                      key={bus.id}
                      bus={bus}
                      isSaved={savedBusIds.includes(bus.id)}
                      onToggleSave={onToggleSaveBus}
                    />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}

