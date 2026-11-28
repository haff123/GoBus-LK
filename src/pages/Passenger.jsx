import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpDown,
  Bus,
  Filter,
  RotateCcw,
  SearchX,
  ShieldCheck,
} from 'lucide-react';
import { useBus } from '../hooks/useBus';
import { STOP_MAP } from '../data/busData';
import {
  analyzeJourneys,
  findMatchingBuses,
} from '../utils/transitEngine';
import SearchForm from '../components/SearchForm';
import RecommendationCard from '../components/RecommendationCard';
import DelayAlert from '../components/DelayAlert';
import BusCard from '../components/BusCard';
import JourneyAssistant from '../components/JourneyAssistant';
import ConnectionStatus from '../components/ConnectionStatus';

export default function Passenger() {
  const {
    buses,
    lastSyncedAt,
    connectionStatus,
    retryCloudSync,
  } = useBus();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawFrom = searchParams.get('from') || '';
  const rawTo = searchParams.get('to') || '';

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [sortBy, setSortBy] = useState('recommended');
  const [filterBy, setFilterBy] = useState('all');

  // Refresh time-dependent waiting times every 30 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const hasValidParams =
    Boolean(rawFrom) &&
    Boolean(rawTo) &&
    rawFrom !== rawTo &&
    Boolean(STOP_MAP[rawFrom]) &&
    Boolean(STOP_MAP[rawTo]);

  const invalidReason = useMemo(() => {
    if (!rawFrom && !rawTo) return 'none';
    if (!rawFrom) return 'Missing starting location in search parameters.';
    if (!rawTo) return 'Missing destination in search parameters.';
    if (!STOP_MAP[rawFrom] || !STOP_MAP[rawTo]) {
      return 'One or more selected locations in the URL are invalid.';
    }
    if (rawFrom === rawTo) {
      return 'Starting location and destination cannot be the same.';
    }
    return '';
  }, [rawFrom, rawTo]);

  const matchingBuses = useMemo(() => {
    if (!hasValidParams) return [];
    return findMatchingBuses(buses, rawFrom, rawTo, nowMs);
  }, [buses, rawFrom, rawTo, nowMs, hasValidParams]);

  const analysis = useMemo(() => analyzeJourneys(matchingBuses), [matchingBuses]);

  const displayedBuses = useMemo(() => {
    const filtered = matchingBuses.filter((bus) => {
      if (filterBy === 'express') return bus.type === 'Express';
      if (filterBy === 'local') return bus.type === 'Local';
      if (filterBy === 'on-time') return bus.delayMinutes === 0;
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      if (sortBy === 'earliest') {
        return a.adjustedArrivalMs - b.adjustedArrivalMs || a.id.localeCompare(b.id);
      }
      if (sortBy === 'fastest') {
        return a.totalJourneyMinutes - b.totalJourneyMinutes || a.id.localeCompare(b.id);
      }
      if (sortBy === 'cheapest') {
        return a.estimatedFareLKR - b.estimatedFareLKR || a.totalJourneyMinutes - b.totalJourneyMinutes;
      }
      if (sortBy === 'least-crowded') {
        return a.crowdRank - b.crowdRank || a.totalJourneyMinutes - b.totalJourneyMinutes;
      }
      // Recommended: recommendedBus first, then fastest
      if (analysis.recommendedBus) {
        if (a.id === analysis.recommendedBus.id) return -1;
        if (b.id === analysis.recommendedBus.id) return 1;
      }
      return a.totalJourneyMinutes - b.totalJourneyMinutes || a.estimatedFareLKR - b.estimatedFareLKR;
    });

    return sorted;
  }, [matchingBuses, filterBy, sortBy, analysis.recommendedBus]);

  const fromName = STOP_MAP[rawFrom]?.name || rawFrom;
  const toName = STOP_MAP[rawTo]?.name || rawTo;

  return (
    <div className="animate-fade-in mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#059669]">
            <Bus className="h-3.5 w-3.5" />
            Passenger Dashboard
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
            Find &amp; Compare Buses
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Demonstration schedule &amp; ETA calculations. Updates automatically when
            driver status changes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#64748B]">
          <Link
            to={
              hasValidParams
                ? `/journey-guardian?from=${encodeURIComponent(
                    rawFrom
                  )}&to=${encodeURIComponent(rawTo)}`
                : '/journey-guardian'
            }
            className="btn-primary px-3.5 py-2 text-xs"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open Journey Guardian</span>
          </Link>
          <ConnectionStatus
            status={connectionStatus}
            lastSyncedAt={lastSyncedAt}
            onRetry={retryCloudSync}
          />
          {hasValidParams && (
            <span className="rounded-xl bg-[#0F172A] px-3 py-2 text-white">
              {fromName} → {toName} ({matchingBuses.length}{' '}
              {matchingBuses.length === 1 ? 'bus' : 'buses'})
            </span>
          )}
        </div>
      </div>

      {/* Search Form */}
      <SearchForm
        key={`${rawFrom}-${rawTo}`}
        initialFrom={STOP_MAP[rawFrom] ? rawFrom : 'kalmunai'}
        initialTo={STOP_MAP[rawTo] ? rawTo : 'oluvil'}
        variant="dashboard"
      />

      {/* Invalid URL / Missing Selection States */}
      {invalidReason === 'none' && (
        <div className="card-surface mt-6 p-10 text-center">
          <Bus className="mx-auto h-10 w-10 text-[#059669]" />
          <h2 className="mt-3 text-xl font-bold text-[#0F172A]">
            Choose your route above
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#64748B]">
            Select a starting location and destination, then click{' '}
            <strong>Find My Bus</strong>—or load the Kalmunai → Oluvil demo scenario.
          </p>
          <button
            type="button"
            onClick={() => setSearchParams({ from: 'kalmunai', to: 'oluvil' })}
            className="btn-primary mt-5"
          >
            Load Kalmunai → Oluvil Demo
          </button>
        </div>
      )}

      {invalidReason && invalidReason !== 'none' && (
        <div
          role="alert"
          className="card-surface mt-6 border-[#EF4444]/30 bg-rose-50/70 p-6 text-center"
        >
          <AlertCircle className="mx-auto h-8 w-8 text-[#EF4444]" />
          <h2 className="mt-2 text-lg font-bold text-[#0F172A]">
            Invalid Search Selection
          </h2>
          <p className="mt-1 text-sm text-[#64748B]">{invalidReason}</p>
          <button
            type="button"
            onClick={() => setSearchParams({ from: 'kalmunai', to: 'oluvil' })}
            className="btn-primary mt-4"
          >
            Reset to Kalmunai → Oluvil
          </button>
        </div>
      )}

      {/* Valid Search Results */}
      {hasValidParams && (
        <div className="mt-6 space-y-6">
          {/* Delay Alerts */}
          <DelayAlert
            delayedBuses={analysis.delayedBuses}
            recommendedBus={analysis.recommendedBus}
          />

          {/* Smart Recommendation Card */}
          <RecommendationCard analysis={analysis} />

          {/* Sorting & Filtering Controls */}
          <div className="card-surface flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#64748B] uppercase">
                <Filter className="h-3.5 w-3.5 text-[#059669]" />
                Filter:
              </span>
              {[
                { id: 'all', label: 'All Buses' },
                { id: 'express', label: 'Express' },
                { id: 'local', label: 'Local' },
                { id: 'on-time', label: 'On-Time' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilterBy(opt.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    filterBy === opt.id
                      ? 'bg-[#059669] text-white'
                      : 'bg-[#F8FAFC] text-[#0F172A] ring-1 ring-[#E2E8F0] hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="sort-buses"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#64748B] uppercase"
              >
                <ArrowUpDown className="h-3.5 w-3.5 text-[#059669]" />
                Sort:
              </label>
              <select
                id="sort-buses"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] focus:border-[#059669] focus:outline-none cursor-pointer"
              >
                <option value="recommended">Recommended</option>
                <option value="earliest">Earliest Arrival</option>
                <option value="fastest">Fastest Total Journey</option>
                <option value="cheapest">Lowest Fare</option>
                <option value="least-crowded">Least Crowded</option>
              </select>
            </div>
          </div>

          {/* Bus Cards or Empty State */}
          {displayedBuses.length === 0 ? (
            <div className="card-surface p-10 text-center">
              <SearchX className="mx-auto h-10 w-10 text-[#F59E0B]" />
              <h2 className="mt-3 text-xl font-bold text-[#0F172A]">
                {matchingBuses.length === 0
                  ? 'No direct buses available'
                  : 'No buses match your active filter'}
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-sm text-[#64748B]">
                {matchingBuses.length === 0 ? (
                  <>
                    No active or scheduled direct buses were found from{' '}
                    <strong>{fromName}</strong> to <strong>{toName}</strong>. Try
                    another corridor pair or reset demonstration data from the{' '}
                    <Link to="/driver" className="font-semibold text-[#059669] underline">
                      Driver Dashboard
                    </Link>
                    .
                  </>
                ) : (
                  'Try switching back to All Buses to view all matching departures.'
                )}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                {filterBy !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setFilterBy('all')}
                    className="btn-secondary"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Show All Buses
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSearchParams({ from: 'kalmunai', to: 'oluvil' })}
                  className="btn-primary"
                >
                  Try Kalmunai → Oluvil
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {displayedBuses.map((bus) => (
                <BusCard
                  key={bus.id}
                  bus={bus}
                  isRecommended={analysis.recommendedBus?.id === bus.id}
                  isCheapest={analysis.cheapestBus?.id === bus.id}
                  isLeastCrowded={analysis.leastCrowdedBus?.id === bus.id}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <JourneyAssistant
        fromStopId={hasValidParams ? rawFrom : ''}
        toStopId={hasValidParams ? rawTo : ''}
      />
    </div>
  );
}
