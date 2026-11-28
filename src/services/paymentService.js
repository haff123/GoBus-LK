import { PAYMENT_METHODS } from '../utils/checkoutValidation';
import {
  createLocalDemoBooking,
  loadLocalDemoBookings,
  saveLocalDemoBookings,
} from './bookingService';

export const DEMO_PAYMENTS_KEY = 'gobus-lk-demo-payments-v1';

export function loadLocalDemoPayments(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(DEMO_PAYMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalDemoPayments(payments, storage = globalThis.localStorage) {
  try {
    storage?.setItem(DEMO_PAYMENTS_KEY, JSON.stringify(payments));
    return true;
  } catch {
    return false;
  }
}

export function getPaymentByBookingId(bookingId, storage = globalThis.localStorage) {
  return loadLocalDemoPayments(storage).find((p) => p.bookingId === bookingId) || null;
}

/**
 * Processes checkout in either Cloud Mode (atomic RPC `process_demo_checkout`)
 * or Local Demo Mode (explicitly separated; never silently falls back on cloud failure).
 */
export async function processBookingPayment({
  isCloudMode,
  supabase,
  trip,
  boardingStopId,
  destinationStopId,
  seatIds,
  idempotencyKey,
  paymentMethod = 'Pay on Boarding',
  passengerDetails = {},
  simulateFailure = false,
  storage = globalThis.localStorage,
}) {
  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    return { ok: false, error: 'Unsupported payment method selected.' };
  }

  if (simulateFailure) {
    return {
      ok: false,
      paymentFailed: true,
      error:
        'Simulated payment failed. Your seats were not reserved and no charge was made.',
    };
  }

  if (isCloudMode) {
    if (!supabase) {
      return { ok: false, error: 'Cloud service unavailable.' };
    }
    try {
      const { data, error } = await supabase.rpc('process_demo_checkout', {
        p_trip_id: trip.id,
        p_boarding_stop_id: boardingStopId,
        p_destination_stop_id: destinationStopId,
        p_seat_ids: seatIds,
        p_idempotency_key: idempotencyKey,
        p_payment_method: paymentMethod,
        p_passenger_name: passengerDetails.fullName || '',
        p_passenger_email: passengerDetails.email || '',
        p_passenger_phone: passengerDetails.phone || '',
        p_seat_passenger_names: passengerDetails.seatPassengerNames || [],
        p_simulate_failure: Boolean(simulateFailure),
      });

      if (error) {
        const msg = error.message || 'Unable to complete checkout.';
        return {
          ok: false,
          conflict: msg.includes('SEAT_CONFLICT'),
          error: msg.includes('SEAT_CONFLICT')
            ? 'One or more selected seats were just reserved. Please select another seat.'
            : msg,
        };
      }

      return { ok: true, data };
    } catch {
      return { ok: false, error: 'Network error during checkout.' };
    }
  }

  // Local Demo Mode — check idempotent payment first
  const existingPayments = loadLocalDemoPayments(storage);
  const dupPayment = existingPayments.find((p) => p.idempotencyKey === idempotencyKey);
  if (dupPayment) {
    const existingBooking = loadLocalDemoBookings(storage).find(
      (b) => b.id === dupPayment.bookingId
    );
    return {
      ok: true,
      idempotent: true,
      booking: existingBooking,
      payment: dupPayment,
    };
  }

  // Reserve seats atomically in local demo store first
  const bookingRes = createLocalDemoBooking({
    trip,
    boardingStopId,
    destinationStopId,
    seatIds,
    idempotencyKey,
    storage,
  });

  if (!bookingRes.ok) {
    return bookingRes;
  }

  const paymentStatus =
    paymentMethod === 'Pay on Boarding' ? 'Unpaid' : 'Demo Success';
  const now = Date.now();
  const paymentRef = `PAY-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;

  const updatedBookings = loadLocalDemoBookings(storage).map((b) =>
    b.id === bookingRes.booking.id
      ? {
          ...b,
          paymentMethod,
          paymentStatus,
          paymentReference: paymentRef,
          passengerDetails: {
            fullName: passengerDetails.fullName || '',
            email: passengerDetails.email || '',
            phone: passengerDetails.phone || '',
            seatPassengerNames: passengerDetails.seatPassengerNames || [],
          },
        }
      : b
  );
  saveLocalDemoBookings(updatedBookings, storage);

  const enrichedBooking = updatedBookings.find((b) => b.id === bookingRes.booking.id);

  const paymentRecord = {
    id: `demo-pay-${now}`,
    bookingId: enrichedBooking.id,
    bookingReference: enrichedBooking.bookingReference,
    amount: enrichedBooking.totalFare,
    currency: 'LKR',
    paymentMethod,
    paymentStatus,
    paymentReference: paymentRef,
    idempotencyKey,
    isDemo: true,
    createdAt: now,
    updatedAt: now,
    completedAt: paymentStatus === 'Demo Success' ? now : null,
  };

  saveLocalDemoPayments([paymentRecord, ...existingPayments], storage);

  return {
    ok: true,
    booking: enrichedBooking,
    payment: paymentRecord,
  };
}

/**
 * Future real gateway adapter interface (e.g., PayHere Sri Lanka).
 * Intentionally blocked in Phase 16.2 until merchant credentials & server webhook verification exist.
 */
export async function initiateExternalPaymentGateway() {
  return {
    ok: false,
    error:
      'Live payment gateways (such as PayHere) are not enabled in this demonstration build. Please use a Demo payment method or Pay on Boarding.',
  };
}

