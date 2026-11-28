import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Home,
  Navigation,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { STOP_MAP } from '../data/busData';
import { formatColomboDateTime } from '../utils/bookableBuses';
import { loadLocalDemoBookings } from '../services/bookingService';
import { getPaymentByBookingId } from '../services/paymentService';
import BookingProgress from '../components/BookingProgress';
import PaymentStatus from '../components/PaymentStatus';
import PaymentReceipt from '../components/PaymentReceipt';

export default function PaymentSuccess() {
  const { bookingId } = useParams();
  const location = useLocation();
  const [nowMs] = useState(() => Date.now());

  const localBooking = loadLocalDemoBookings().find((b) => b.id === bookingId) || null;
  const localPayment = localBooking ? getPaymentByBookingId(localBooking.id) : null;
  const cloudResult = location.state?.cloudResult || null;
  const routeBus = location.state?.busItem || null;
  const routePassenger = location.state?.passengerDetails || null;

  const booking = localBooking || (cloudResult
    ? {
        id: cloudResult.booking_id,
        bookingReference: cloudResult.booking_reference || cloudResult.booking_id?.slice(0, 8),
        busName: routeBus?.name || 'GoBus Cloud Service',
        registrationNumber: routeBus?.registrationNumber || '',
        boardingStopId: routeBus?.fromStopId || '',
        destinationStopId: routeBus?.toStopId || '',
        scheduledStartTime: routeBus?.departureMs || nowMs,
        seatNumbers: location.state?.seatNumbers || [],
        totalFare: cloudResult.amount ?? cloudResult.total_fare ?? 0,
        bookingStatus: 'Confirmed',
        paymentMethod: cloudResult.payment_method || location.state?.paymentMethod || 'Pay on Boarding',
        paymentStatus: cloudResult.payment_status || 'Unpaid',
        paymentReference: cloudResult.payment_reference,
        passengerDetails: routePassenger,
        tickets: (cloudResult.tickets || []).map((t) => ({ id: t.ticket_id })),
        createdAt: nowMs,
        tripId: routeBus?.id || '',
      }
    : null);

  if (!booking) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="card-surface p-8">
          <h1 className="text-2xl font-extrabold text-[#0F172A]">
            Reservation Not Found
          </h1>
          <p className="mt-2 text-sm text-[#64748B]">
            We could not find this booking confirmation in your current session.
          </p>
          <Link to="/my-bookings" className="btn-primary mt-5">
            Go to My Bookings
          </Link>
        </div>
      </div>
    );
  }

  const firstTicketId = booking.tickets?.[0]?.id;
  const paymentMethod = localPayment?.paymentMethod || booking.paymentMethod;
  const paymentStatus = localPayment?.paymentStatus || booking.paymentStatus;
  const paymentRef = localPayment?.paymentReference || booking.paymentReference;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <BookingProgress currentStep={4} />

      <div className="card-surface p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-[#059669]">
            <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="mt-3 text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
            Booking Successful!
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {paymentMethod === 'Pay on Boarding'
              ? 'Your seats are reserved. Pay on boarding when entering the bus.'
              : 'Demonstration booking and simulated payment confirmed.'}
          </p>
        </div>

        <dl className="mt-6 grid gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs sm:grid-cols-3">
          <div>
            <dt className="text-[#64748B]">Booking Reference</dt>
            <dd className="font-extrabold text-[#0F172A]">{booking.bookingReference}</dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Payment Reference</dt>
            <dd className="font-bold text-[#0F172A]">{paymentRef || '—'}</dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Passenger</dt>
            <dd className="font-bold text-[#0F172A]">
              {booking.passengerDetails?.fullName || 'Passenger'}
            </dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Bus &amp; Route</dt>
            <dd className="font-bold text-[#0F172A]">
              {booking.busName} ({STOP_MAP[booking.boardingStopId]?.name || booking.boardingStopId} →{' '}
              {STOP_MAP[booking.destinationStopId]?.name || booking.destinationStopId})
            </dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Selected Seats</dt>
            <dd className="font-extrabold text-[#059669]">
              {(booking.seatNumbers || []).join(', ')}
            </dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Boarding Time</dt>
            <dd className="font-bold text-[#0F172A]">
              {formatColomboDateTime(booking.scheduledStartTime)}
            </dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Total Amount</dt>
            <dd className="text-base font-extrabold text-[#047857]">
              LKR {booking.totalFare}
            </dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Payment Method</dt>
            <dd className="font-bold text-[#0F172A]">{paymentMethod}</dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Payment / Booking Status</dt>
            <dd className="mt-0.5 flex flex-wrap items-center gap-1.5">
              <PaymentStatus status={paymentStatus} />
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-[#047857]">
                {booking.bookingStatus}
              </span>
            </dd>
          </div>
        </dl>

        {/* Functional Buttons */}
        <div className="mt-6 flex flex-wrap justify-center gap-2.5 print:hidden">
          {firstTicketId && (
            <Link
              to={`/ticket/${encodeURIComponent(firstTicketId)}`}
              className="btn-primary px-5 py-2.5 text-xs"
            >
              <Ticket className="h-4 w-4" aria-hidden="true" />
              View Digital Ticket
            </Link>
          )}
          <Link to="/my-bookings" className="btn-secondary px-4 py-2.5 text-xs">
            My Bookings
          </Link>
          <Link
            to={`/track-bus?bus=${encodeURIComponent(booking.tripId || '')}`}
            className="btn-secondary px-4 py-2.5 text-xs"
          >
            <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
            Track Bus
          </Link>
          <Link
            to={`/journey-guardian?from=${encodeURIComponent(
              booking.boardingStopId || ''
            )}&to=${encodeURIComponent(booking.destinationStopId || '')}`}
            className="btn-secondary px-4 py-2.5 text-xs"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Protect Journey
          </Link>
          <Link to="/" className="btn-secondary px-4 py-2.5 text-xs">
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Home
          </Link>
        </div>
      </div>

      {/* Printable & Downloadable Receipt */}
      <div className="mt-6">
        <PaymentReceipt booking={booking} payment={localPayment} />
      </div>
    </div>
  );
}
