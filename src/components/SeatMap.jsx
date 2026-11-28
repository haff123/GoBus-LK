import { Check, Lock } from 'lucide-react';
import {
  MAX_SEATS_PER_BOOKING,
  isSeatAvailableForSegment,
} from '../utils/bookingValidation';

export default function SeatMap({
  seats = [],
  boardingIdx = 0,
  destIdx = 1,
  selectedSeatIds = [],
  onToggleSeat,
  maxSeats = MAX_SEATS_PER_BOOKING,
}) {
  // Group seats by row (4 seats per row: 2 left + aisle + 2 right)
  const rows = [];
  for (let i = 0; i < seats.length; i += 4) {
    rows.push(seats.slice(i, i + 4));
  }

  return (
    <div className="card-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
        <div>
          <h2 className="text-sm font-extrabold text-[#0F172A]">
            Select Seats (Max {maxSeats})
          </h2>
          <p className="text-xs text-[#64748B]">
            Sample {seats.length || 32}-seat layout • Seats are reserved only after confirmation
          </p>
        </div>
        <span className="rounded-lg bg-[#0F172A] px-2.5 py-1 text-[11px] font-bold text-white">
          Front / Driver
        </span>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap gap-4 text-xs font-semibold text-[#0F172A]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded bg-emerald-100 ring-1 ring-[#059669]" />
          Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded bg-[#047857]" />
          Selected
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded bg-slate-200 ring-1 ring-slate-300" />
          Reserved
        </span>
      </div>

      {/* Seat Grid */}
      <div className="mt-5 space-y-2.5">
        {rows.map((rowSeats, rIdx) => (
          <div
            key={rIdx}
            className="grid grid-cols-[1fr_1fr_28px_1fr_1fr] items-center gap-2"
          >
            {rowSeats.map((seat, cIdx) => {
              const isAvailable =
                seat.isReservable !== false &&
                isSeatAvailableForSegment(seat.occupiedSegments, boardingIdx, destIdx);
              const isSelected = selectedSeatIds.includes(seat.id);
              const atLimit = !isSelected && selectedSeatIds.length >= maxSeats;

              const btn = (
                <button
                  key={seat.id}
                  type="button"
                  disabled={!isAvailable || atLimit}
                  aria-pressed={isSelected}
                  aria-label={`Seat ${seat.seatNumber}, ${
                    !isAvailable
                      ? 'Reserved'
                      : isSelected
                      ? 'Selected'
                      : 'Available'
                  }`}
                  onClick={() => onToggleSeat(seat.id)}
                  className={`flex h-11 items-center justify-center gap-1 rounded-xl border text-xs font-extrabold transition-colors ${
                    !isAvailable
                      ? 'cursor-not-allowed border-slate-200 bg-slate-200 text-slate-500'
                      : isSelected
                      ? 'cursor-pointer border-[#047857] bg-[#047857] text-white shadow-sm'
                      : atLimit
                      ? 'cursor-not-allowed border-emerald-200 bg-emerald-50/40 text-slate-400'
                      : 'cursor-pointer border-[#059669]/40 bg-emerald-50 text-[#047857] hover:bg-emerald-100'
                  }`}
                >
                  {!isAvailable ? (
                    <Lock className="h-3 w-3" aria-hidden="true" />
                  ) : isSelected ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : null}
                  <span>{seat.seatNumber}</span>
                </button>
              );

              if (cIdx === 1) {
                return [
                  btn,
                  <div
                    key={`aisle-${rIdx}`}
                    className="text-center text-[10px] font-bold text-[#64748B]"
                    aria-hidden="true"
                  >
                    │
                  </div>,
                ];
              }
              return btn;
            })}
          </div>
        ))}
      </div>

      <div className="mt-4 border-t border-[#E2E8F0] pt-2.5 text-center text-[11px] font-bold text-[#64748B] uppercase">
        Rear of Bus
      </div>
    </div>
  );
}

