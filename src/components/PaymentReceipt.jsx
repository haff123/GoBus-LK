import { Download, Printer } from 'lucide-react';
import { STOP_MAP } from '../data/busData';
import { formatColomboDateTime } from '../utils/bookableBuses';
import PaymentStatus from './PaymentStatus';

export default function PaymentReceipt({ booking, payment }) {
  if (!booking) return null;

  const paymentMethod = payment?.paymentMethod || booking.paymentMethod || 'Pay on Boarding';
  const paymentStatus = payment?.paymentStatus || booking.paymentStatus || 'Unpaid';
  const paymentRef =
    payment?.paymentReference || booking.paymentReference || `RCP-${booking.bookingReference}`;
  const isPayOnBoarding = paymentMethod === 'Pay on Boarding';

  const handleDownloadText = () => {
    const lines = [
      'GoBus LK — Reservation & Payment Receipt',
      isPayOnBoarding
        ? 'STATUS: Payment Due on Boarding'
        : 'NOTICE: DEMONSTRATION RECEIPT – NO REAL PAYMENT PROCESSED',
      '----------------------------------------',
      `Receipt Reference: ${paymentRef}`,
      `Booking Reference: ${booking.bookingReference}`,
      `Passenger: ${booking.passengerDetails?.fullName || 'Passenger'}`,
      `Email: ${booking.passengerDetails?.email || '—'}`,
      `Bus: ${booking.busName} (${booking.registrationNumber})`,
      `Route: ${STOP_MAP[booking.boardingStopId]?.name || booking.boardingStopId} -> ${
        STOP_MAP[booking.destinationStopId]?.name || booking.destinationStopId
      }`,
      `Departure: ${formatColomboDateTime(booking.scheduledStartTime)}`,
      `Seats: ${(booking.seatNumbers || []).join(', ')}`,
      `Total Fare: LKR ${booking.totalFare}`,
      `Payment Method: ${paymentMethod}`,
      `Payment Status: ${paymentStatus}`,
      `Transaction Date: ${formatColomboDateTime(payment?.createdAt || booking.createdAt)}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gobus-receipt-${booking.bookingReference}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <article className="card-surface overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0F172A] px-6 py-4 text-white">
        <div className="flex items-center gap-2.5">
          <img
            src="/images/gobus-logo.svg"
            alt="GoBus LK"
            className="h-8 w-8 rounded-lg"
          />
          <div>
            <p className="text-sm font-extrabold">GoBus LK Official Receipt</p>
            <p className="text-[11px] text-emerald-300">
              {paymentRef} • {booking.bookingReference}
            </p>
          </div>
        </div>
        <PaymentStatus status={paymentStatus} />
      </div>

      <div className="space-y-4 p-6">
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs font-extrabold ${
            isPayOnBoarding
              ? 'border-amber-200 bg-amber-50 text-amber-900'
              : 'border-emerald-200 bg-emerald-50 text-[#047857]'
          }`}
        >
          {isPayOnBoarding
            ? 'Payment Due on Boarding — Please pay cash to the authorized driver or conductor.'
            : 'DEMONSTRATION RECEIPT – NO REAL PAYMENT PROCESSED.'}
        </div>

        <dl className="grid gap-3 text-xs sm:grid-cols-2">
          <div>
            <dt className="text-[#64748B]">Passenger</dt>
            <dd className="font-bold text-[#0F172A]">
              {booking.passengerDetails?.fullName || 'Demo Passenger'}
            </dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Contact Email</dt>
            <dd className="font-bold text-[#0F172A]">
              {booking.passengerDetails?.email || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Bus</dt>
            <dd className="font-bold text-[#0F172A]">
              {booking.busName} ({booking.registrationNumber})
            </dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Route</dt>
            <dd className="font-bold text-[#0F172A]">
              {STOP_MAP[booking.boardingStopId]?.name || booking.boardingStopId} →{' '}
              {STOP_MAP[booking.destinationStopId]?.name || booking.destinationStopId}
            </dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Travel Date &amp; Departure</dt>
            <dd className="font-bold text-[#0F172A]">
              {formatColomboDateTime(booking.scheduledStartTime)}
            </dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Seat Numbers</dt>
            <dd className="font-bold text-[#059669]">
              {(booking.seatNumbers || []).join(', ')}
            </dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Payment Method</dt>
            <dd className="font-bold text-[#0F172A]">{paymentMethod}</dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Transaction Date</dt>
            <dd className="font-bold text-[#0F172A]">
              {formatColomboDateTime(payment?.createdAt || booking.createdAt)}
            </dd>
          </div>
        </dl>

        <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-4">
          <span className="text-sm font-extrabold text-[#0F172A]">Total Fare</span>
          <span className="text-2xl font-extrabold text-[#047857]">
            LKR {booking.totalFare}
          </span>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-primary px-4 py-2 text-xs"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print Receipt
          </button>
          <button
            type="button"
            onClick={handleDownloadText}
            className="btn-secondary px-4 py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download Receipt
          </button>
        </div>
      </div>
    </article>
  );
}

