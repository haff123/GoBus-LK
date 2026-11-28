import { loadLocalDemoBookings, saveLocalDemoBookings } from './bookingService';

export async function verifyBusTicket({
  isCloudMode,
  supabase,
  ticketToken,
  tripId,
  confirmBoarding = false,
  collectPayment = false,
  storage = globalThis.localStorage,
}) {
  const cleanToken = (ticketToken || '').trim();
  if (!cleanToken) {
    return { ok: false, result: 'Invalid Ticket', error: 'Please enter or scan a ticket credential.' };
  }

  if (isCloudMode) {
    if (!supabase) {
      return { ok: false, result: 'Connection Unavailable', error: 'Cloud connection unavailable.' };
    }
    try {
      const { data, error } = await supabase.rpc('verify_bus_ticket', {
        p_ticket_token: cleanToken,
        p_trip_id: tripId,
        p_confirm_boarding: confirmBoarding,
        p_collect_payment: collectPayment,
      });
      if (error) {
        return { ok: false, result: 'Invalid Ticket', error: error.message };
      }
      return { ok: data?.result === 'Valid Ticket', ...data };
    } catch {
      return { ok: false, result: 'Connection Unavailable', error: 'Network error verifying ticket.' };
    }
  }

  // Local Demo Mode verification
  const bookings = loadLocalDemoBookings(storage);
  let matchedBooking = null;
  let matchedTicket = null;

  for (const b of bookings) {
    const t = (b.tickets || []).find((tk) => tk.qrToken === cleanToken);
    if (t) {
      matchedBooking = b;
      matchedTicket = t;
      break;
    }
  }

  if (!matchedTicket || !matchedBooking) {
    return { ok: false, result: 'Invalid Ticket' };
  }

  if (matchedBooking.tripId !== tripId) {
    return {
      ok: false,
      result: 'Wrong Bus',
      booking_reference: matchedBooking.bookingReference,
    };
  }

  if (matchedTicket.ticketStatus === 'Boarded') {
    return {
      ok: false,
      result: 'Already Boarded',
      ticket_reference: matchedTicket.ticketReference,
      booking_reference: matchedBooking.bookingReference,
      seat_number: matchedTicket.seatNumber,
      boarded_at: matchedTicket.boardedAt,
    };
  }

  if (
    matchedTicket.ticketStatus === 'Cancelled' ||
    matchedTicket.ticketStatus === 'Rebooked' ||
    matchedBooking.bookingStatus === 'Cancelled' ||
    matchedBooking.bookingStatus === 'Rebooked'
  ) {
    return {
      ok: false,
      result: 'Cancelled Ticket',
      booking_reference: matchedBooking.bookingReference,
    };
  }

  if (matchedTicket.validUntil && matchedTicket.validUntil < Date.now()) {
    return {
      ok: false,
      result: 'Expired Ticket',
      booking_reference: matchedBooking.bookingReference,
    };
  }

  let updatedPaymentStatus = matchedBooking.paymentStatus;
  let updatedTicketStatus = matchedTicket.ticketStatus;
  let boardedAt = matchedTicket.boardedAt;

  if (collectPayment || confirmBoarding) {
    const nextBookings = bookings.map((b) => {
      if (b.id !== matchedBooking.id) return b;
      const nextPay =
        collectPayment && b.paymentStatus === 'Unpaid' ? 'Paid' : b.paymentStatus;
      updatedPaymentStatus = nextPay;

      const nextTickets = b.tickets.map((t) => {
        if (t.id !== matchedTicket.id) return t;
        if (confirmBoarding) {
          updatedTicketStatus = 'Boarded';
          boardedAt = Date.now();
          return { ...t, ticketStatus: 'Boarded', boardedAt };
        }
        return t;
      });

      const allBoarded = nextTickets.every((t) => t.ticketStatus === 'Boarded');
      return {
        ...b,
        paymentStatus: nextPay,
        bookingStatus: allBoarded ? 'Boarded' : b.bookingStatus,
        tickets: nextTickets,
      };
    });
    saveLocalDemoBookings(nextBookings, storage);
  }

  return {
    ok: true,
    result: 'Valid Ticket',
    ticket_id: matchedTicket.id,
    ticket_reference: matchedTicket.ticketReference,
    ticket_status: updatedTicketStatus,
    booking_reference: matchedBooking.bookingReference,
    boarding_stop_id: matchedBooking.boardingStopId,
    destination_stop_id: matchedBooking.destinationStopId,
    seat_number: matchedTicket.seatNumber,
    fare_due: matchedBooking.totalFare,
    payment_status: updatedPaymentStatus,
    boarded_at: boardedAt,
  };
}

