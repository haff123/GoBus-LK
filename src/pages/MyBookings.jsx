import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bus,
  Radio,
  Receipt,
  RotateCcw,
  ShieldCheck,
  Ticket,
  XCircle,
} from 'lucide-react';
import { useBus } from '../hooks/useBus';
import { STOP_MAP } from '../data/busData';
import { formatColomboTime } from '../utils/journeyGuardian';
import {
  cancelLocalDemoBooking,
  loadLocalDemoBookings,
} from '../services/bookingService';
import SmartRebooking from '../components/SmartRebooking';
import PaymentStatus from '../components/PaymentStatus';

export default function MyBookings() {
  const { buses, isCloudMode } = useBus();
  const [bookings, setBookings] = useState(() => loadLocalDemoBookings());
  const [confirmCancelId, setConfirmCancelId] = useState(null);
  const [rebookTarget, setRebookTarget] = useState(null);
  const [feedback, setFeedback] = useState('');

  const handleCancel = (bookingId) => {
    const res = cancelLocalDemoBooking(bookingId, 'Passenger requested cancellation');
    if (res.ok) {
      setBookings(res.bookings);
      setConfirmCancelId(null);
      setFeedback('Booking cancelled and reserved seats released.');
    }
  };

  return (
    <div className="animate-fade-in mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#059669]">
            <Ticket className="h-3.5 w-3.5" />
            My Bookings
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
            Your Reservations &amp; Digital Tickets
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {isCloudMode
              ? 'Manage your cloud reservations and QR tickets.'
              : 'Local Demo Mode: Showing demonstration bookings saved in this browser.'}
          </p>
        </div>

        <Link to="/book-bus" className="btn-primary text-xs">
          <Bus className="h-3.5 w-3.5" />
          Book Another Bus
        </Link>
      </div>

      {feedback && (
        <div
          role="status"
          className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-[#047857]"
        >
          {feedback}
        </div>
      )}

      {rebookTarget && (
        <div className="mb-6">
          <SmartRebooking
            originalBooking={rebookTarget}
            onClose={() => setRebookTarget(null)}
            onRebooked={() => {
              setBookings(loadLocalDemoBookings());
              setRebookTarget(null);
              setFeedback('Booking replaced! Your original ticket has been invalidated.');
            }}
          />
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="card-surface p-10 text-center">
          <Ticket className="mx-auto h-10 w-10 text-[#64748B]" />
          <h2 className="mt-3 text-lg font-bold text-[#0F172A]">
            No Bookings Yet
          </h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Search for a reservation-enabled bus on Find Bus and select your seats.
          </p>
          <Link to="/find-bus?from=kalmunai&to=oluvil" className="btn-primary mt-5">
            Find a Bus to Book
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((bk) => {
            const liveTrip = buses.find((b) => b.id === bk.tripId);
            const isDisrupted =
              liveTrip &&
              (liveTrip.status === 'Cancelled' || (liveTrip.delayMinutes || 0) >= 15);
            const firstTicketId = bk.tickets?.[0]?.id;
            const canModify =
              bk.bookingStatus === 'Confirmed' ||
              bk.bookingStatus === 'Rebooking Required';

            return (
              <article key={bk.id} className="card-surface p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-[#0F172A] px-2.5 py-0.5 text-xs font-extrabold text-white">
                        {bk.bookingReference}
                      </span>
                      <h2 className="text-base font-extrabold text-[#0F172A]">
                        {bk.busName} ({bk.registrationNumber})
                      </h2>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-[#047857]">
                        {bk.bookingStatus}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-[#64748B]">
                        {bk.paymentMethod}
                      </span>
                      <PaymentStatus status={bk.paymentStatus} />
                    </div>
                    <p className="mt-1.5 text-xs text-[#64748B]">
                      {STOP_MAP[bk.boardingStopId]?.name || bk.boardingStopId} →{' '}
                      {STOP_MAP[bk.destinationStopId]?.name || bk.destinationStopId}{' '}
                      • Seats: <strong>{(bk.seatNumbers || []).join(', ')}</strong> •{' '}
                      <strong>LKR {bk.totalFare}</strong> • Scheduled{' '}
                      {formatColomboTime(bk.scheduledStartTime)}
                    </p>
                  </div>

                  {isDisrupted && canModify && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900 ring-1 ring-amber-200">
                      <AlertTriangle className="h-3.5 w-3.5 text-[#F59E0B]" />
                      {liveTrip.status === 'Cancelled'
                        ? 'Trip Cancelled'
                        : `+${liveTrip.delayMinutes}m Delay`}
                    </span>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {firstTicketId && bk.bookingStatus !== 'Cancelled' && (
                    <Link
                      to={`/ticket/${encodeURIComponent(firstTicketId)}`}
                      className="btn-primary px-3.5 py-1.5 text-xs"
                    >
                      <Ticket className="h-3.5 w-3.5" />
                      View Ticket
                    </Link>
                  )}

                  <Link
                    to={`/booking-success/${encodeURIComponent(bk.id)}`}
                    className="btn-secondary px-3.5 py-1.5 text-xs"
                  >
                    <Receipt className="h-3.5 w-3.5 text-[#059669]" />
                    View Receipt
                  </Link>

                  <Link
                    to={`/track-bus?bus=${encodeURIComponent(bk.tripId)}`}
                    className="btn-secondary px-3.5 py-1.5 text-xs"
                  >
                    <Radio className="h-3.5 w-3.5 text-[#059669]" />
                    Track Bus
                  </Link>

                  <Link
                    to={`/journey-guardian?from=${encodeURIComponent(
                      bk.boardingStopId
                    )}&to=${encodeURIComponent(
                      bk.destinationStopId
                    )}&bus=${encodeURIComponent(bk.tripId)}`}
                    className="btn-secondary px-3.5 py-1.5 text-xs"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" />
                    Protect Journey
                  </Link>

                  {canModify && (
                    <>
                      <button
                        type="button"
                        onClick={() => setRebookTarget(bk)}
                        className="btn-secondary border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs text-blue-900"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Find Alternative / Rebook
                      </button>

                      {confirmCancelId !== bk.id ? (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(bk.id)}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-[#EF4444] cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel Booking
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-1">
                          <span className="text-xs font-bold text-[#B91C1C]">
                            Confirm cancel?
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCancel(bk.id)}
                            className="rounded bg-[#EF4444] px-2 py-0.5 text-xs font-bold text-white cursor-pointer"
                          >
                            Yes
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(null)}
                            className="rounded bg-white px-2 py-0.5 text-xs font-semibold cursor-pointer"
                          >
                            No
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

