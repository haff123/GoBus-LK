# GoBus LK — Payment & Checkout System Setup

This guide documents **Phase 16.2 (Booking Payment & Checkout System)**, covering the checkout workflow, payment methods, `006_payments_and_checkout.sql` migration, Row Level Security, and future real gateway preparation.

---

## 1. End-to-End Booking & Checkout Workflow

1. Browse/search available buses on `/book-bus`.
2. Inspect bus details on `/bus/:tripId`.
3. Select up to 4 seats and enter primary/co-passenger details on `/booking/:tripId`.
4. Choose a payment method and review the authoritative summary on `/booking/:tripId/payment`.
5. Confirm reservation / simulated payment (`process_demo_checkout` in Cloud Mode or `processBookingPayment` in Local Demo Mode).
6. View confirmation & printable/downloadable receipt on `/booking-success/:bookingId`.
7. View digital QR tickets on `/ticket/:ticketId` and manage bookings/receipts on `/my-bookings`.

---

## 2. Supported Payment Methods (Phase 16.2)

- **Credit or Debit Card (`Demo Card`)**: Fixed sandbox Visa/Mastercard preview — never collects or stores real card numbers or CVVs. Records `Demo Success`.
- **QR Payment (`Demo QR`)**: Demonstration QR preview (`DEMONSTRATION QR – NOT PAYABLE`). Records `Demo Success`.
- **Bank Transfer (`Demo Bank Transfer`)**: Fictional bank details for prototype walkthroughs. Records `Demo Success`.
- **Pay on Boarding (`Pay on Boarding`)**: Reserves seats immediately as `Confirmed` with payment status `Unpaid`. Only authorized assigned drivers/operators can mark cash payment collected (`Paid`) via `/driver/scan-ticket`.

---

## 3. Database Migration (`006_payments_and_checkout.sql`)

Run `supabase/migrations/006_payments_and_checkout.sql` in your Supabase SQL Editor **after** `005_smart_booking.sql`:

- Extends `public.bookings` with `passenger_name`, `passenger_email`, `passenger_phone`, `seat_passenger_names`, and Phase 16.2 `payment_method` / `payment_status` constraints.
- Adds `public.payments` (`amount NUMERIC(10,2)`, `currency = 'LKR'`, `payment_method`, `payment_status`, `payment_reference`, `idempotency_key`, `is_demo`, `completed_at`).
- **Row Level Security:** Passengers can only `SELECT` their own `public.payments` rows (`passenger_id = auth.uid()`). Direct `INSERT`/`UPDATE`/`DELETE` is blocked; all updates run inside `SECURITY DEFINER` RPC `process_demo_checkout(...)`.

---

## 4. Preparing Future Real Payment Gateways (e.g., PayHere)

`src/services/paymentService.js` exports `initiateExternalPaymentGateway()` as a clean extension point. Live gateways are intentionally disabled until merchant credentials, server-side secret storage, signed IPN/webhook verification, and server-controlled seat-hold expiry are configured with developer/operator authorization.

