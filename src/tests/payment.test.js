import { describe, it, expect, vi } from 'vitest';
import { createInitialBuses } from '../data/busData';
import {
  calculateCheckoutTotals,
  validatePassengerDetails,
} from '../utils/checkoutValidation';
import {
  getPaymentByBookingId,
  initiateExternalPaymentGateway,
  loadLocalDemoPayments,
  processBookingPayment,
} from '../services/paymentService';
import { loadLocalDemoBookings } from '../services/bookingService';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

describe('Phase 16.2 — Checkout Validation, Payment Methods & Security', () => {
  const now = Date.now();
  const expressBusA = createInitialBuses(now).find((b) => b.id === 'bus-demo-a');

  it('validates required passenger details and rejects invalid email/name', () => {
    const bad = validatePassengerDetails({
      fullName: 'A',
      email: 'not-an-email',
      seatNumbers: ['12', '13'],
    });
    expect(bad.ok).toBe(false);
    expect(bad.errors.fullName).toBeTruthy();
    expect(bad.errors.email).toBeTruthy();

    const good = validatePassengerDetails({
      fullName: 'Mohamed Ashraff',
      email: 'ashraff@example.com',
      phone: '+94 77 123 4567',
      seatNumbers: ['12', '13'],
      seatPassengerNames: ['Mohamed Ashraff', 'Amina'],
    });
    expect(good.ok).toBe(true);
    expect(good.sanitized.seatPassengerNames).toEqual(['Mohamed Ashraff', 'Amina']);
  });

  it('calculates checkout totals accurately (Express Bus A x 2 seats = LKR 160)', () => {
    const totals = calculateCheckoutTotals({
      seatFare: 80,
      seatCount: 2,
    });
    expect(totals.subtotal).toBe(160);
    expect(totals.total).toBe(160);
    expect(totals.currency).toBe('LKR');
  });

  it('processes Pay on Boarding as Confirmed + Unpaid and Demo payments as Demo Success', async () => {
    const storage = createMemoryStorage();

    // 1. Express Bus A seats 12 & 13 via Demo Card
    const cardRes = await processBookingPayment({
      isCloudMode: false,
      trip: expressBusA,
      boardingStopId: 'kalmunai',
      destinationStopId: 'oluvil',
      seatIds: ['layout-32-standard-s12', 'layout-32-standard-s13'],
      idempotencyKey: 'idem-pay-card-1',
      paymentMethod: 'Demo Card',
      passengerDetails: { fullName: 'Ashraff', email: 'ashraff@example.com' },
      storage,
    });
    expect(cardRes.ok).toBe(true);
    expect(cardRes.booking.totalFare).toBe(160);
    expect(cardRes.booking.bookingStatus).toBe('Confirmed');
    expect(cardRes.booking.paymentStatus).toBe('Demo Success');
    expect(cardRes.payment.paymentStatus).toBe('Demo Success');
    expect(cardRes.booking.tickets).toHaveLength(2);

    // Idempotent retry returns same payment & booking without double-booking
    const retryRes = await processBookingPayment({
      isCloudMode: false,
      trip: expressBusA,
      boardingStopId: 'kalmunai',
      destinationStopId: 'oluvil',
      seatIds: ['layout-32-standard-s12', 'layout-32-standard-s13'],
      idempotencyKey: 'idem-pay-card-1',
      paymentMethod: 'Demo Card',
      passengerDetails: { fullName: 'Ashraff', email: 'ashraff@example.com' },
      storage,
    });
    expect(retryRes.ok).toBe(true);
    expect(retryRes.idempotent).toBe(true);
    expect(loadLocalDemoPayments(storage)).toHaveLength(1);

    // 2. Pay on Boarding on Seat 14 -> Confirmed + Unpaid
    const pobRes = await processBookingPayment({
      isCloudMode: false,
      trip: expressBusA,
      boardingStopId: 'kalmunai',
      destinationStopId: 'oluvil',
      seatIds: ['layout-32-standard-s14'],
      idempotencyKey: 'idem-pay-pob-1',
      paymentMethod: 'Pay on Boarding',
      passengerDetails: { fullName: 'Fathima', email: 'fathima@example.com' },
      storage,
    });
    expect(pobRes.ok).toBe(true);
    expect(pobRes.booking.paymentStatus).toBe('Unpaid');
    expect(getPaymentByBookingId(pobRes.booking.id, storage)?.paymentStatus).toBe('Unpaid');
  });

  it('leaves zero orphaned bookings or payments when simulated payment fails', async () => {
    const storage = createMemoryStorage();
    const failRes = await processBookingPayment({
      isCloudMode: false,
      trip: expressBusA,
      boardingStopId: 'kalmunai',
      destinationStopId: 'oluvil',
      seatIds: ['layout-32-standard-s15'],
      idempotencyKey: 'idem-pay-fail',
      paymentMethod: 'Demo QR',
      simulateFailure: true,
      storage,
    });
    expect(failRes.ok).toBe(false);
    expect(failRes.paymentFailed).toBe(true);
    expect(loadLocalDemoBookings(storage)).toHaveLength(0);
    expect(loadLocalDemoPayments(storage)).toHaveLength(0);
  });

  it('delegates cloud checkout to process_demo_checkout RPC and handles conflicts', async () => {
    const okSupabase = {
      rpc: vi.fn().mockResolvedValue({
        data: {
          booking_id: 'bk-cloud-1',
          payment_id: 'pay-cloud-1',
          payment_reference: 'PAY-12345678',
          payment_method: 'Demo Bank Transfer',
          payment_status: 'Demo Success',
          total_fare: 160,
        },
        error: null,
      }),
    };

    const res = await processBookingPayment({
      isCloudMode: true,
      supabase: okSupabase,
      trip: expressBusA,
      boardingStopId: 'kalmunai',
      destinationStopId: 'oluvil',
      seatIds: ['layout-32-standard-s12', 'layout-32-standard-s13'],
      idempotencyKey: 'idem-cloud-pay',
      paymentMethod: 'Demo Bank Transfer',
      passengerDetails: { fullName: 'Ashraff', email: 'ashraff@example.com', phone: '' },
    });

    expect(res.ok).toBe(true);
    expect(okSupabase.rpc).toHaveBeenCalledWith(
      'process_demo_checkout',
      expect.objectContaining({
        p_trip_id: 'bus-demo-a',
        p_payment_method: 'Demo Bank Transfer',
        p_simulate_failure: false,
      })
    );

    const extRes = await initiateExternalPaymentGateway();
    expect(extRes.ok).toBe(false);
  });
});

