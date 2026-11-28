import { useState } from 'react';
import { SAMPLE_BUS_IMAGES } from '../data/busData';
import { formatColomboDateTime } from '../utils/bookableBuses';
import { formatColomboTime } from '../utils/journeyGuardian';
import { calculateCheckoutTotals } from '../utils/checkoutValidation';

export default function BookingSummary({
  bus,
  seatNumbers = [],
  seatFare = 0,
  bookingFee = 0,
  discount = 0,
  paymentMethod = 'Pay on Boarding',
}) {
  const [imgSrc, setImgSrc] = useState(
    bus?.imageUrl || SAMPLE_BUS_IMAGES[bus?.type] || SAMPLE_BUS_IMAGES.Fallback
  );

  if (!bus) return null;

  const totals = calculateCheckoutTotals({
    seatFare,
    seatCount: seatNumbers.length,
    bookingFee,
    discount,
  });

  return (
    <aside className="card-surface h-fit overflow-hidden">
      <div className="relative h-36 bg-[#0F172A]">
        <img
          src={imgSrc}
          alt={`${bus.name} illustrative preview`}
          onError={() => setImgSrc(SAMPLE_BUS_IMAGES.Fallback)}
          className="h-full w-full object-cover"
        />
        <span className="absolute top-3 left-3 rounded-full bg-[#0F172A]/85 px-2.5 py-0.5 text-[11px] font-bold text-white">
          {bus.type}
        </span>
      </div>

      <div className="space-y-4 p-5">
        <div>
          <h2 className="text-base font-extrabold text-[#0F172A]">
            Booking Summary
          </h2>
          <p className="text-xs font-semibold text-[#64748B]">
            {bus.name} • {bus.registrationNumber}
          </p>
        </div>

        <dl className="space-y-2 text-xs">
          <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
            <dt className="text-[#64748B]">Boarding</dt>
            <dd className="font-bold text-[#0F172A]">{bus.fromStopName}</dd>
          </div>
          <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
            <dt className="text-[#64748B]">Destination</dt>
            <dd className="font-bold text-[#0F172A]">{bus.toStopName}</dd>
          </div>
          <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
            <dt className="text-[#64748B]">Departure</dt>
            <dd className="font-bold text-[#0F172A]">
              {formatColomboDateTime(bus.departureMs)}
            </dd>
          </div>
          <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
            <dt className="text-[#64748B]">Est. Arrival</dt>
            <dd className="font-bold text-[#0F172A]">
              {formatColomboTime(bus.arrivalMs)}
            </dd>
          </div>
          <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
            <dt className="text-[#64748B]">Selected Seats ({totals.seatCount})</dt>
            <dd className="font-bold text-[#059669]">
              {seatNumbers.length > 0 ? seatNumbers.join(', ') : 'None'}
            </dd>
          </div>
          <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
            <dt className="text-[#64748B]">Fare per Passenger</dt>
            <dd className="font-bold text-[#0F172A]">LKR {totals.seatFare}</dd>
          </div>
          <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
            <dt className="text-[#64748B]">Subtotal</dt>
            <dd className="font-bold text-[#0F172A]">LKR {totals.subtotal}</dd>
          </div>
          {totals.bookingFee > 0 && (
            <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
              <dt className="text-[#64748B]">Booking Fee</dt>
              <dd className="font-bold text-[#0F172A]">LKR {totals.bookingFee}</dd>
            </div>
          )}
          {totals.discount > 0 && (
            <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
              <dt className="text-[#64748B]">Discount</dt>
              <dd className="font-bold text-[#059669]">- LKR {totals.discount}</dd>
            </div>
          )}
          <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
            <dt className="text-[#64748B]">Payment Method</dt>
            <dd className="font-bold text-[#0F172A]">{paymentMethod}</dd>
          </div>
          <div className="flex items-center justify-between pt-1">
            <dt className="text-sm font-extrabold text-[#0F172A]">Total Amount</dt>
            <dd className="text-xl font-extrabold text-[#047857]">
              LKR {totals.total}
            </dd>
          </div>
        </dl>
      </div>
    </aside>
  );
}

