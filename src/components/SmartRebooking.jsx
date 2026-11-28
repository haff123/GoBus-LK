import { useMemo, useState } from 'react';
import { Repeat, X } from 'lucide-react';
import { useBus } from '../hooks/useBus';
import { useSeatAvailability } from '../hooks/useSeatAvailability';
import { getSupabaseClient } from '../lib/supabase';
import { ROUTE_MAP } from '../data/busData';
import { formatColomboTime } from '../utils/journeyGuardian';
import {
  generateIdempotencyKey,
  isSeatAvailableForSegment,
} from '../utils/bookingValidation';
import {
  findAlternativeReservationTrips,
  rebookBusJourney,
} from '../services/rebookingService';
import SeatMap from './SeatMap';

export default function SmartRebooking({ originalBooking, onClose, onRebooked }) {
  const { buses, isCloudMode } = useBus();
  const [nowMs] = useState(() => Date.now());

  const alternatives = useMemo(
    () => findAlternativeReservationTrips({ originalBooking, buses, nowMs }),
    [originalBooking, buses, nowMs]
  );

  const [selectedTripId, setSelectedTripId] = useState(alternatives[0]?.id || '');
  const selectedTrip =
    alternatives.find((a) => a.id === selectedTripId) || alternatives[0] || null;
  const route = selectedTrip ? ROUTE_MAP[selectedTrip.routeId] : null;
  const boardIdx = route ? route.stopIds.indexOf(originalBooking.boardingStopId) : -1;
  const destIdx = route ? route.stopIds.indexOf(originalBooking.destinationStopId) : -1;

  const { seats } = useSeatAvailability(selectedTrip?.id || '');
  const [selectedSeatIds, setSelectedSeatIds] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleToggleSeat = (seatId) => {
    setError('');
    setSelectedSeatIds((prev) =>
      prev.includes(seatId) ? prev.filter((id) => id !== seatId) : [...prev, seatId]
    );
  };

  const handleConfirmRebook = async () => {
    if (!selectedTrip || submitting) return;
    if (selectedSeatIds.length !== originalBooking.passengerCount) {
      setError(
        `Please select ${originalBooking.passengerCount} replacement ${
          originalBooking.passengerCount === 1 ? 'seat' : 'seats'
        }.`
      );
      return;
    }

    setSubmitting(true);
    const res = await rebookBusJourney({
      isCloudMode,
      supabase: getSupabaseClient(),
      originalBooking,
      newTrip: selectedTrip,
      seatIds: selectedSeatIds,
      idempotencyKey: generateIdempotencyKey(),
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Rebooking failed. Original booking preserved.');
      return;
    }
    onRebooked?.();
  };

  return (
    <section className="card-surface border-2 border-blue-500 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Repeat className="h-5 w-5 text-blue-600" />
          <h2 className="text-base font-extrabold text-[#0F172A]">
            Smart Rebooking — Select Alternative Bus
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close rebooking"
          className="rounded-lg p-1 text-[#64748B] hover:bg-slate-100 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {alternatives.length === 0 ? (
        <p className="mt-4 text-sm text-[#64748B]">
          No reservation-enabled alternative buses are currently available for this
          route. Your original booking remains unchanged.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            {alternatives.map((alt) => (
              <button
                key={alt.id}
                type="button"
                onClick={() => {
                  setSelectedTripId(alt.id);
                  setSelectedSeatIds([]);
                }}
                className={`rounded-xl border px-3.5 py-2 text-left text-xs cursor-pointer ${
                  selectedTrip?.id === alt.id
                    ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600'
                    : 'border-[#E2E8F0] bg-[#F8FAFC]'
                }`}
              >
                <p className="font-extrabold text-[#0F172A]">{alt.name}</p>
                <p className="text-[#64748B]">
                  Board {formatColomboTime(alt.estimatedBoardingMs)} • Arrive{' '}
                  {formatColomboTime(alt.estimatedDestinationArrivalMs)} • LKR{' '}
                  {alt.estimatedFareLKR}
                </p>
              </button>
            ))}
          </div>

          {selectedTrip && boardIdx !== -1 && destIdx !== -1 && (
            <SeatMap
              seats={seats.filter((s) =>
                isSeatAvailableForSegment(s.occupiedSegments, boardIdx, destIdx)
              ).length > 0 ? seats : seats}
              boardingIdx={boardIdx}
              destIdx={destIdx}
              selectedSeatIds={selectedSeatIds}
              onToggleSeat={handleToggleSeat}
              maxSeats={originalBooking.passengerCount}
            />
          )}

          {error && (
            <p role="alert" className="text-xs font-semibold text-[#EF4444]">
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirmRebook}
              className="btn-primary bg-blue-600 hover:bg-blue-700 text-xs"
            >
              {submitting ? 'Rebooking...' : 'Confirm Rebooking'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary text-xs"
            >
              Keep Original Booking
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

