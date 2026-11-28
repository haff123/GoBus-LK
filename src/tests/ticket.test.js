import { describe, it, expect, vi } from 'vitest';
import { createLocalDemoBooking, cancelLocalDemoBooking } from '../services/bookingService';
import { verifyBusTicket } from '../services/ticketService';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

const sampleTrip = {
  id: 'bus-ticket-test',
  name: 'Kalmunai Express',
  registrationNumber: 'EP-NB-1122',
  routeId: 'route-akka-batti',
  status: 'Scheduled',
  currentStopIndex: 0,
  scheduledStartTime: Date.now() + 30 * 60 * 1000,
  fareMultiplier: 1,
  bookingEnabled: true,
  seatLayoutId: 'layout-32-standard',
};

describe('Digital Ticket & Driver QR Verification', () => {
  it('separates ticket inspection from Pay on Boarding collection and boarding confirmation', async () => {
    const storage = createMemoryStorage();
    const created = createLocalDemoBooking({
      trip: sampleTrip,
      boardingStopId: 'akkaraipattu',
      destinationStopId: 'oluvil',
      seatIds: ['layout-32-standard-s4'],
      idempotencyKey: 'idem-tkt-1',
      storage,
    });
    expect(created.ok).toBe(true);
    const token = created.booking.tickets[0].qrToken;

    // 1. Inspect only -> Valid Ticket, still Unpaid and Valid
    const inspectRes = await verifyBusTicket({
      isCloudMode: false,
      ticketToken: token,
      tripId: sampleTrip.id,
      confirmBoarding: false,
      collectPayment: false,
      storage,
    });
    expect(inspectRes.ok).toBe(true);
    expect(inspectRes.result).toBe('Valid Ticket');
    expect(inspectRes.payment_status).toBe('Unpaid');
    expect(inspectRes.ticket_status).toBe('Valid');

    // 2. Wrong Bus
    const wrongBusRes = await verifyBusTicket({
      isCloudMode: false,
      ticketToken: token,
      tripId: 'other-bus-id',
      storage,
    });
    expect(wrongBusRes.ok).toBe(false);
    expect(wrongBusRes.result).toBe('Wrong Bus');

    // 3. Collect Pay on Boarding without boarding yet
    const payRes = await verifyBusTicket({
      isCloudMode: false,
      ticketToken: token,
      tripId: sampleTrip.id,
      collectPayment: true,
      confirmBoarding: false,
      storage,
    });
    expect(payRes.ok).toBe(true);
    expect(payRes.payment_status).toBe('Paid');
    expect(payRes.ticket_status).toBe('Valid');

    // 4. Confirm Boarding -> transitions to Boarded
    const boardRes = await verifyBusTicket({
      isCloudMode: false,
      ticketToken: token,
      tripId: sampleTrip.id,
      confirmBoarding: true,
      storage,
    });
    expect(boardRes.ok).toBe(true);
    expect(boardRes.ticket_status).toBe('Boarded');

    // 5. Re-scan -> Already Boarded
    const rescanRes = await verifyBusTicket({
      isCloudMode: false,
      ticketToken: token,
      tripId: sampleTrip.id,
      storage,
    });
    expect(rescanRes.ok).toBe(false);
    expect(rescanRes.result).toBe('Already Boarded');
  });

  it('rejects cancelled tickets and unknown tokens', async () => {
    const storage = createMemoryStorage();
    const created = createLocalDemoBooking({
      trip: sampleTrip,
      boardingStopId: 'akkaraipattu',
      destinationStopId: 'oluvil',
      seatIds: ['layout-32-standard-s7'],
      idempotencyKey: 'idem-tkt-2',
      storage,
    });
    const token = created.booking.tickets[0].qrToken;
    cancelLocalDemoBooking(created.booking.id, 'Cancelled by test', storage);

    const cancelledRes = await verifyBusTicket({
      isCloudMode: false,
      ticketToken: token,
      tripId: sampleTrip.id,
      storage,
    });
    expect(cancelledRes.ok).toBe(false);
    expect(cancelledRes.result).toBe('Cancelled Ticket');

    const invalidRes = await verifyBusTicket({
      isCloudMode: false,
      ticketToken: 'non-existent-token',
      tripId: sampleTrip.id,
      storage,
    });
    expect(invalidRes.ok).toBe(false);
    expect(invalidRes.result).toBe('Invalid Ticket');
  });

  it('delegates cloud verification to verify_bus_ticket RPC', async () => {
    const supabase = {
      rpc: vi.fn().mockResolvedValue({
        data: { result: 'Valid Ticket', ticket_reference: 'TKT-999' },
        error: null,
      }),
    };

    const res = await verifyBusTicket({
      isCloudMode: true,
      supabase,
      ticketToken: 'raw-cloud-token',
      tripId: 'bus-1',
      confirmBoarding: true,
      collectPayment: true,
    });

    expect(res.ok).toBe(true);
    expect(supabase.rpc).toHaveBeenCalledWith('verify_bus_ticket', {
      p_ticket_token: 'raw-cloud-token',
      p_trip_id: 'bus-1',
      p_confirm_boarding: true,
      p_collect_payment: true,
    });
  });
});
