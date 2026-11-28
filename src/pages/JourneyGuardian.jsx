import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  CheckCircle2,
  Repeat,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Square,
  TriangleAlert,
} from 'lucide-react';
import { useBus } from '../hooks/useBus';
import { useRealtimeLocations } from '../hooks/useRealtimeLocations';
import { ROUTE_MAP, STOP_MAP } from '../data/busData';
import { useJourneyGuardian } from '../hooks/useJourneyGuardian';
import { resolveBusLocation } from '../utils/locationFreshness';
import GPSStatusIndicator from '../components/GPSStatusIndicator';
import {
  clampBufferMinutes,
  clampWalkMinutes,
  formatColomboTime,
} from '../utils/journeyGuardian';
import SmartLeaveNow from '../components/SmartLeaveNow';
import ArrivalDeadlineForm from '../components/ArrivalDeadlineForm';
import SmartBudget from '../components/SmartBudget';
import StudentMode from '../components/StudentMode';
import GuardianRecommendationCard from '../components/GuardianRecommendationCard';
import GuardianJourneyTimeline from '../components/GuardianJourneyTimeline';
import JourneyAlert from '../components/JourneyAlert';
import ConnectionStatus from '../components/ConnectionStatus';

export default function JourneyGuardian() {
  const { stops, connectionStatus, lastSyncedAt, isOfflineReadOnly, retryCloudSync } = useBus();
  const { locationsByTripId } = useRealtimeLocations();
  const [searchParams] = useSearchParams();

  const urlFrom = searchParams.get('from') || '';
  const urlTo = searchParams.get('to') || '';
  const urlBus = searchParams.get('bus') || '';

  const initialOverrides = useMemo(() => {
    const patch = {};
    if (STOP_MAP[urlFrom] && STOP_MAP[urlTo] && urlFrom !== urlTo) {
      patch.fromStopId = urlFrom;
      patch.toStopId = urlTo;
    }
    if (urlBus) {
      patch.monitoredBusId = urlBus;
      patch.isMonitoring = true;
    }
    return Object.keys(patch).length > 0 ? patch : null;
  }, [urlFrom, urlTo, urlBus]);

  const {
    nowMs,
    preferences,
    storageWarning,
    evaluation,
    visibleAlerts,
    updatePreferences,
    activateMonitoring,
    stopMonitoring,
    confirmAlternative,
    resetPreferences,
    dismissAlert,
  } = useJourneyGuardian(initialOverrides);

  const [keptCurrentAck, setKeptCurrentAck] = useState(false);

  const activeJourneyForTimeline =
    evaluation.monitoredJourney || evaluation.recommendedJourney;

  const activeGpsLocation = useMemo(() => {
    if (!activeJourneyForTimeline) return null;
    const route = ROUTE_MAP[activeJourneyForTimeline.routeId];
    const stopId = route?.stopIds[activeJourneyForTimeline.currentStopIndex || 0];
    return resolveBusLocation(
      activeJourneyForTimeline,
      locationsByTripId[activeJourneyForTimeline.id],
      STOP_MAP[stopId]?.coordinates,
      nowMs
    );
  }, [activeJourneyForTimeline, locationsByTripId, nowMs]);

  const handleSwapStops = () => {
    updatePreferences({
      fromStopId: preferences.toStopId,
      toStopId: preferences.fromStopId,
      isMonitoring: false,
      monitoredBusId: null,
    });
  };

  return (
    <div className="animate-fade-in mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#059669]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              GoBus Journey Guardian
            </span>
            <span className="rounded-full border border-[#F59E0B]/40 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
              Demo Mode • Simulated Data
            </span>
            <ConnectionStatus
              status={connectionStatus}
              lastSyncedAt={lastSyncedAt}
              onRetry={retryCloudSync}
            />
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
            Journey Guardian
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Your intelligent journey protection assistant. Plan when to leave, meet
            deadlines, stay on budget, and adapt when delays occur.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!preferences.isMonitoring ? (
            <button
              type="button"
              disabled={!evaluation.recommendedJourney}
              onClick={() => {
                setKeptCurrentAck(false);
                activateMonitoring(evaluation.recommendedJourney?.id);
              }}
              className="btn-primary disabled:opacity-45"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Activate Journey Guardian
            </button>
          ) : (
            <button
              type="button"
              onClick={stopMonitoring}
              className="btn-secondary border-rose-200 bg-rose-50 text-[#EF4444] hover:bg-rose-100"
            >
              <Square className="h-4 w-4" aria-hidden="true" />
              Stop Monitoring
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setKeptCurrentAck(false);
              resetPreferences();
            }}
            className="btn-secondary"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Clear Saved Journey
          </button>
        </div>
      </div>

      {/* Notices & Warnings */}
      {isOfflineReadOnly && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-2 rounded-2xl border border-[#F59E0B]/40 bg-amber-50 p-3.5 text-xs font-semibold text-amber-950"
        >
          <ShieldAlert className="h-4 w-4 shrink-0 text-[#F59E0B]" aria-hidden="true" />
          <span>
            Offline Cached Data: Live cloud conditions cannot be verified right now.
          </span>
        </div>
      )}

      {storageWarning && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-2 rounded-2xl border border-[#F59E0B]/40 bg-amber-50 p-3.5 text-xs font-semibold text-amber-900"
        >
          <ShieldAlert className="h-4 w-4 shrink-0 text-[#F59E0B]" aria-hidden="true" />
          <span>{storageWarning}</span>
        </div>
      )}

      {evaluation.deadlineInPast && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-2 rounded-2xl border border-[#EF4444]/30 bg-rose-50 p-3.5 text-xs font-semibold text-[#B91C1C]"
        >
          <TriangleAlert className="h-4 w-4 shrink-0 text-[#EF4444]" aria-hidden="true" />
          <span>
            Your saved or selected arrival deadline is in the past. Please review
            and update your target arrival time.
          </span>
        </div>
      )}

      {/* In-App Alerts */}
      <div className="mb-6">
        <JourneyAlert alerts={visibleAlerts} onDismiss={dismissAlert} />
      </div>

      {/* Alternative Confirmation Banner */}
      {preferences.isMonitoring &&
        evaluation.betterAlternative &&
        !keptCurrentAck && (
          <div className="mb-6 rounded-2xl border-2 border-blue-500 bg-blue-50 p-4 sm:p-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="flex items-center gap-2 text-sm font-extrabold text-blue-950">
                  <Repeat className="h-4 w-4 text-blue-600" aria-hidden="true" />
                  Better Alternative Available: {evaluation.betterAlternative.name}
                </p>
                <p className="mt-1 text-xs text-blue-900">
                  Departs at{' '}
                  <strong>
                    {formatColomboTime(
                      evaluation.betterAlternative.recommendedDepartureMs
                    )}
                  </strong>
                  , arrives at{' '}
                  <strong>
                    {formatColomboTime(
                      evaluation.betterAlternative.estimatedFinalArrivalMs
                    )}
                  </strong>
                  , fare{' '}
                  <strong>
                    LKR {evaluation.betterAlternative.estimatedFareLKR}
                  </strong>
                  {evaluation.arrivalImprovementVsMonitored > 0 &&
                    ` (${evaluation.arrivalImprovementVsMonitored} min earlier)`}
                  {evaluation.fareSavingsVsMonitored > 0 &&
                    ` (saves LKR ${evaluation.fareSavingsVsMonitored})`}
                  .
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setKeptCurrentAck(false);
                    confirmAlternative(evaluation.betterAlternative.id);
                  }}
                  className="btn-primary bg-blue-600 hover:bg-blue-700 text-xs"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Use This Alternative
                </button>
                {evaluation.monitoredJourney && (
                  <button
                    type="button"
                    onClick={() => setKeptCurrentAck(true)}
                    className="btn-secondary text-xs"
                  >
                    Keep Current Journey
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

      <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
        {/* Left Column: Journey Preferences */}
        <aside className="space-y-4">
          {/* Route & Preference */}
          <section className="card-surface p-5 space-y-4">
            <h2 className="text-sm font-extrabold text-[#0F172A]">
              Route &amp; Priority
            </h2>

            <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
              <div>
                <label
                  htmlFor="jg-from"
                  className="block text-[11px] font-bold text-[#64748B] uppercase"
                >
                  From
                </label>
                <select
                  id="jg-from"
                  value={preferences.fromStopId}
                  onChange={(e) =>
                    updatePreferences({
                      fromStopId: e.target.value,
                      isMonitoring: false,
                      monitoredBusId: null,
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-xs font-semibold text-[#0F172A]"
                >
                  {stops.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleSwapStops}
                aria-label="Swap starting stop and destination"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] hover:border-[#059669] hover:text-[#059669] cursor-pointer"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
              </button>

              <div>
                <label
                  htmlFor="jg-to"
                  className="block text-[11px] font-bold text-[#64748B] uppercase"
                >
                  To
                </label>
                <select
                  id="jg-to"
                  value={preferences.toStopId}
                  onChange={(e) =>
                    updatePreferences({
                      toStopId: e.target.value,
                      isMonitoring: false,
                      monitoredBusId: null,
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-xs font-semibold text-[#0F172A]"
                >
                  {stops.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="jg-pref"
                className="block text-[11px] font-bold text-[#64748B] uppercase"
              >
                Optimization Preference
              </label>
              <select
                id="jg-pref"
                value={preferences.preference}
                onChange={(e) => updatePreferences({ preference: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A]"
              >
                <option value="fastest">Fastest Eligible Journey</option>
                <option value="cheapest">Cheapest Eligible Journey</option>
                <option value="least-crowded">Least Crowded Eligible</option>
                <option value="max-margin">Maximum Arrival Margin</option>
              </select>
            </div>
          </section>

          <SmartLeaveNow
            walkToStopMinutes={preferences.walkToStopMinutes}
            safetyBufferMinutes={preferences.safetyBufferMinutes}
            onWalkChange={(val) =>
              updatePreferences({ walkToStopMinutes: clampWalkMinutes(val, 0) })
            }
            onBufferChange={(val) =>
              updatePreferences({
                safetyBufferMinutes: clampBufferMinutes(val, 0),
              })
            }
            recommendedJourney={evaluation.recommendedJourney}
          />

          <ArrivalDeadlineForm
            enabled={preferences.arriveBeforeEnabled}
            deadlineDate={preferences.deadlineDate}
            deadlineTime={preferences.deadlineTime}
            walkFromDestMinutes={preferences.walkFromDestMinutes}
            studentMode={preferences.studentMode}
            deadlineError={evaluation.deadlineError}
            onToggle={(checked) =>
              updatePreferences({ arriveBeforeEnabled: checked })
            }
            onDateChange={(val) => updatePreferences({ deadlineDate: val })}
            onTimeChange={(val) => updatePreferences({ deadlineTime: val })}
            onWalkFromDestChange={(val) =>
              updatePreferences({ walkFromDestMinutes: clampWalkMinutes(val, 0) })
            }
          />

          <SmartBudget
            enabled={preferences.budgetEnabled}
            maxBudgetLKR={preferences.maxBudgetLKR}
            budgetError={evaluation.budgetError}
            recommendedJourney={evaluation.recommendedJourney}
            onToggle={(checked) => updatePreferences({ budgetEnabled: checked })}
            onBudgetChange={(val) =>
              updatePreferences({
                maxBudgetLKR: val === '' ? '' : Math.max(0, Number(val)),
              })
            }
          />

          <StudentMode
            enabled={preferences.studentMode}
            activityType={preferences.activityType}
            activityDate={preferences.activityDate}
            activityTime={preferences.activityTime}
            earlyArrivalMarginMinutes={preferences.earlyArrivalMarginMinutes}
            onToggle={(checked) => updatePreferences({ studentMode: checked })}
            onChange={(patch) => updatePreferences(patch)}
          />
        </aside>

        {/* Right Column: Main Recommendation, Timeline & Alternatives */}
        <div className="space-y-6">
          <GuardianRecommendationCard evaluation={evaluation} />

          {activeGpsLocation && (
            <div className="card-surface space-y-3 p-4">
              <GPSStatusIndicator resolvedLocation={activeGpsLocation} />
            </div>
          )}

          <GuardianJourneyTimeline
            journey={activeJourneyForTimeline}
            nowMs={nowMs}
            walkToStopMinutes={preferences.walkToStopMinutes}
            walkFromDestMinutes={preferences.walkFromDestMinutes}
          />

          {/* Eligible Alternatives */}
          {evaluation.alternativeJourneys.length > 0 && (
            <section className="card-surface p-5">
              <h2 className="text-sm font-extrabold text-[#0F172A]">
                Suitable Alternatives ({evaluation.alternativeJourneys.length})
              </h2>
              <div className="mt-3 space-y-2.5">
                {evaluation.alternativeJourneys.map((alt) => (
                  <div
                    key={alt.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#0F172A]">
                        {alt.name} ({alt.registrationNumber})
                      </p>
                      <p className="mt-0.5 text-[#64748B]">
                        Leave {formatColomboTime(alt.recommendedDepartureMs)} •
                        Arrive {formatColomboTime(alt.estimatedFinalArrivalMs)} •
                        LKR {alt.estimatedFareLKR} • {alt.crowdLevel} crowd
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setKeptCurrentAck(false);
                        activateMonitoring(alt.id);
                      }}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      Monitor This Bus
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Ineligible Journeys (Transparent Rejection Reasons) */}
          {evaluation.ineligibleJourneys.length > 0 && (
            <section className="card-surface p-5">
              <h2 className="text-sm font-extrabold text-[#0F172A]">
                Excluded Options ({evaluation.ineligibleJourneys.length})
              </h2>
              <div className="mt-3 space-y-2">
                {evaluation.ineligibleJourneys.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-rose-200/70 bg-rose-50/40 p-3 text-xs"
                  >
                    <p className="font-bold text-[#0F172A]">
                      {item.name} ({item.registrationNumber}) — LKR{' '}
                      {item.estimatedFareLKR} • Est. Final{' '}
                      {formatColomboTime(item.estimatedFinalArrivalMs)}
                    </p>
                    <p className="mt-0.5 font-medium text-[#B91C1C]">
                      {item.ineligibilityReasons.join(' ')}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <p className="text-xs text-[#64748B]">
            Note: Arrival times, fares, and walking durations are demonstration
            estimates, not guaranteed schedules or measured walking routes.
          </p>
        </div>
      </div>
    </div>
  );
}
