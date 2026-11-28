import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  QrCode,
  Square,
  Wallet,
} from 'lucide-react';
import { useBus } from '../hooks/useBus';
import { useAuth } from '../hooks/useAuth';
import { getSupabaseClient } from '../lib/supabase';
import { STOP_MAP } from '../data/busData';
import { verifyBusTicket } from '../services/ticketService';

export default function DriverTicketScanner() {
  const { buses, isCloudMode, isOfflineReadOnly } = useBus();
  const { assignedBusIds } = useAuth();

  const manageableBuses = useMemo(() => {
    if (!isCloudMode) return buses;
    return buses.filter(
      (b) => assignedBusIds.includes(b.busId || b.id) || assignedBusIds.includes(b.id)
    );
  }, [buses, isCloudMode, assignedBusIds]);

  const [selectedTripId, setSelectedTripId] = useState(
    manageableBuses[0]?.id || 'bus-demo-a'
  );
  const [tokenInput, setTokenInput] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [collectPayment, setCollectPayment] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [busy, setBusy] = useState(false);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const intervalRef = useRef(null);

  const stopCamera = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const handleInspect = useCallback(
    async (tokenToVerify, { confirmBoarding = false, pay = false } = {}) => {
      if (busy) return;
      if (isCloudMode && isOfflineReadOnly) {
        setScanResult({
          ok: false,
          result: 'Connection Unavailable',
          error: 'Cannot verify cloud tickets while offline.',
        });
        return;
      }

      setBusy(true);
      const res = await verifyBusTicket({
        isCloudMode,
        supabase: getSupabaseClient(),
        ticketToken: tokenToVerify ?? tokenInput,
        tripId: selectedTripId,
        confirmBoarding,
        collectPayment: pay,
      });
      setBusy(false);
      setScanResult(res);
    },
    [busy, isCloudMode, isOfflineReadOnly, tokenInput, selectedTripId]
  );

  const startCamera = async () => {
    setCameraError('');
    if (!navigator?.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not supported in this browser. Use manual entry below.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      if ('BarcodeDetector' in window) {
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        intervalRef.current = setInterval(async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0 && codes[0].rawValue) {
              const detected = codes[0].rawValue;
              setTokenInput(detected);
              stopCamera();
              handleInspect(detected);
            }
          } catch {
            // Ignore frame decode errors
          }
        }, 500);
      } else {
        setCameraError(
          'Live QR auto-decode is unavailable in this browser; camera preview is active—or paste token manually.'
        );
      }
    } catch {
      setCameraError(
        'Camera permission denied or unavailable. Use manual ticket credential entry below.'
      );
      stopCamera();
    }
  };

  return (
    <div className="animate-fade-in mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#059669]">
            <QrCode className="h-3.5 w-3.5" />
            Driver Ticket Verification
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-[#0F172A]">
            Scan &amp; Validate Passenger QR Tickets
          </h1>
          <p className="mt-1 text-xs text-[#64748B]">
            Verify tickets only while the vehicle is safely stationary.
          </p>
        </div>

        <Link to="/driver" className="btn-secondary text-xs">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Driver Dashboard
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Scanner & Manual Entry */}
        <section className="card-surface space-y-4 p-5">
          <div>
            <label
              htmlFor="scan-trip-select"
              className="block text-xs font-bold text-[#64748B] uppercase"
            >
              Assigned Trip
            </label>
            <select
              id="scan-trip-select"
              value={selectedTripId}
              onChange={(e) => {
                stopCamera();
                setSelectedTripId(e.target.value);
                setScanResult(null);
              }}
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs font-bold text-[#0F172A]"
            >
              {manageableBuses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.registrationNumber})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-2">
            {!cameraActive ? (
              <button type="button" onClick={startCamera} className="btn-primary text-xs">
                <Camera className="h-4 w-4" />
                Start Scanner
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="btn-secondary border-rose-200 bg-rose-50 text-xs text-[#EF4444]"
              >
                <Square className="h-4 w-4" />
                Stop Scanner
              </button>
            )}
          </div>

          {cameraActive && (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-48 w-full rounded-xl bg-slate-900 object-cover"
            />
          )}

          {cameraError && (
            <p className="text-xs font-semibold text-amber-800">{cameraError}</p>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleInspect(tokenInput);
            }}
            className="space-y-3 border-t border-[#E2E8F0] pt-4"
          >
            <label
              htmlFor="manual-ticket-token"
              className="block text-xs font-bold text-[#64748B] uppercase"
            >
              Manual Ticket Credential Fallback
            </label>
            <input
              id="manual-ticket-token"
              type="text"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Paste QR token (e.g., gbk_demo_...)"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-mono"
            />
            <button
              type="submit"
              disabled={!tokenInput.trim() || busy}
              className="btn-secondary w-full text-xs disabled:opacity-45"
            >
              Inspect Ticket
            </button>
          </form>
        </section>

        {/* Verification Result & Boarding Confirmation */}
        <section className="card-surface p-5">
          <h2 className="text-sm font-extrabold text-[#0F172A]">
            Verification Result
          </h2>

          {!scanResult ? (
            <p className="mt-4 text-xs text-[#64748B]">
              Scan a passenger QR ticket or paste a credential to inspect validity.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              <div
                role="status"
                className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-extrabold ${
                  scanResult.result === 'Valid Ticket'
                    ? 'border-emerald-200 bg-emerald-50 text-[#047857]'
                    : 'border-rose-200 bg-rose-50 text-[#B91C1C]'
                }`}
              >
                {scanResult.result === 'Valid Ticket' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>
                  {scanResult.result === 'Already Boarded'
                    ? 'Ticket Already Used (Already Boarded)'
                    : scanResult.result}
                </span>
              </div>

              {scanResult.booking_reference && (
                <dl className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-[#64748B]">Booking Ref</dt>
                    <dd className="font-bold">{scanResult.booking_reference}</dd>
                  </div>
                  {scanResult.seat_number && (
                    <div className="flex justify-between">
                      <dt className="text-[#64748B]">Seat</dt>
                      <dd className="font-bold">Seat {scanResult.seat_number}</dd>
                    </div>
                  )}
                  {scanResult.boarding_stop_id && (
                    <div className="flex justify-between">
                      <dt className="text-[#64748B]">Segment</dt>
                      <dd className="font-bold">
                        {STOP_MAP[scanResult.boarding_stop_id]?.name} →{' '}
                        {STOP_MAP[scanResult.destination_stop_id]?.name}
                      </dd>
                    </div>
                  )}
                  {scanResult.fare_due !== undefined && (
                    <div className="flex justify-between">
                      <dt className="text-[#64748B]">Fare / Payment</dt>
                      <dd className="font-bold">
                        LKR {scanResult.fare_due} ({scanResult.payment_status})
                      </dd>
                    </div>
                  )}
                </dl>
              )}

              {scanResult.result === 'Valid Ticket' &&
                scanResult.ticket_status !== 'Boarded' && (
                  <div className="space-y-3 border-t border-[#E2E8F0] pt-3">
                    {scanResult.payment_status === 'Unpaid' && (
                      <label className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={collectPayment}
                          onChange={(e) => setCollectPayment(e.target.checked)}
                          className="h-4 w-4 accent-[#059669]"
                        />
                        <Wallet className="h-3.5 w-3.5 text-[#059669]" />
                        <span>
                          Record Pay on Boarding collected (LKR {scanResult.fare_due})
                        </span>
                      </label>
                    )}

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleInspect(tokenInput, {
                          confirmBoarding: true,
                          pay: collectPayment,
                        })
                      }
                      className="btn-primary w-full text-xs"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Confirm Boarding
                    </button>
                  </div>
                )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

