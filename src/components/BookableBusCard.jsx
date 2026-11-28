import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Armchair,
  ArrowRight,
  Clock,
  CreditCard,
  Eye,
  Navigation,
  Sparkles,
  Ticket,
  Wifi,
  Wind,
  Zap,
  Briefcase,
} from 'lucide-react';
import { SAMPLE_BUS_IMAGES } from '../data/busData';
import { formatColomboTime } from '../utils/journeyGuardian';
import { formatColomboDateTime } from '../utils/bookableBuses';

const AMENITY_ICONS = {
  'Air Conditioning': Wind,
  'Comfortable Seating': Armchair,
  'Luggage Space': Briefcase,
  'USB Charging': Zap,
  'Wi-Fi': Wifi,
};

export default function BookableBusCard({ bus }) {
  const [imgSrc, setImgSrc] = useState(bus.imageUrl || SAMPLE_BUS_IMAGES.Fallback);

  const bookUrl = `/booking/${bus.id}?from=${encodeURIComponent(
    bus.fromStopId
  )}&to=${encodeURIComponent(bus.toStopId)}`;
  const detailsUrl = `/bus/${bus.id}?from=${encodeURIComponent(
    bus.fromStopId
  )}&to=${encodeURIComponent(bus.toStopId)}`;
  const trackUrl = `/track-bus?bus=${encodeURIComponent(bus.id)}`;

  const disabledReason =
    bus.availableSeats <= 0
      ? 'Sold Out'
      : bus.isWindowClosed
        ? 'Booking Closed'
        : '';

  return (
    <article className="card-surface overflow-hidden transition-shadow hover:shadow-md">
      <div className="grid gap-0 lg:grid-cols-[240px_1fr]">
        {/* Illustrative Bus Image */}
        <div className="relative bg-[#0F172A]">
          <img
            src={imgSrc}
            alt={`${bus.name} (${bus.type}) illustrative preview`}
            onError={() => setImgSrc(SAMPLE_BUS_IMAGES.Fallback)}
            className="h-48 w-full object-cover lg:h-full"
          />
          <span className="absolute top-3 left-3 rounded-full bg-[#0F172A]/85 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
            {bus.type}
          </span>
          {bus.isDemo && (
            <span className="absolute bottom-2.5 left-3 rounded-md bg-amber-400/90 px-2 py-0.5 text-[10px] font-extrabold text-[#0F172A]">
              Demo Service • Illustrative Image
            </span>
          )}
        </div>

        {/* Main Card Content */}
        <div className="flex flex-col justify-between p-5">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-extrabold text-[#0F172A]">{bus.name}</h3>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-[#0F172A]">
                    {bus.registrationNumber}
                  </span>
                  {bus.delayMinutes > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                      +{bus.delayMinutes} min delay
                    </span>
                  ) : (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-[#047857]">
                      On Schedule
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs font-medium text-[#64748B]">
                  Operated by {bus.operatorName}
                </p>
              </div>

              <div className="text-right">
                <p className="text-2xl font-extrabold text-[#059669]">
                  LKR {bus.fareLKR}
                </p>
                <p className="text-[11px] font-semibold text-[#64748B]">
                  per passenger
                </p>
              </div>
            </div>

            {/* Route & Timing */}
            <div className="mt-4 grid gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 sm:grid-cols-3">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
                  Departure
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-[#0F172A]">
                  {bus.fromStopName}
                </p>
                <p className="text-xs font-semibold text-[#059669]">
                  {formatColomboDateTime(bus.departureMs)}
                </p>
              </div>

              <div className="flex flex-col items-start justify-center sm:items-center">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#64748B]">
                  <Clock className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                  {bus.durationMinutes} min
                </span>
                <div className="my-1 flex items-center gap-1 text-slate-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
                  <span className="h-0.5 w-12 bg-slate-300" />
                  <ArrowRight className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                </div>
                <span className="text-[11px] font-medium text-[#64748B]">
                  {bus.intermediateStops.length} stops
                </span>
              </div>

              <div className="sm:text-right">
                <p className="text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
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

            {/* Seats, Amenities & Payment */}
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${
                    bus.availableSeats > 0
                      ? 'bg-emerald-50 text-[#047857]'
                      : 'bg-red-50 text-red-700'
                  }`}
                >
                  <Armchair className="h-3.5 w-3.5" aria-hidden="true" />
                  {bus.availableSeats} / {bus.totalSeats} seats available
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-[#0F172A]">
                  <CreditCard className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                  {bus.paymentMethod}
                </span>
              </div>

              {bus.amenities.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {bus.amenities.map((amenity) => {
                    const Icon = AMENITY_ICONS[amenity] || Sparkles;
                    return (
                      <span
                        key={amenity}
                        className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#475569]"
                      >
                        <Icon className="h-3 w-3 text-[#059669]" aria-hidden="true" />
                        {amenity}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 3 Functional Action Buttons */}
          <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5 border-t border-[#E2E8F0] pt-4">
            <Link to={detailsUrl} className="btn-secondary px-4 py-2 text-xs">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              View Details
            </Link>
            <Link to={trackUrl} className="btn-secondary px-4 py-2 text-xs">
              <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
              Track Bus
            </Link>
            {bus.isBookingOpen ? (
              <Link to={bookUrl} className="btn-primary px-5 py-2 text-xs">
                <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                Book Now
              </Link>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl bg-slate-200 px-5 py-2 text-xs font-bold text-slate-500"
              >
                <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                {disabledReason || 'Unavailable'}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

