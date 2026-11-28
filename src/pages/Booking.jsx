import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Bus,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import { useBus } from '../hooks/useBus';
import { useAuth } from '../hooks/useAuth';
import { useSeatAvailability } from '../hooks/useSeatAvailability';
import { ROUTE_MAP, STOP_MAP } from '../data/busData';
import { findMatchingBuses } from '../utils/transitEngine';
import { formatColomboTime } from '../utils/journeyGuardian';
import {
  isSeatAvailableForSegment,
  validateBookingRequest,
} from '../utils/bookingValidation';
import SeatMap from '../components/SeatMap';
import ConnectionStatus from '../components/ConnectionStatus';
import BookingProgress from '../components/BookingProgress';
import { validatePassengerDetails } from '../utils/checkoutValidation';

export default function Booking() {
  const { tripId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const {
    buses,
    connectionStatus,
    lastSyncedAt,
    retryCloudSync,
  } = useBus();
  const { user } = useAuth();

  const trip = buses.find((b) => b.id === tripId) || null;
  const route = trip ? ROUTE_MAP[trip.routeId] : null;

  const fromStopId = searchParams.get('from') || route?.startStopId || '';
  const toStopId = searchParams.get('to') || route?.destinationStopId || '';

  const { seats } = useSeatAvailability(
    tripId,
    trip?.seatLayoutId || 'layout-32-standard',
    trip?.seatCapacity
  );
  const [selectedSeatIds, setSelectedSeatIds] = useState([]);
  const [passengerName, setPassengerName] = useState(
    () => user?.user_metadata?.full_name || ''
  );
  const [passengerEmail, setPassengerEmail] = useState(() => user?.email || '');
  const [passengerPhone, setPassengerPhone] = useState('');
  const [seatPassengerNames, setSeatPassengerNames] = useState([]);
  const [error, setError] = useState('');
  const [nowMs] = useState(() => Date.now());

  const journeyMatch = useMemo(() => {
    if (!trip || !fromStopId || !toStopId) return null;
    return findMatchingBuses([trip], fromStopId, toStopId, nowMs)[0] || null;
  }, [trip, fromStopId, toStopId, nowMs]);

  const boardIdx = route ? route.stopIds.indexOf(fromStopId) : -1;
  const destIdx = route ? route.stopIds.indexOf(toStopId) : -1;

  // Automatically filter out any selected seats that became reserved via Realtime
  const validSelectedSeatIds = useMemo(() => {
    if (boardIdx === -1 || destIdx === -1) return [];
    return selectedSeatIds.filter((id) => {
      const seat = seats.find((s) => s.id === id);
      return seat && isSeatAvailableForSegment(seat.occupiedSegments, boardIdx, destIdx);
    });
  }, [selectedSeatIds, seats, boardIdx, destIdx]);

  const handleToggleSeat = (seatId) => {
    setError('');
    setSelectedSeatIds((prev) =>
      prev.includes(seatId) ? prev.filter((id) => id !== seatId) : [...prev, seatId]
    );
  };

  if (!trip || !route || !journeyMatch) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="card-surface p-8">
          <AlertCircle className="mx-auto h-10 w-10 text-[#EF4444]" />
          <h1 className="mt-3 text-2xl font-extrabold text-[#0F172A]">
            Trip Unavailable for Booking
          </h1>
          <p className="mt-2 text-sm text-[#64748B]">
            This bus trip may have departed, been completed/cancelled, or does not
            support reservations.
          </p>
          <Link to="/book-bus" className="btn-primary mt-6">
            <ArrowLeft className="h-4 w-4" />
            Back to Book Bus
          </Link>
        </div>
      </div>
    );
  }

  const seatFare = journeyMatch.estimatedFareLKR;
  const totalFare = seatFare * validSelectedSeatIds.length;
  const selectedNumbers = validSelectedSeatIds.map(
    (id) => seats.find((s) => s.id === id)?.seatNumber || id
  );

  const handleContinueToPayment = () => {
    const validation = validateBookingRequest({
      trip,
      boardingStopId: fromStopId,
      destinationStopId: toStopId,
      seatIds: validSelectedSeatIds,
    });
    if (!validation.ok) {
      setError(validation.error);
      return;
    }

    const passengerCheck = validatePassengerDetails({
      fullName: passengerName,
      email: passengerEmail,
      phone: passengerPhone,
      seatNumbers: selectedNumbers,
      seatPassengerNames,
    });
    if (!passengerCheck.ok) {
      setError(Object.values(passengerCheck.errors)[0]);
      return;
    }

    setError('');
    try {
      globalThis.sessionStorage?.setItem(
        'gobus-lk-checkout-draft-v1',
        JSON.stringify({
          tripId: trip.id,
          passengerDetails: passengerCheck.sanitized,
        })
      );
    } catch {
      // Ignore sessionStorage errors
    }

    const paymentUrl = `/booking/${encodeURIComponent(
      trip.id
    )}/payment?from=${encodeURIComponent(fromStopId)}&to=${encodeURIComponent(
      toStopId
    )}&seats=${encodeURIComponent(validSelectedSeatIds.join(','))}`;

    navigate(paymentUrl, {
      state: { passengerDetails: passengerCheck.sanitized },
    });
  };

  return (
    <div className="animate-fade-in mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <BookingProgress currentStep={validSelectedSeatIds.length > 0 ? 2 : 1} />
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#059669]">
            <Bus className="h-3.5 w-3.5" />
            Smart Bus Booking
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
            {trip.name} ({trip.registrationNumber})
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {STOP_MAP[fromStopId]?.name} → {STOP_MAP[toStopId]?.name} • Board{' '}
            {formatColomboTime(journeyMatch.estimatedBoardingMs)} • Arrive{' '}
            {formatColomboTime(journeyMatch.estimatedDestinationArrivalMs)}
          </p>
        </div>

        <ConnectionStatus
          status={connectionStatus}
          lastSyncedAt={lastSyncedAt}
          onRetry={retryCloudSync}
        />
      </div>

      {!trip.isOperatorApproved && (
        <div className="mb-6 flex items-center gap-2 rounded-2xl border border-[#F59E0B]/40 bg-amber-50 p-3.5 text-xs font-semibold text-amber-950">
          <ShieldAlert className="h-4 w-4 shrink-0 text-[#F59E0B]" />
          <span>
            Demonstration Reservation: This service uses a sample 32-seat layout
            and Pay on Boarding for prototype demonstration.
          </span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <SeatMap
          seats={seats}
          boardingIdx={boardIdx}
          destIdx={destIdx}
          selectedSeatIds={validSelectedSeatIds}
          onToggleSeat={handleToggleSeat}
        />

        <aside className="card-surface h-fit space-y-4 p-5 sm:p-6">
          <h2 className="text-base font-extrabold text-[#0F172A]">
            Booking Summary
          </h2>

          <dl className="space-y-2.5 text-xs sm:text-sm">
            <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
              <dt className="text-[#64748B]">Route</dt>
              <dd className="font-bold text-[#0F172A]">{route.name}</dd>
            </div>
            <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
              <dt className="text-[#64748B]">Selected Seats</dt>
              <dd className="font-bold text-[#059669]">
                {selectedNumbers.length > 0 ? selectedNumbers.join(', ') : 'None'}
              </dd>
            </div>
            <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
              <dt className="text-[#64748B]">Fare per Seat</dt>
              <dd className="font-bold text-[#0F172A]">LKR {seatFare}</dd>
            </div>
            <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
              <dt className="text-[#64748B]">Total Fare</dt>
              <dd className="text-base font-extrabold text-[#047857]">
                LKR {totalFare}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#64748B]">Payment Method</dt>
              <dd className="font-bold text-[#0F172A]">Pay on Boarding</dd>
            </div>
          </dl>

          <p className="rounded-xl bg-[#F8FAFC] p-3 text-xs text-[#64748B] ring-1 ring-[#E2E8F0]">
            Policy: {trip.bookingPolicy || 'Pay on Boarding • Free cancellation before boarding.'}
          </p>

          {/* Passenger Details Form */}
          <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
            <h3 className="text-sm font-extrabold text-[#0F172A]">
              Passenger Details
            </h3>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#475569]">
                Full Name *
              </label>
              <input
                type="text"
                value={passengerName}
                onChange={(e) => setPassengerName(e.target.value)}
                placeholder="e.g. Mohamed Ashraff"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold focus:border-[#059669] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#475569]">
                Email Address *
              </label>
              <input
                type="email"
                value={passengerEmail}
                onChange={(e) => setPassengerEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold focus:border-[#059669] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#475569]">
                Contact Number (Optional)
              </label>
              <input
                type="tel"
                value={passengerPhone}
                onChange={(e) => setPassengerPhone(e.target.value)}
                placeholder="+94 77 123 4567"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold focus:border-[#059669] focus:outline-none"
              />
            </div>

            {selectedNumbers.length > 1 && (
              <div className="space-y-2 rounded-xl bg-[#F8FAFC] p-3 ring-1 ring-[#E2E8F0]">
                <p className="text-[11px] font-bold text-[#475569]">
                  Co-passenger Names (Optional)
                </p>
                {selectedNumbers.map((num, idx) => (
                  <input
                    key={num}
                    type="text"
                    value={seatPassengerNames[idx] || ''}
                    onChange={(e) => {
                      const next = [...seatPassengerNames];
                      next[idx] = e.target.value;
                      setSeatPassengerNames(next);
                    }}
                    placeholder={`Seat ${num} passenger name`}
                    className="w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold focus:border-[#059669] focus:outline-none"
                  />
                ))}
              </div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-[#B91C1C]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-[#EF4444]" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            disabled={validSelectedSeatIds.length === 0}
            onClick={handleContinueToPayment}
            className="btn-primary w-full py-3 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Continue to Payment (LKR {totalFare})</span>
          </button>
        </aside>
      </div>
    </div>
  );
}

