import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Bus,
  CheckCircle2,
  Clock,
  Radio,
  Repeat,
  Route as RouteIcon,
} from 'lucide-react';
import { useBus } from '../hooks/useBus';
import { planMultiBusJourneys } from '../utils/transferPlanner';
import { formatColomboTime } from '../utils/journeyGuardian';
import ConnectionStatus from '../components/ConnectionStatus';

export default function JourneyPlanner() {
  const { stops, buses, connectionStatus, lastSyncedAt, retryCloudSync } = useBus();

  const [fromStopId, setFromStopId] = useState('sammanthurai');
  const [toStopId, setToStopId] = useState('oluvil');
  const [maxTransfers, setMaxTransfers] = useState(1);
  const [minBuffer, setMinBuffer] = useState(5);
  const [maxBudget, setMaxBudget] = useState('');
  const [preference, setPreference] = useState('fastest');
  const [boardedLeg, setBoardedLeg] = useState(null);
  const [nowMs] = useState(() => Date.now());

  const parsedBudget =
    maxBudget !== '' && Number.isFinite(Number(maxBudget)) && Number(maxBudget) >= 0
      ? Number(maxBudget)
      : null;

  const plan = useMemo(
    () =>
      planMultiBusJourneys({
        buses,
        fromStopId,
        toStopId,
        nowMs,
        maxTransfers,
        minTransferBufferMinutes: minBuffer,
        maxBudgetLKR: parsedBudget,
        preference,
        boardedLeg,
      }),
    [
      buses,
      fromStopId,
      toStopId,
      nowMs,
      maxTransfers,
      minBuffer,
      parsedBudget,
      preference,
      boardedLeg,
    ]
  );

  return (
    <div className="animate-fade-in mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#059669]">
            <RouteIcon className="h-3.5 w-3.5" aria-hidden="true" />
            Multi-Bus Transfer Planner
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
            Direct &amp; Connecting Journeys
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Plan trips with up to 1 transfer when no direct bus serves your route
            (e.g., Sammanthurai → Kalmunai → Oluvil).
          </p>
        </div>

        <ConnectionStatus
          status={connectionStatus}
          lastSyncedAt={lastSyncedAt}
          onRetry={retryCloudSync}
        />
      </div>

      {/* Planner Controls */}
      <section className="card-surface mb-6 p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label
              htmlFor="mp-from"
              className="block text-[11px] font-bold text-[#64748B] uppercase"
            >
              From
            </label>
            <select
              id="mp-from"
              value={fromStopId}
              onChange={(e) => {
                setFromStopId(e.target.value);
                setBoardedLeg(null);
              }}
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-[#0F172A]"
            >
              {stops.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="mp-to"
              className="block text-[11px] font-bold text-[#64748B] uppercase"
            >
              To
            </label>
            <select
              id="mp-to"
              value={toStopId}
              onChange={(e) => {
                setToStopId(e.target.value);
                setBoardedLeg(null);
              }}
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-[#0F172A]"
            >
              {stops.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="mp-transfers"
              className="block text-[11px] font-bold text-[#64748B] uppercase"
            >
              Max Transfers
            </label>
            <select
              id="mp-transfers"
              value={maxTransfers}
              onChange={(e) => setMaxTransfers(Number(e.target.value))}
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-[#0F172A]"
            >
              <option value={0}>Direct Only (0)</option>
              <option value={1}>Up to 1 Transfer</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="mp-buffer"
              className="block text-[11px] font-bold text-[#64748B] uppercase"
            >
              Transfer Buffer (min)
            </label>
            <input
              id="mp-buffer"
              type="number"
              min={0}
              max={60}
              value={minBuffer}
              onChange={(e) => setMinBuffer(Number(e.target.value) || 0)}
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-[#0F172A]"
            />
          </div>

          <div>
            <label
              htmlFor="mp-budget"
              className="block text-[11px] font-bold text-[#64748B] uppercase"
            >
              Max Budget (LKR)
            </label>
            <input
              id="mp-budget"
              type="number"
              min={0}
              placeholder="No limit"
              value={maxBudget}
              onChange={(e) => setMaxBudget(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-[#0F172A]"
            />
          </div>

          <div>
            <label
              htmlFor="mp-pref"
              className="block text-[11px] font-bold text-[#64748B] uppercase"
            >
              Sort By
            </label>
            <select
              id="mp-pref"
              value={preference}
              onChange={(e) => setPreference(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-[#0F172A]"
            >
              <option value="fastest">Fastest Journey</option>
              <option value="cheapest">Lowest Total Fare</option>
              <option value="fewest-transfers">Fewest Transfers</option>
              <option value="least-crowded">Least Crowded</option>
            </select>
          </div>
        </div>
      </section>

      {/* Boarded Leg Active Banner */}
      {boardedLeg && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#059669] bg-emerald-50 p-4 text-xs font-semibold text-[#047857]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              Boarded Leg 1: <strong>{boardedLeg.busName}</strong> → arriving at{' '}
              <strong>{boardedLeg.toStopName}</strong> at{' '}
              {formatColomboTime(boardedLeg.arrivalMs)}. Showing connecting buses
              only.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setBoardedLeg(null)}
            className="rounded-lg bg-white px-3 py-1 text-xs font-bold text-[#0F172A] ring-1 ring-emerald-200 cursor-pointer"
          >
            Reset Boarded State
          </button>
        </div>
      )}

      {/* Missed Connection Alerts */}
      {plan.missedConnections.length > 0 && (
        <div
          role="status"
          className="mb-6 rounded-2xl border border-[#F59E0B]/40 bg-amber-50 p-4 text-xs text-amber-950"
        >
          <p className="flex items-center gap-2 font-extrabold text-amber-900">
            <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
            Missed Connection Detected
          </p>
          <ul className="mt-1.5 space-y-1">
            {plan.missedConnections.slice(0, 3).map((mc, i) => (
              <li key={i}>
                Delay on <strong>{mc.firstBusName}</strong> misses{' '}
                <strong>{mc.secondBusName}</strong> at {mc.transferStopName} (departs{' '}
                {formatColomboTime(mc.connectingDepartsMs)}).
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Results */}
      {fromStopId === toStopId ? (
        <div className="card-surface p-8 text-center text-sm text-[#64748B]">
          Please select two different stops.
        </div>
      ) : plan.allJourneys.length === 0 ? (
        <div className="card-surface p-8 text-center text-sm text-[#64748B]">
          No direct or connecting journeys found matching your constraints.
        </div>
      ) : (
        <div className="space-y-4">
          {plan.allJourneys.map((journey, index) => (
            <article
              key={journey.id}
              className={`card-surface p-5 sm:p-6 ${
                index === 0 ? 'ring-2 ring-[#059669]' : ''
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#0F172A] px-3 py-1 text-xs font-bold text-white">
                    {journey.transfers === 0 ? 'Direct Bus' : '1 Transfer'}
                  </span>
                  {journey.transferStopName && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#047857]">
                      <Repeat className="h-3.5 w-3.5" />
                      Transfer at {journey.transferStopName} (Wait{' '}
                      {journey.transferWaitMinutes} min)
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs font-extrabold text-[#0F172A]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#059669]" />
                    Total: {journey.totalJourneyMinutes} min (Arrives{' '}
                    {formatColomboTime(journey.estimatedFinalArrivalMs)})
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#047857]">
                    <Banknote className="h-3.5 w-3.5" />
                    Total Fare: LKR {journey.totalFareLKR}
                  </span>
                </div>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {journey.legs.map((leg, legIdx) => (
                  <div
                    key={`${leg.id}-${legIdx}`}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-extrabold text-[#0F172A]">
                        <Bus className="h-3.5 w-3.5 text-[#059669]" />
                        Leg {legIdx + 1}: {leg.name || leg.busName}
                      </span>
                      <span className="font-bold text-[#047857]">
                        LKR {leg.estimatedFareLKR ?? leg.fareLKR}
                      </span>
                    </div>
                    <p className="mt-1 text-[#64748B]">
                      {leg.fromStopName} <ArrowRight className="inline h-3 w-3" />{' '}
                      {leg.toStopName} • Board{' '}
                      {formatColomboTime(leg.estimatedBoardingMs)} → Arrive{' '}
                      {formatColomboTime(
                        leg.estimatedDestinationArrivalMs || leg.arrivalMs
                      )}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <Link
                        to={`/track-bus?bus=${encodeURIComponent(
                          leg.busId || leg.id
                        )}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0F172A] px-2.5 py-1 text-[11px] font-semibold text-white"
                      >
                        <Radio className="h-3 w-3 text-[#10B981]" />
                        Track Bus
                      </Link>
                      {journey.transfers === 1 && legIdx === 0 && !boardedLeg && (
                        <button
                          type="button"
                          onClick={() =>
                            setBoardedLeg({
                              busId: leg.id,
                              busName: leg.name,
                              fromStopId: leg.fromStopId,
                              fromStopName: leg.fromStopName,
                              toStopId: leg.toStopId,
                              toStopName: leg.toStopName,
                              estimatedBoardingMs: leg.estimatedBoardingMs,
                              arrivalMs: leg.estimatedDestinationArrivalMs,
                              fareLKR: leg.estimatedFareLKR,
                              crowdRank: leg.crowdRank,
                            })
                          }
                          className="rounded-lg border border-[#059669] bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-[#047857] cursor-pointer"
                        >
                          Confirm Boarded Leg 1
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

