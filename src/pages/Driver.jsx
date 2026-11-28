import { useState } from 'react';
import {
  AlertCircle,
  Bus,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  MapPin,
  Play,
  RotateCcw,
  Save,
  ShieldAlert,
  Square,
  Users,
  XCircle,
} from 'lucide-react';
import { useBus } from '../hooks/useBus';
import { ROUTE_MAP, STOP_MAP } from '../data/busData';
import { formatTimeClock } from '../utils/transitEngine';

const DELAY_PRESETS = [
  { label: 'No Delay', value: 0 },
  { label: '5 min', value: 5 },
  { label: '10 min', value: 10 },
  { label: '15 min', value: 15 },
  { label: '20 min', value: 20 },
  { label: '30 min', value: 30 },
];

const DELAY_REASONS = [
  'Traffic',
  'Mechanical issue',
  'Weather',
  'Road work',
  'Other',
];

const CROWD_OPTIONS = [
  { value: 'Low', label: 'Low', hint: 'Seats available' },
  { value: 'Medium', label: 'Medium', hint: 'Moderate occupancy' },
  { value: 'Full', label: 'Full', hint: 'Standing / limited space' },
];

export default function Driver() {
  const {
    buses,
    updateBus,
    startJourney,
    endJourney,
    cancelJourney,
    resetDemoData,
  } = useBus();

  const [selectedBusId, setSelectedBusId] = useState('bus-demo-a');
  const selectedBus = buses.find((b) => b.id === selectedBusId) || buses[0];
  const route = selectedBus ? ROUTE_MAP[selectedBus.routeId] : null;

  const [stopIndex, setStopIndex] = useState(selectedBus?.currentStopIndex ?? 0);
  const [delayInput, setDelayInput] = useState(String(selectedBus?.delayMinutes ?? 0));
  const [delayReason, setDelayReason] = useState(selectedBus?.delayReason || 'Traffic');
  const [crowdLevel, setCrowdLevel] = useState(selectedBus?.crowdLevel || 'Low');

  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text: string }
  const [confirmReset, setConfirmReset] = useState(false);

  const syncFormToBus = (bus) => {
    if (!bus) return;
    setStopIndex(bus.currentStopIndex);
    setDelayInput(String(bus.delayMinutes));
    setDelayReason(bus.delayReason || 'Traffic');
    setCrowdLevel(bus.crowdLevel);
  };

  if (!selectedBus || !route) return null;

  const currentStopId = route.stopIds[selectedBus.currentStopIndex] || route.stopIds[0];
  const currentStopName = STOP_MAP[currentStopId]?.name || currentStopId;
  const progressPct =
    route.stopIds.length > 1
      ? Math.round((selectedBus.currentStopIndex / (route.stopIds.length - 1)) * 100)
      : 0;

  const isTerminalState =
    selectedBus.status === 'Completed' || selectedBus.status === 'Cancelled';

  const handleSaveStatus = (e) => {
    e.preventDefault();
    const parsedDelay = Number(delayInput);
    if (
      delayInput === '' ||
      Number.isNaN(parsedDelay) ||
      parsedDelay < 0 ||
      parsedDelay > 180
    ) {
      setFeedback({
        type: 'error',
        text: 'Please enter a valid delay between 0 and 180 minutes.',
      });
      return;
    }

    if (
      selectedBus.status === 'Active' &&
      stopIndex < selectedBus.currentStopIndex
    ) {
      setFeedback({
        type: 'error',
        text: 'Cannot move backward to an earlier stop during an active journey.',
      });
      return;
    }

    const roundedDelay = Math.round(parsedDelay);

    updateBus(selectedBus.id, {
      currentStopIndex: stopIndex,
      delayMinutes: roundedDelay,
      delayReason: roundedDelay > 0 ? delayReason : '',
      crowdLevel,
    });

    setFeedback({
      type: 'success',
      text: `Bus status updated successfully at ${formatTimeClock(
        Date.now()
      )}. Passenger journey recommendations have been refreshed.`,
    });
  };

  const handleResetDemo = () => {
    const fresh = resetDemoData();
    const nextBus = fresh.find((b) => b.id === selectedBus.id) || fresh[0];
    syncFormToBus(nextBus);
    setConfirmReset(false);
    setFeedback({
      type: 'success',
      text: `Demonstration data reset at ${formatTimeClock(
        Date.now()
      )}. Kalmunai → Oluvil demo scenario restored.`,
    });
  };

  return (
    <div className="animate-fade-in mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#059669]">
              <LayoutDashboard className="h-3.5 w-3.5" />
              Driver Dashboard
            </span>
            <span className="rounded-full border border-[#F59E0B]/40 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
              Demo Mode • No Auth Required
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
            Driver &amp; Conductor Control Panel
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Update journey status, current stop, reported delays, and crowd levels.
            Production deployment requires authenticated driver accounts.
          </p>
        </div>

        {/* Reset Demo Data */}
        <div className="flex flex-wrap items-center gap-2">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="btn-secondary border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
            >
              <RotateCcw className="h-4 w-4 text-[#F59E0B]" />
              <span>Reset Demo Data</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-[#EF4444]/30 bg-rose-50 px-3 py-2">
              <span className="text-xs font-bold text-[#B91C1C]">
                Reset all demo buses?
              </span>
              <button
                type="button"
                onClick={handleResetDemo}
                className="rounded-lg bg-[#EF4444] px-3 py-1 text-xs font-bold text-white hover:bg-rose-600 cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-[#0F172A] ring-1 ring-[#E2E8F0] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`mb-6 flex items-center gap-2.5 rounded-2xl border p-4 text-sm font-semibold ${
            feedback.type === 'error'
              ? 'border-[#EF4444]/30 bg-rose-50 text-[#B91C1C]'
              : 'border-[#16A34A]/30 bg-emerald-50 text-[#15803D]'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertCircle className="h-5 w-5 shrink-0 text-[#EF4444]" />
          ) : (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#16A34A]" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Left Column: Bus Selection, Journey Controls & Status Form */}
        <div className="space-y-6">
          {/* Bus Selector & Summary */}
          <section className="card-surface p-5 sm:p-6">
            <label
              htmlFor="driver-bus-select"
              className="block text-xs font-bold tracking-wide text-[#64748B] uppercase"
            >
              Select Assigned Bus
            </label>
            <select
              id="driver-bus-select"
              value={selectedBus.id}
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedBusId(nextId);
                syncFormToBus(buses.find((b) => b.id === nextId));
                setFeedback(null);
              }}
              className="mt-2 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-3 text-sm font-bold text-[#0F172A] focus:border-[#059669] focus:bg-white focus:outline-none cursor-pointer"
            >
              {buses.map((bus) => (
                <option key={bus.id} value={bus.id}>
                  {bus.name} ({bus.registrationNumber}) — {ROUTE_MAP[bus.routeId]?.name} [
                  {bus.status}]
                </option>
              ))}
            </select>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <p className="text-[11px] font-bold text-[#64748B] uppercase">Status</p>
                <p className="mt-1 text-sm font-extrabold text-[#0F172A]">
                  {selectedBus.status}
                </p>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <p className="text-[11px] font-bold text-[#64748B] uppercase">
                  Current Stop
                </p>
                <p className="mt-1 text-sm font-extrabold text-[#059669]">
                  {currentStopName}
                </p>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <p className="text-[11px] font-bold text-[#64748B] uppercase">
                  Reported Delay
                </p>
                <p className="mt-1 text-sm font-extrabold text-[#0F172A]">
                  {selectedBus.delayMinutes} min
                </p>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <p className="text-[11px] font-bold text-[#64748B] uppercase">
                  Last Updated
                </p>
                <p className="mt-1 text-sm font-extrabold text-[#0F172A]">
                  {formatTimeClock(selectedBus.lastUpdated)}
                </p>
              </div>
            </div>

            {/* Journey Lifecycle Buttons */}
            <div className="mt-5 border-t border-[#E2E8F0] pt-4">
              <p className="mb-2.5 text-xs font-bold tracking-wide text-[#64748B] uppercase">
                Journey Lifecycle
              </p>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={selectedBus.status !== 'Scheduled'}
                  onClick={() => {
                    startJourney(selectedBus.id);
                    setFeedback({
                      type: 'success',
                      text: `${selectedBus.name} journey started (Active).`,
                    });
                  }}
                  className="btn-primary disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Play className="h-4 w-4" />
                  Start Journey
                </button>

                <button
                  type="button"
                  disabled={selectedBus.status !== 'Active'}
                  onClick={() => {
                    endJourney(selectedBus.id);
                    setFeedback({
                      type: 'success',
                      text: `${selectedBus.name} marked Completed and removed from passenger search.`,
                    });
                  }}
                  className="btn-secondary disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Square className="h-4 w-4 text-[#0F172A]" />
                  End Journey
                </button>

                <button
                  type="button"
                  disabled={isTerminalState}
                  onClick={() => {
                    cancelJourney(selectedBus.id);
                    setFeedback({
                      type: 'success',
                      text: `${selectedBus.name} marked Cancelled and removed from passenger search.`,
                    });
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-[#EF4444] transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                >
                  <XCircle className="h-4 w-4" />
                  Cancel Journey
                </button>
              </div>
            </div>
          </section>

          {/* Status Update Form */}
          <form onSubmit={handleSaveStatus} className="card-surface space-y-6 p-5 sm:p-6">
            {/* Current Stop Selector */}
            <div>
              <label
                htmlFor="driver-stop-select"
                className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#64748B] uppercase"
              >
                <MapPin className="h-3.5 w-3.5 text-[#059669]" />
                Update Current Stop
              </label>
              <select
                id="driver-stop-select"
                disabled={isTerminalState}
                value={stopIndex}
                onChange={(e) => setStopIndex(Number(e.target.value))}
                className="mt-2 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-3 text-sm font-semibold text-[#0F172A] focus:border-[#059669] focus:bg-white focus:outline-none disabled:opacity-50 cursor-pointer"
              >
                {route.stopIds.map((id, idx) => {
                  const isBackward =
                    selectedBus.status === 'Active' &&
                    idx < selectedBus.currentStopIndex;
                  return (
                    <option key={id} value={idx} disabled={isBackward}>
                      {idx + 1}. {STOP_MAP[id]?.name || id}
                      {isBackward ? ' (Passed)' : ''}
                    </option>
                  );
                })}
              </select>
              {selectedBus.status === 'Active' && (
                <p className="mt-1.5 text-xs text-[#64748B]">
                  Backward stop selection is locked during an active journey. Use Reset
                  Demo Data to restart.
                </p>
              )}
            </div>

            {/* Delay Reporting */}
            <div>
              <label
                htmlFor="driver-delay-input"
                className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#64748B] uppercase"
              >
                <Clock className="h-3.5 w-3.5 text-[#F59E0B]" />
                Total Reported Delay (Minutes)
              </label>

              <div className="mt-2 flex flex-wrap gap-2">
                {DELAY_PRESETS.map((preset) => {
                  const isSelected = Number(delayInput) === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      disabled={isTerminalState}
                      onClick={() => setDelayInput(String(preset.value))}
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                        isSelected
                          ? 'bg-[#0F172A] text-white'
                          : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:bg-slate-100'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <input
                    id="driver-delay-input"
                    type="number"
                    min={0}
                    max={180}
                    disabled={isTerminalState}
                    value={delayInput}
                    onChange={(e) => setDelayInput(e.target.value)}
                    placeholder="Custom minutes (0–180)"
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold text-[#0F172A] focus:border-[#059669] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <select
                    aria-label="Delay reason"
                    disabled={isTerminalState || Number(delayInput) === 0}
                    value={delayReason}
                    onChange={(e) => setDelayReason(e.target.value)}
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold text-[#0F172A] focus:border-[#059669] focus:bg-white focus:outline-none disabled:opacity-50 cursor-pointer"
                  >
                    {DELAY_REASONS.map((reason) => (
                      <option key={reason} value={reason}>
                        Reason: {reason}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Crowd Level Controls */}
            <div>
              <span className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#64748B] uppercase">
                <Users className="h-3.5 w-3.5 text-[#059669]" />
                Passenger Crowd Level
              </span>
              <div className="mt-2 grid grid-cols-3 gap-2.5">
                {CROWD_OPTIONS.map((opt) => {
                  const active = crowdLevel === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={isTerminalState}
                      onClick={() => setCrowdLevel(opt.value)}
                      className={`rounded-xl border p-3 text-left transition-colors cursor-pointer disabled:opacity-50 ${
                        active
                          ? 'border-[#059669] bg-emerald-50 ring-1 ring-[#059669]'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] hover:bg-slate-100'
                      }`}
                    >
                      <p className="text-sm font-extrabold text-[#0F172A]">
                        {opt.label}
                      </p>
                      <p className="text-[11px] text-[#64748B]">{opt.hint}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={isTerminalState}
              className="btn-primary w-full py-3 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Save className="h-4 w-4" />
              <span>Update Bus Status</span>
            </button>
          </form>
        </div>

        {/* Right Column: Visual Route Timeline & Progress */}
        <aside className="space-y-6">
          <div className="card-surface p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bus className="h-5 w-5 text-[#059669]" />
                <h2 className="text-base font-extrabold text-[#0F172A]">
                  Route Progress Timeline
                </h2>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-[#059669]">
                {progressPct}%
              </span>
            </div>

            <p className="mt-1 text-xs font-medium text-[#64748B]">{route.name}</p>

            {/* Progress Bar */}
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#059669] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <ol className="mt-6 space-y-3">
              {route.stopIds.map((id, idx) => {
                const isCompleted = idx < selectedBus.currentStopIndex;
                const isCurrent = idx === selectedBus.currentStopIndex;
                const isFinal = idx === route.stopIds.length - 1;

                return (
                  <li key={id} className="flex items-center gap-3">
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        isCurrent
                          ? 'bg-[#059669] text-white ring-4 ring-emerald-100'
                          : isCompleted
                          ? 'bg-[#0F172A] text-[#10B981]'
                          : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]'
                      }`}
                    >
                      {idx + 1}
                    </div>
                    <div className="flex flex-1 items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2">
                      <span className="text-sm font-bold text-[#0F172A]">
                        {STOP_MAP[id]?.name || id}
                      </span>
                      <span
                        className={`text-[11px] font-bold uppercase ${
                          isCurrent
                            ? 'text-[#059669]'
                            : isCompleted
                            ? 'text-[#64748B]'
                            : isFinal
                            ? 'text-[#0F172A]'
                            : 'text-[#64748B]'
                        }`}
                      >
                        {isCurrent
                          ? 'Current Stop'
                          : isCompleted
                          ? 'Completed'
                          : isFinal
                          ? 'Final Destination'
                          : 'Upcoming'}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="rounded-2xl border border-[#F59E0B]/30 bg-amber-50 p-4 text-xs text-amber-900">
            <div className="flex items-center gap-2 font-bold">
              <ShieldAlert className="h-4 w-4 text-[#F59E0B]" />
              Two-Tab Demo Tip
            </div>
            <p className="mt-1 leading-relaxed text-amber-800">
              Open <strong>/find-bus?from=kalmunai&amp;to=oluvil</strong> in another
              tab of this browser, then set a <strong>20 min</strong> delay on{' '}
              <strong>Express Bus A</strong> here and click{' '}
              <strong>Update Bus Status</strong>. The passenger tab updates
              automatically.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
