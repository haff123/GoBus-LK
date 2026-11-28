import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Bus,
  Calendar,
  Filter,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  Ticket,
  Users,
} from 'lucide-react';
import { BUS_STOPS } from '../data/busData';
import { useBus } from '../hooks/useBus';
import { getSupabaseClient } from '../lib/supabase';
import {
  getLocalSeatAvailability,
  loadCloudSeatAvailability,
} from '../services/bookingService';
import { filterAndSortBookableBuses, getColomboDateKey } from '../utils/bookableBuses';
import BookableBusCard from '../components/BookableBusCard';
import ConnectionStatus from '../components/ConnectionStatus';

const BUS_TYPES = ['Normal', 'Express', 'Semi Luxury', 'Luxury'];
const DEPARTURE_PERIODS = ['', 'Morning', 'Afternoon', 'Evening'];
const AMENITY_OPTIONS = [
  'Air Conditioning',
  'Comfortable Seating',
  'Luggage Space',
  'USB Charging',
  'Wi-Fi',
];

export default function BookBus() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    buses,
    isCloudMode,
    isOfflineReadOnly,
    connectionStatus,
    cloudError,
    lastSyncedAt,
    retryCloudSync,
  } = useBus();

  const [fromStopId, setFromStopId] = useState(searchParams.get('from') || '');
  const [toStopId, setToStopId] = useState(searchParams.get('to') || '');
  const [travelDate, setTravelDate] = useState(searchParams.get('date') || '');
  const [passengerCount, setPassengerCount] = useState(
    Number(searchParams.get('passengers') || 1)
  );
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [departurePeriod, setDeparturePeriod] = useState('');
  const [maxFare, setMaxFare] = useState('');
  const [minSeats, setMinSeats] = useState('');
  const [selectedAmenities, setSelectedAmenities] = useState([]);
  const [sortBy, setSortBy] = useState('earliest');

  const [cloudSeatMap, setCloudSeatMap] = useState({});
  const [nowMs] = useState(() => Date.now());

  const bookableSourceBuses = useMemo(
    () => buses.filter((b) => b.bookingEnabled),
    [buses]
  );

  // Load real seat allocations in Cloud Mode or Local Demo Mode
  useEffect(() => {
    if (!isCloudMode || isOfflineReadOnly) return;
    const supabase = getSupabaseClient();
    if (!supabase || bookableSourceBuses.length === 0) return;

    let active = true;
    Promise.all(
      bookableSourceBuses.map(async (bus) => {
        const res = await loadCloudSeatAvailability(supabase, bus.id);
        return [bus.id, res.ok ? res.seats : null];
      })
    ).then((entries) => {
      if (!active) return;
      const next = {};
      for (const [id, seats] of entries) {
        if (seats) next[id] = seats;
      }
      setCloudSeatMap(next);
    });
    return () => {
      active = false;
    };
  }, [isCloudMode, isOfflineReadOnly, bookableSourceBuses]);

  const seatMapByTripId = useMemo(() => {
    if (isCloudMode) return cloudSeatMap;
    const map = {};
    for (const bus of bookableSourceBuses) {
      map[bus.id] = getLocalSeatAvailability(
        bus.id,
        globalThis.localStorage,
        bus.seatLayoutId || 'layout-32-standard',
        bus.seatCapacity
      );
    }
    return map;
  }, [isCloudMode, cloudSeatMap, bookableSourceBuses]);

  const filteredBuses = useMemo(
    () =>
      filterAndSortBookableBuses(
        buses,
        {
          fromStopId,
          toStopId,
          travelDate,
          passengerCount,
          busTypes: selectedTypes,
          departurePeriod,
          maxFare: maxFare ? Number(maxFare) : null,
          minAvailableSeats: minSeats ? Number(minSeats) : 0,
          amenities: selectedAmenities,
          sortBy,
        },
        seatMapByTripId,
        nowMs
      ),
    [
      buses,
      fromStopId,
      toStopId,
      travelDate,
      passengerCount,
      selectedTypes,
      departurePeriod,
      maxFare,
      minSeats,
      selectedAmenities,
      sortBy,
      seatMapByTripId,
      nowMs,
    ]
  );

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (fromStopId) params.set('from', fromStopId);
    if (toStopId) params.set('to', toStopId);
    if (travelDate) params.set('date', travelDate);
    if (passengerCount > 1) params.set('passengers', String(passengerCount));
    setSearchParams(params);
  };

  const handleResetFilters = () => {
    setFromStopId('');
    setToStopId('');
    setTravelDate('');
    setPassengerCount(1);
    setSelectedTypes([]);
    setDeparturePeriod('');
    setMaxFare('');
    setMinSeats('');
    setSelectedAmenities([]);
    setSortBy('earliest');
    setSearchParams({});
  };

  const toggleType = (type) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const toggleAmenity = (amenity) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity]
    );
  };

  const isLoadingCloud =
    isCloudMode && connectionStatus === 'Connecting to Cloud' && buses.length === 0;
  const hasCloudError =
    isCloudMode &&
    Boolean(cloudError) &&
    buses.length === 0;
  const missingBookingConfig =
    !isLoadingCloud && !hasCloudError && bookableSourceBuses.length === 0;

  return (
    <div className="bg-[#F8FAFC] pb-16">
      {/* Header Banner */}
      <section className="bg-[#0F172A] py-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#059669]/20 px-3 py-1 text-xs font-bold text-[#10B981]">
                <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                GoBus Smart Booking
              </span>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Book Your Bus
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
                Find your perfect journey, select your seat and travel with confidence.
              </p>
            </div>
            <ConnectionStatus
              connectionStatus={connectionStatus}
              lastSyncedAt={lastSyncedAt}
              onRetry={retryCloudSync}
            />
          </div>

          {/* Search Form */}
          <form
            onSubmit={handleSearchSubmit}
            className="mt-7 grid gap-3 rounded-2xl border border-slate-700/80 bg-white/95 p-4 text-[#0F172A] shadow-lg sm:grid-cols-2 lg:grid-cols-5"
          >
            <div>
              <label className="mb-1 block text-xs font-bold text-[#475569]">
                Starting Location
              </label>
              <select
                value={fromStopId}
                onChange={(e) => setFromStopId(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-sm font-semibold focus:border-[#059669] focus:outline-none"
              >
                <option value="">All Origins</option>
                {BUS_STOPS.map((stop) => (
                  <option key={stop.id} value={stop.id}>
                    {stop.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#475569]">
                Destination
              </label>
              <select
                value={toStopId}
                onChange={(e) => setToStopId(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-sm font-semibold focus:border-[#059669] focus:outline-none"
              >
                <option value="">All Destinations</option>
                {BUS_STOPS.map((stop) => (
                  <option key={stop.id} value={stop.id}>
                    {stop.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#475569]">
                Travel Date
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#64748B]" />
                <input
                  type="date"
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2 pr-3 pl-9 text-sm font-semibold focus:border-[#059669] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#475569]">
                Passengers (1–4)
              </label>
              <div className="relative">
                <Users className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#64748B]" />
                <select
                  value={passengerCount}
                  onChange={(e) => setPassengerCount(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2.5 pr-3 pl-9 text-sm font-semibold focus:border-[#059669] focus:outline-none"
                >
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'Passenger' : 'Passengers'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-end gap-2">
              <button type="submit" className="btn-primary flex-1 py-2.5 text-sm">
                <Search className="h-4 w-4" aria-hidden="true" />
                Search Buses
              </button>
              <button
                type="button"
                onClick={handleResetFilters}
                title="Reset Filters"
                className="btn-secondary px-3 py-2.5 text-xs"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Main Content */}
      <div className="mx-auto mt-8 grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-[270px_1fr] lg:px-8">
        {/* Sidebar Filters */}
        <aside className="card-surface h-fit space-y-5 p-5">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#0F172A]">
              <Filter className="h-4 w-4 text-[#059669]" aria-hidden="true" />
              Filters
            </span>
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-bold text-[#059669] hover:underline"
            >
              Reset Filters
            </button>
          </div>

          {/* Bus Type */}
          <div>
            <p className="text-xs font-bold tracking-wider text-[#64748B] uppercase">
              Bus Type
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {BUS_TYPES.map((type) => {
                const active = selectedTypes.includes(type);
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => toggleType(type)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                      active
                        ? 'bg-[#059669] text-white'
                        : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:bg-emerald-50'
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Departure Time */}
          <div>
            <label className="text-xs font-bold tracking-wider text-[#64748B] uppercase">
              Departure Time
            </label>
            <select
              value={departurePeriod}
              onChange={(e) => setDeparturePeriod(e.target.value)}
              className="mt-2 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A]"
            >
              {DEPARTURE_PERIODS.map((p) => (
                <option key={p || 'all'} value={p}>
                  {p || 'Any Time'}
                </option>
              ))}
            </select>
          </div>

          {/* Max Fare & Min Available Seats */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-[#64748B] uppercase">
                Max Fare (LKR)
              </label>
              <input
                type="number"
                min="0"
                placeholder="e.g. 150"
                value={maxFare}
                onChange={(e) => setMaxFare(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#64748B] uppercase">
                Min Seats
              </label>
              <input
                type="number"
                min="1"
                max="40"
                placeholder="e.g. 2"
                value={minSeats}
                onChange={(e) => setMinSeats(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-xs font-semibold"
              />
            </div>
          </div>

          {/* Amenities */}
          <div>
            <p className="text-xs font-bold tracking-wider text-[#64748B] uppercase">
              Amenities
            </p>
            <div className="mt-2 space-y-2">
              {AMENITY_OPTIONS.map((amenity) => (
                <label
                  key={amenity}
                  className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#0F172A]"
                >
                  <input
                    type="checkbox"
                    checked={selectedAmenities.includes(amenity)}
                    onChange={() => toggleAmenity(amenity)}
                    className="h-4 w-4 rounded border-slate-300 text-[#059669] focus:ring-[#059669]"
                  />
                  {amenity}
                </label>
              ))}
            </div>
          </div>
        </aside>

        {/* Results Column */}
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="card-surface flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex items-center gap-2">
              <Bus className="h-4 w-4 text-[#059669]" aria-hidden="true" />
              <span className="text-sm font-extrabold text-[#0F172A]">
                {filteredBuses.length}{' '}
                {filteredBuses.length === 1 ? 'bus available' : 'buses available'}
              </span>
              {!isCloudMode && (
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                  Local Demo Mode
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-[#64748B]">Sort by:</label>
              <select
                aria-label="Sort buses"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-bold text-[#0F172A]"
              >
                <option value="earliest">Earliest departure</option>
                <option value="lowest_fare">Lowest fare</option>
                <option value="fastest">Fastest journey</option>
                <option value="most_seats">Most available seats</option>
              </select>
            </div>
          </div>

          {/* Loading State */}
          {isLoadingCloud && (
            <div className="card-surface flex flex-col items-center justify-center p-12 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#059669]" />
              <p className="mt-3 text-sm font-bold text-[#0F172A]">
                Finding available buses...
              </p>
            </div>
          )}

          {/* Cloud Error State */}
          {hasCloudError && (
            <div className="card-surface border-red-200 bg-red-50/70 p-8 text-center">
              <AlertCircle className="mx-auto h-9 w-9 text-[#EF4444]" />
              <h2 className="mt-3 text-lg font-extrabold text-[#0F172A]">
                Unable to retrieve current bus availability.
              </h2>
              <p className="mt-1 text-xs text-[#64748B]">{cloudError}</p>
              <button
                type="button"
                onClick={retryCloudSync}
                className="btn-primary mt-4 px-5 py-2 text-xs"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </button>
            </div>
          )}

          {/* Missing Booking Config */}
          {missingBookingConfig && (
            <div className="card-surface p-8 text-center">
              <AlertCircle className="mx-auto h-9 w-9 text-[#F59E0B]" />
              <h2 className="mt-3 text-lg font-extrabold text-[#0F172A]">
                No reservation-enabled services are configured.
              </h2>
              <p className="mt-1 text-xs text-[#64748B]">
                Run the Supabase booking demo seed or switch to Local Demo Mode.
              </p>
            </div>
          )}

          {/* Empty Filter Match State */}
          {!isLoadingCloud &&
            !hasCloudError &&
            !missingBookingConfig &&
            filteredBuses.length === 0 && (
              <div className="card-surface p-10 text-center">
                <Bus className="mx-auto h-10 w-10 text-[#64748B]" />
                <h2 className="mt-3 text-lg font-extrabold text-[#0F172A]">
                  No buses match your search. Try changing your route or travel date.
                </h2>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="btn-primary px-4 py-2 text-xs"
                  >
                    Reset Filters
                  </button>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="btn-secondary px-4 py-2 text-xs"
                  >
                    Browse All Available Buses
                  </button>
                  <button
                    type="button"
                    onClick={() => setTravelDate(getColomboDateKey(nowMs))}
                    className="btn-secondary px-4 py-2 text-xs"
                  >
                    Change Travel Date
                  </button>
                </div>
              </div>
            )}

          {/* Bus Cards */}
          {!isLoadingCloud && !hasCloudError && filteredBuses.length > 0 && (
            <div className="space-y-4">
              {filteredBuses.map((bus) => (
                <BookableBusCard key={bus.id} bus={bus} />
              ))}
            </div>
          )}

          <p className="pt-2 text-center text-xs text-[#64748B]">
            Need to check an existing reservation?{' '}
            <Link to="/my-bookings" className="font-bold text-[#059669] hover:underline">
              View My Bookings
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

