import { useMemo, useState } from 'react';
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Edit3,
  Loader2,
  QrCode,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useBus } from '../hooks/useBus';
import { useAuth } from '../hooks/useAuth';
import { useSeatAvailability } from '../hooks/useSeatAvailability';
import { getSupabaseClient } from '../lib/supabase';
import { ROUTE_MAP } from '../data/busData';
import { buildBookableBusItem } from '../utils/bookableBuses';
import {
  generateIdempotencyKey,
  isSeatAvailableForSegment,
  validateBookingRequest,
} from '../utils/bookingValidation';
import { validatePassengerDetails } from '../utils/checkoutValidation';
import { processBookingPayment } from '../services/paymentService';
import BookingProgress from '../components/BookingProgress';
import BookingSummary from '../components/BookingSummary';
import PaymentMethodSelector from '../components/PaymentMethodSelector';
import DemoCardPayment from '../components/DemoCardPayment';

const CHECKOUT_DRAFT_KEY = 'gobus-lk-checkout-draft-v1';

export default function PaymentPage() {
  const { tripId } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const { buses, isCloudMode, isOfflineReadOnly } = useBus();
  const { user } = useAuth();

  const rawTrip = buses.find((b) => b.id === tripId) || null;
  const route = rawTrip ? ROUTE_MAP[rawTrip.routeId] : null;
  const fromStopId = searchParams.get('from') || route?.startStopId || '';
  const toStopId = searchParams.get('to') || route?.destinationStopId || '';
  const seatIds = useMemo(() => {
    const raw = searchParams.get('seats') || '';
    return raw ? raw.split(',').filter(Boolean) : [];
  }, [searchParams]);

  const { seats, refresh } = useSeatAvailability(
    tripId,
    rawTrip?.seatLayoutId || 'layout-32-standard',
    rawTrip?.seatCapacity
  );
  const [nowMs] = useState(() => Date.now());

  const busItem = useMemo(
    () =>
      buildBookableBusItem(rawTrip, {
        fromStopId,
        toStopId,
        seats,
        nowMs,
      }),
    [rawTrip, fromStopId, toStopId, seats, nowMs]
  );

  // Restore passenger details from route state or sessionStorage
  const initialPassenger = useMemo(() => {
    if (location.state?.passengerDetails) return location.state.passengerDetails;
    try {
      const saved = globalThis.sessionStorage?.getItem(CHECKOUT_DRAFT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.tripId === tripId && parsed?.passengerDetails) {
          return parsed.passengerDetails;
        }
      }
    } catch {
      // Ignore sessionStorage errors
    }
    return {
      fullName: user?.user_metadata?.full_name || '',
      email: user?.email || '',
      phone: '',
      seatPassengerNames: [],
    };
  }, [location.state, tripId, user]);

  const [passenger, setPassenger] = useState(initialPassenger);
  const [editingPassenger, setEditingPassenger] = useState(
    !initialPassenger.fullName || !initialPassenger.email
  );
  const [paymentMethod, setPaymentMethod] = useState('Pay on Boarding');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    generateIdempotencyKey()
  );

  const seatNumbers = useMemo(
    () => seatIds.map((id) => seats.find((s) => s.id === id)?.seatNumber || id),
    [seatIds, seats]
  );

  const backToSeatsUrl = `/booking/${encodeURIComponent(
    tripId || ''
  )}?from=${encodeURIComponent(fromStopId)}&to=${encodeURIComponent(toStopId)}`;

  if (!rawTrip || !route || !busItem || seatIds.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="card-surface p-8">
          <AlertCircle className="mx-auto h-10 w-10 text-[#EF4444]" />
          <h1 className="mt-3 text-2xl font-extrabold text-[#0F172A]">
            Checkout Session Incomplete
          </h1>
          <p className="mt-2 text-sm text-[#64748B]">
            {seatIds.length === 0
              ? 'No seats were selected for this booking.'
              : 'This bus trip is unavailable or its booking window has closed.'}
          </p>
          <Link to={rawTrip ? backToSeatsUrl : '/book-bus'} className="btn-primary mt-6">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {rawTrip ? 'Back to Seat Selection' : 'Browse Available Buses'}
          </Link>
        </div>
      </div>
    );
  }

  const totalAmount = busItem.fareLKR * seatIds.length;

  const handleCompleteCheckout = async (simulateFailure = false) => {
    if (submitting) return;

    if (isCloudMode && !user) {
      navigate(
        `/login?redirect=${encodeURIComponent(location.pathname + location.search)}`
      );
      return;
    }

    if (isCloudMode && isOfflineReadOnly) {
      setError('Cloud connection is unavailable. Cannot complete cloud checkout offline.');
      return;
    }

    const passengerCheck = validatePassengerDetails({
      fullName: passenger.fullName,
      email: passenger.email,
      phone: passenger.phone,
      seatNumbers,
      seatPassengerNames: passenger.seatPassengerNames,
    });
    if (!passengerCheck.ok) {
      setEditingPassenger(true);
      setError(Object.values(passengerCheck.errors)[0]);
      return;
    }

    const bookingCheck = validateBookingRequest({
      trip: rawTrip,
      boardingStopId: fromStopId,
      destinationStopId: toStopId,
      seatIds,
    });
    if (!bookingCheck.ok) {
      setError(bookingCheck.error);
      return;
    }

    // Revalidate live seat availability before processing payment
    for (const id of seatIds) {
      const seat = seats.find((s) => s.id === id);
      if (
        !seat ||
        !isSeatAvailableForSegment(
          seat.occupiedSegments,
          busItem.boardIdx,
          busItem.destIdx
        )
      ) {
        setError(
          'One or more selected seats are no longer available. Please return to seat selection.'
        );
        return;
      }
    }

    setError('');
    setSubmitting(true);

    const res = await processBookingPayment({
      isCloudMode,
      supabase: isCloudMode ? getSupabaseClient() : null,
      trip: rawTrip,
      boardingStopId: fromStopId,
      destinationStopId: toStopId,
      seatIds,
      idempotencyKey,
      paymentMethod,
      passengerDetails: passengerCheck.sanitized,
      simulateFailure,
    });

    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Checkout failed.');
      if (res.conflict) {
        await refresh();
        setIdempotencyKey(generateIdempotencyKey());
      }
      return;
    }

    const bookingId = isCloudMode ? res.data?.booking_id : res.booking?.id;
    navigate(`/booking-success/${encodeURIComponent(bookingId)}`, {
      state: {
        cloudResult: isCloudMode ? res.data : null,
        passengerDetails: passengerCheck.sanitized,
        busItem,
        seatNumbers,
        paymentMethod,
      },
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-4">
        <Link
          to={backToSeatsUrl}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#059669] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Seat Selection
        </Link>
      </div>

      <BookingProgress currentStep={3} />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
            Checkout &amp; Payment
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Review your passenger details, choose a payment method, and confirm your seats.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#047857]">
          <ShieldCheck className="h-4 w-4 text-[#059669]" aria-hidden="true" />
          Protected Reservation • Idempotent Checkout
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        {/* Left Column: Passenger Info + Payment Methods */}
        <div className="space-y-6">
          {/* Passenger Details Card */}
          <section className="card-surface p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h2 className="text-base font-extrabold text-[#0F172A]">
                1. Passenger Information
              </h2>
              <button
                type="button"
                onClick={() => setEditingPassenger((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#059669] hover:underline"
              >
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                {editingPassenger ? 'Done' : 'Edit Details'}
              </button>
            </div>

            {editingPassenger ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#475569]">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={passenger.fullName}
                    onChange={(e) =>
                      setPassenger((p) => ({ ...p, fullName: e.target.value }))
                    }
                    placeholder="e.g. Mohamed Ashraff"
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm font-semibold focus:border-[#059669] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#475569]">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    value={passenger.email}
                    onChange={(e) =>
                      setPassenger((p) => ({ ...p, email: e.target.value }))
                    }
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm font-semibold focus:border-[#059669] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-[#475569]">
                    Contact Number (Optional)
                  </label>
                  <input
                    type="tel"
                    value={passenger.phone}
                    onChange={(e) =>
                      setPassenger((p) => ({ ...p, phone: e.target.value }))
                    }
                    placeholder="+94 77 123 4567"
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm font-semibold focus:border-[#059669] focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-xs">
                <div>
                  <span className="text-[#64748B]">Name: </span>
                  <strong className="text-[#0F172A]">{passenger.fullName}</strong>
                </div>
                <div>
                  <span className="text-[#64748B]">Email: </span>
                  <strong className="text-[#0F172A]">{passenger.email}</strong>
                </div>
                {passenger.phone && (
                  <div>
                    <span className="text-[#64748B]">Phone: </span>
                    <strong className="text-[#0F172A]">{passenger.phone}</strong>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Payment Methods */}
          <section className="card-surface space-y-4 p-5 sm:p-6">
            <h2 className="text-base font-extrabold text-[#0F172A]">
              2. Select Payment Method
            </h2>

            <PaymentMethodSelector
              selectedMethod={paymentMethod}
              onSelect={(m) => {
                setPaymentMethod(m);
                setError('');
              }}
            />

            {/* Contextual Payment Details */}
            {paymentMethod === 'Demo Card' && (
              <DemoCardPayment
                cardholderName={passenger.fullName}
                amount={totalAmount}
              />
            )}

            {paymentMethod === 'Demo QR' && (
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 text-center">
                <span className="inline-block rounded-full bg-amber-100 px-3 py-0.5 text-[11px] font-extrabold text-amber-800">
                  DEMONSTRATION QR – NOT PAYABLE
                </span>
                <div className="mx-auto mt-3 flex h-32 w-32 items-center justify-center rounded-2xl border-2 border-dashed border-[#059669] bg-white">
                  <QrCode className="h-16 w-16 text-[#0F172A]" aria-hidden="true" />
                </div>
                <p className="mt-3 text-xs font-bold text-[#0F172A]">
                  Amount: LKR {totalAmount} • Ref Preview: {idempotencyKey.slice(0, 8).toUpperCase()}
                </p>
                <p className="mt-1 text-[11px] text-[#64748B]">
                  Simulated QR payment interface for hackathon demonstration only.
                </p>
              </div>
            )}

            {paymentMethod === 'Demo Bank Transfer' && (
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-extrabold text-[#0F172A]">
                    <Building2 className="h-4 w-4 text-[#059669]" aria-hidden="true" />
                    Fictional Demonstration Bank Details
                  </span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                    DEMO ONLY
                  </span>
                </div>
                <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                  <div>
                    <dt className="text-[#64748B]">Bank Name</dt>
                    <dd className="font-bold text-[#0F172A]">GoBus Demo Bank (Fictional)</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Account Name</dt>
                    <dd className="font-bold text-[#0F172A]">GoBus LK Transit Demo</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Reference</dt>
                    <dd className="font-mono font-bold text-[#0F172A]">
                      {idempotencyKey.slice(0, 10).toUpperCase()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Amount</dt>
                    <dd className="font-bold text-[#059669]">LKR {totalAmount}</dd>
                  </div>
                </dl>
                <p className="mt-2.5 text-[11px] text-amber-800">
                  Do not transfer actual money. Click &ldquo;Simulate Transfer&rdquo; below to test.
                </p>
              </div>
            )}

            {paymentMethod === 'Pay on Boarding' && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-[#047857]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                <span>
                  Your seats will be reserved immediately as <strong>Confirmed</strong> with
                  payment status <strong>Unpaid</strong>. Pay cash to the authorized driver or
                  conductor when boarding.
                </span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-[#B91C1C]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-[#EF4444]" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleCompleteCheckout(false)}
                className="btn-primary flex-1 py-3 text-sm disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Processing Checkout...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      {paymentMethod === 'Pay on Boarding'
                        ? `Confirm Reservation (LKR ${totalAmount})`
                        : paymentMethod === 'Demo Bank Transfer'
                          ? `Simulate Transfer (LKR ${totalAmount})`
                          : `Simulate Payment (LKR ${totalAmount})`}
                    </span>
                  </>
                )}
              </button>

              {paymentMethod !== 'Pay on Boarding' && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleCompleteCheckout(true)}
                  className="btn-secondary px-4 py-3 text-xs"
                >
                  Simulate Failed Payment
                </button>
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Booking Summary */}
        <BookingSummary
          bus={busItem}
          seatNumbers={seatNumbers}
          seatFare={busItem.fareLKR}
          paymentMethod={paymentMethod}
        />
      </div>
    </div>
  );
}

