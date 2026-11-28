import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { ArrowLeft, Copy, Download, Printer, ShieldAlert } from 'lucide-react';
import { STOP_MAP } from '../data/busData';
import { formatColomboDateTime } from '../utils/journeyGuardian';
import {
  getSessionTicketToken,
  loadLocalDemoBookings,
} from '../services/bookingService';
import PaymentStatus from '../components/PaymentStatus';

export default function DigitalTicket() {
  const { ticketId } = useParams();
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedToken, setCopiedToken] = useState(false);

  const bookings = loadLocalDemoBookings();
  let foundBooking = null;
  let foundTicket = null;
  for (const b of bookings) {
    const t = (b.tickets || []).find((tk) => tk.id === ticketId);
    if (t) {
      foundBooking = b;
      foundTicket = t;
      break;
    }
  }

  const qrToken = foundTicket?.qrToken || getSessionTicketToken(ticketId) || '';

  useEffect(() => {
    if (!qrToken) return;
    let active = true;
    QRCode.toDataURL(qrToken, {
      width: 240,
      margin: 2,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [qrToken]);

  if (!foundBooking || !foundTicket) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="card-surface p-8">
          <h1 className="text-xl font-extrabold text-[#0F172A]">
            Ticket Not Found
          </h1>
          <p className="mt-2 text-sm text-[#64748B]">
            This digital ticket could not be located in your current session.
          </p>
          <Link to="/my-bookings" className="btn-primary mt-5">
            <ArrowLeft className="h-4 w-4" />
            Back to My Bookings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link to="/my-bookings" className="btn-secondary text-xs">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Bookings
        </Link>

        <div className="flex flex-wrap gap-2">
          {qrDataUrl && (
            <a
              href={qrDataUrl}
              download={`gobus-ticket-${foundTicket.ticketReference}.png`}
              className="btn-secondary text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              Download QR
            </a>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-primary text-xs"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Ticket
          </button>
        </div>
      </div>

      {/* Digital Ticket Card */}
      <article className="card-surface overflow-hidden">
        <div className="bg-[#0F172A] px-6 py-4 text-white">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <img
                src="/images/gobus-logo.svg"
                alt="GoBus LK"
                className="h-8 w-8 rounded-lg"
              />
              <div>
                <p className="text-sm font-extrabold">GoBus LK Digital Ticket</p>
                <p className="text-[11px] text-emerald-300">
                  {foundTicket.ticketReference} • {foundBooking.bookingReference}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-[#059669] px-3 py-1 text-xs font-bold">
              {foundTicket.ticketStatus}
            </span>
          </div>
        </div>

        <div className="border-b border-amber-200 bg-amber-50 px-6 py-2.5 text-center text-xs font-extrabold tracking-wide text-amber-950">
          <ShieldAlert className="mr-1.5 inline h-4 w-4 text-[#F59E0B]" />
          DEMO TICKET – NOT VALID FOR ACTUAL TRANSPORTATION
        </div>

        <div className="grid gap-6 p-6 sm:grid-cols-[1fr_200px]">
          <dl className="space-y-2.5 text-xs sm:text-sm">
            <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
              <dt className="text-[#64748B]">Bus</dt>
              <dd className="font-bold text-[#0F172A]">
                {foundBooking.busName} ({foundBooking.registrationNumber})
              </dd>
            </div>
            <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
              <dt className="text-[#64748B]">From → To</dt>
              <dd className="font-bold text-[#0F172A]">
                {STOP_MAP[foundBooking.boardingStopId]?.name} →{' '}
                {STOP_MAP[foundBooking.destinationStopId]?.name}
              </dd>
            </div>
            <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
              <dt className="text-[#64748B]">Seat Number</dt>
              <dd className="text-base font-extrabold text-[#059669]">
                Seat {foundTicket.seatNumber}
              </dd>
            </div>
            <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
              <dt className="text-[#64748B]">Scheduled</dt>
              <dd className="font-bold text-[#0F172A]">
                {formatColomboDateTime(foundBooking.scheduledStartTime)}
              </dd>
            </div>
            {foundBooking.passengerDetails?.fullName && (
              <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
                <dt className="text-[#64748B]">Passenger</dt>
                <dd className="font-bold text-[#0F172A]">
                  {foundBooking.passengerDetails.fullName}
                </dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-[#64748B]">Fare / Payment</dt>
              <dd className="flex flex-wrap items-center justify-end gap-2 font-bold text-[#0F172A]">
                <span>
                  LKR {foundBooking.seatFare} •{' '}
                  {foundBooking.paymentMethod === 'Pay on Boarding'
                    ? 'Pay on Boarding'
                    : `${foundBooking.paymentMethod} (Demonstration Payment)`}
                </span>
                <PaymentStatus status={foundBooking.paymentStatus} />
              </dd>
            </div>
          </dl>

          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="Ticket verification QR code"
                className="h-40 w-40 rounded-lg bg-white p-1"
              />
            ) : (
              <div className="flex h-40 w-40 items-center justify-center text-xs text-[#64748B]">
                QR Unavailable
              </div>
            )}
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard?.writeText(qrToken);
                setCopiedToken(true);
                setTimeout(() => setCopiedToken(false), 2000);
              }}
              className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#059669] print:hidden cursor-pointer"
            >
              <Copy className="h-3 w-3" />
              {copiedToken ? 'Copied Token!' : 'Copy Demo Token'}
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}

