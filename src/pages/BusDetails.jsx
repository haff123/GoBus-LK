import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Armchair,
  ArrowLeft,
  Calendar,
  Clock,
  CreditCard,
  MapPin,
  Navigation,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { SAMPLE_BUS_IMAGES } from '../data/busData';
import { useBus } from '../hooks/useBus';
import { useSeatAvailability } from '../hooks/useSeatAvailability';
import { buildBookableBusItem, formatColomboDateTime } from '../utils/bookableBuses';
import { formatColomboTime } from '../utils/journeyGuardian';

export default function BusDetails() {
  const { tripId } = useParams();
  const [searchParams] = useSearchParams();
  const { buses } = useBus();
  const [nowMs] = useState(() => Date.now());

  const rawBus = buses.find((b) => b.id === tripId) || null;
  const { seats } = useSeatAvailability(
    tripId,
    rawBus?.seatLayoutId || 'layout-32-standard',
    rawBus?.seatCapacity
  );

  const bus = useMemo(
    () =>
      buildBookableBusItem(rawBus, {
        fromStopId: searchParams.get('from') || '',
        toStopId: searchParams.get('to') || '',
        seats,
        nowMs,
      }),
    [rawBus, searchParams, seats, nowMs]
  );

  const [imgSrc, setImgSrc] = useState(() =>
    bus?.imageUrl || SAMPLE_BUS_IMAGES.Fallback
  );

  if (!bus) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="card-surface p-8">
          <AlertCircle className="mx-auto h-10 w-10 text-[#EF4444]" />
          <h1 className="mt-3 text-2xl font-extrabold text-[#0F172A]">
            Bus Details Unavailable
          </h1>
          <p className="mt-2 text-sm text-[#64748B]">
            This bus trip could not be found or is not configured for reservations.
          </p>
          <Link to="/book-bus" className="btn-primary mt-6">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Available Buses
          </Link>
        </div>
      </div>
    );
  }

  const bookUrl = `/booking/${bus.id}?from=${encodeURIComponent(
    bus.fromStopId
  )}&to=${encodeURIComponent(bus.toStopId)}`;
  const trackUrl = `/track-bus?bus=${encodeURIComponent(bus.id)}`;
  const guardianUrl = `/journey-guardian?from=${encodeURIComponent(
    bus.fromStopId
  )}&to=${encodeURIComponent(bus.toStopId)}`;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/book-bus"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#059669] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Available Buses
      </Link>

      {/* Top Hero Card */}
      <div className="card-surface mt-4 overflow-hidden">
        <div className="grid lg:grid-cols-[360px_1fr]">
          <div className="relative bg-[#0F172A]">
            <img
              src={imgSrc}
              alt={`${bus.name} illustrative preview`}
              onError={() => setImgSrc(SAMPLE_BUS_IMAGES.Fallback)}
              className="h-60 w-full object-cover lg:h-full"
            />
            <span className="absolute bottom-3 left-3 rounded-md bg-amber-400/95 px-2.5 py-1 text-[11px] font-extrabold text-[#0F172A]">
              Illustrative Demo Bus Image
            </span>
          </div>

          <div className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#047857]">
                  {bus.type}
                </span>
                <h1 className="mt-2 text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
                  {bus.name}
                </h1>
                <p className="mt-1 text-xs font-semibold text-[#64748B]">
                  Reg: {bus.registrationNumber} • {bus.operatorName}
                </p>
              </div>
              <div className="text-right">
                <p className="text-3xl font-extrabold text-[#059669]">
                  LKR {bus.fareLKR}
                </p>
                <p className="text-xs font-semibold text-[#64748B]">
                  {bus.paymentMethod}
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-3">
              <div>
                <p className="text-[11px] font-bold text-[#64748B] uppercase">
                  Departure
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-[#0F172A]">
                  {bus.fromStopName}
                </p>
                <p className="text-xs font-semibold text-[#059669]">
                  {formatColomboDateTime(bus.departureMs)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold text-[#64748B] uppercase">
                  Duration
                </p>
                <p className="mt-0.5 inline-flex items-center gap-1 text-sm font-extrabold text-[#0F172A]">
                  <Clock className="h-4 w-4 text-[#059669]" aria-hidden="true" />
                  {bus.durationMinutes} min
                </p>
                <p className="text-xs text-[#64748B]">{bus.routeName}</p>
              </div>
              <div>
                <p className="text-[11px] font-bold text-[#64748B] uppercase">
                  Est. Arrival
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-[#0F172A]">
                  {bus.toStopName}
                </p>
                <p className="text-xs font-semibold text-[#0F172A]">
                  {formatColomboTime(bus.arrivalMs)}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              {bus.isBookingOpen ? (
                <Link to={bookUrl} className="btn-primary px-6 py-2.5 text-sm">
                  <Ticket className="h-4 w-4" aria-hidden="true" />
                  Book Now
                </Link>
              ) : (
                <button
                  type="button"
                  disabled
                  className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl bg-slate-200 px-6 py-2.5 text-sm font-bold text-slate-500"
                >
                  Booking Unavailable
                </button>
              )}
              <Link to={trackUrl} className="btn-secondary px-4 py-2.5 text-sm">
                <Navigation className="h-4 w-4" aria-hidden="true" />
                Track This Bus
              </Link>
              <Link to={guardianUrl} className="btn-secondary px-4 py-2.5 text-sm">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Protect With Journey Guardian
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Details Grid */}
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {/* Journey Timeline */}
        <div className="card-surface p-6">
          <h2 className="text-base font-extrabold text-[#0F172A]">
            Route & Intermediate Stops
          </h2>
          <ol className="mt-4 space-y-3">
            {bus.intermediateStops.map((stopName, idx) => (
              <li key={`${stopName}-${idx}`} className="flex items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-extrabold text-[#059669]">
                  {idx + 1}
                </span>
                <span className="flex items-center gap-1.5 text-sm font-semibold text-[#0F172A]">
                  <MapPin className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                  {stopName}
                </span>
              </li>
            ))}
          </ol>
        </div>

        {/* Policies, Availability & Amenities */}
        <div className="card-surface space-y-4 p-6">
          <h2 className="text-base font-extrabold text-[#0F172A]">
            Seat Availability & Booking Conditions
          </h2>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
              <p className="font-bold text-[#64748B]">Seats Available</p>
              <p className="mt-1 flex items-center gap-1.5 text-base font-extrabold text-[#059669]">
                <Armchair className="h-4 w-4" aria-hidden="true" />
                {bus.availableSeats} / {bus.totalSeats}
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
              <p className="font-bold text-[#64748B]">Tracking Status</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-extrabold text-[#0F172A]">
                <Calendar className="h-4 w-4 text-[#059669]" aria-hidden="true" />
                {bus.locationSource === 'gps' ? 'Live GPS' : 'Schedule / Demo'}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs">
            <p className="flex items-center gap-1.5 font-extrabold text-[#0F172A]">
              <CreditCard className="h-4 w-4 text-[#059669]" aria-hidden="true" />
              Payment & Cancellation Policy
            </p>
            <p className="mt-1 text-[#64748B]">
              Payment: <strong className="text-[#0F172A]">{bus.paymentMethod}</strong>.{' '}
              {bus.cancellationPolicy}
            </p>
            <p className="mt-1 text-[#64748B]">
              Max 4 seats per reservation. Double-booking is prevented per journey segment.
            </p>
          </div>

          {bus.amenities.length > 0 && (
            <div>
              <p className="text-xs font-bold text-[#64748B] uppercase">
                Configured Amenities
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {bus.amenities.map((a) => (
                  <span
                    key={a}
                    className="rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-semibold text-[#0F172A]"
                  >
                    {a}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

