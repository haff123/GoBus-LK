import { useState } from 'react';
import {
  AlertTriangle,
  LocateFixed,
  Satellite,
  ShieldAlert,
  Square,
} from 'lucide-react';
import { formatTimeClock } from '../utils/transitEngine';
import { mpsToKmh } from '../utils/gpsValidation';
import { classifyGpsAccuracy } from '../utils/locationFreshness';

export default function DriverGPSPanel({
  isCloudMode,
  selectedBus,
  isOfflineReadOnly,
  gpsState,
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const {
    gpsStatus,
    isSharing,
    latestReading,
    lastUploadedAt,
    errorMessage,
    startSharing,
    stopSharing,
  } = gpsState;

  const canStart =
    isCloudMode &&
    !isOfflineReadOnly &&
    selectedBus?.status === 'Active' &&
    !isSharing;

  const accuracyInfo = latestReading
    ? classifyGpsAccuracy(latestReading.accuracyMeters)
    : null;
  const speedKmh = latestReading ? mpsToKmh(latestReading.speedMps) : null;

  return (
    <section className="card-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Satellite className="h-5 w-5 text-[#059669]" aria-hidden="true" />
          <h2 className="text-base font-extrabold text-[#0F172A]">
            Driver Smartphone GPS Tracking
          </h2>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${
            gpsStatus === 'GPS Sharing Active'
              ? 'bg-emerald-50 text-[#047857] ring-1 ring-emerald-200'
              : gpsStatus === 'Poor Location Accuracy' ||
                gpsStatus === 'Connection Interrupted'
              ? 'bg-amber-50 text-amber-900 ring-1 ring-amber-200'
              : gpsStatus === 'Permission Denied' ||
                gpsStatus === 'GPS Unavailable' ||
                gpsStatus === 'GPS Sharing Expired'
              ? 'bg-rose-50 text-[#B91C1C] ring-1 ring-rose-200'
              : 'bg-slate-100 text-[#0F172A]'
          }`}
        >
          {gpsStatus}
        </span>
      </div>

      {!isCloudMode ? (
        <p className="mt-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs text-[#64748B]">
          Cross-device smartphone GPS sharing requires <strong>Cloud Mode</strong>{' '}
          (<code>VITE_TRANSIT_MODE=cloud</code> with Supabase). Manual stop updates
          remain active below.
        </p>
      ) : (
        <>
          <p className="mt-2 text-xs text-[#64748B]">
            Operate GPS controls only while safely stationary. Location is shared only
            while your assigned trip is <strong>Active</strong>.
          </p>

          {errorMessage && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-xl border border-[#EF4444]/30 bg-rose-50 p-3 text-xs font-semibold text-[#B91C1C]"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Consent Confirmation */}
          {confirmOpen && !isSharing && (
            <div className="mt-4 rounded-xl border border-[#059669]/40 bg-emerald-50/70 p-4 text-xs text-[#0F172A]">
              <div className="flex items-start gap-2">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                <p className="leading-relaxed">
                  Your smartphone location will be shared with GoBus LK passengers
                  while your assigned trip is active. Enable sharing only when your
                  phone is inside the assigned vehicle. You can stop sharing at any
                  time.
                </p>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    setConfirmOpen(false);
                    await startSharing();
                  }}
                  className="btn-primary px-4 py-2 text-xs"
                >
                  Confirm &amp; Start GPS Sharing
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="btn-secondary px-3 py-2 text-xs"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-4 flex flex-wrap gap-2.5">
            {!isSharing ? (
              <button
                type="button"
                disabled={!canStart}
                onClick={() => setConfirmOpen(true)}
                className="btn-primary disabled:cursor-not-allowed disabled:opacity-45"
              >
                <LocateFixed className="h-4 w-4" aria-hidden="true" />
                <span>Start GPS Sharing</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => stopSharing('GPS Sharing Off')}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-5 py-2.5 text-sm font-bold text-[#EF4444] hover:bg-rose-100 cursor-pointer"
              >
                <Square className="h-4 w-4" aria-hidden="true" />
                <span>Stop GPS Sharing</span>
              </button>
            )}
          </div>

          {/* Live Driver Telemetry */}
          {isSharing && (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <p className="text-[10px] font-bold text-[#64748B] uppercase">
                  Accuracy
                </p>
                <p className="mt-1 text-xs font-extrabold text-[#0F172A]">
                  {accuracyInfo ? accuracyInfo.label : 'Waiting...'}
                </p>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <p className="text-[10px] font-bold text-[#64748B] uppercase">
                  Speed
                </p>
                <p className="mt-1 text-xs font-extrabold text-[#0F172A]">
                  {speedKmh !== null ? `${speedKmh} km/h` : 'Not available'}
                </p>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <p className="text-[10px] font-bold text-[#64748B] uppercase">
                  Captured
                </p>
                <p className="mt-1 text-xs font-extrabold text-[#0F172A]">
                  {latestReading
                    ? formatTimeClock(latestReading.capturedAt)
                    : '--:--'}
                </p>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <p className="text-[10px] font-bold text-[#64748B] uppercase">
                  Cloud Uploaded
                </p>
                <p className="mt-1 text-xs font-extrabold text-[#047857]">
                  {lastUploadedAt ? formatTimeClock(lastUploadedAt) : 'Pending'}
                </p>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

