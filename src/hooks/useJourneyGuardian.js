import { useCallback, useEffect, useMemo, useState } from 'react';
import { useBus } from './useBus';
import {
  clearGuardianPreferences,
  createDefaultGuardianPreferences,
  loadGuardianPreferences,
  saveGuardianPreferences,
} from '../services/journeyGuardianStorage';
import {
  evaluateJourneyGuardian,
  parseColomboDeadlineMs,
} from '../utils/journeyGuardian';

export function useJourneyGuardian(initialOverrides = null) {
  const { buses } = useBus();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [dismissedAlertIds, setDismissedAlertIds] = useState([]);

  const [initialState] = useState(() => loadGuardianPreferences());
  const [preferences, setPreferences] = useState(() => ({
    ...initialState.preferences,
    ...(initialOverrides || {}),
  }));
  const [storageWarning, setStorageWarning] = useState(initialState.warning || '');

  // Refresh every 30 seconds for live departure & deadline countdowns
  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const updatePreferences = useCallback((patch) => {
    setPreferences((prev) => {
      const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
      const res = saveGuardianPreferences(next);
      setStorageWarning(res.warning || '');
      return next;
    });
  }, []);

  const activateMonitoring = useCallback(
    (busId) => {
      if (!busId) return;
      updatePreferences({
        isMonitoring: true,
        monitoredBusId: busId,
        monitoringActivatedAt: Date.now(),
      });
    },
    [updatePreferences]
  );

  const stopMonitoring = useCallback(() => {
    updatePreferences({
      isMonitoring: false,
    });
  }, [updatePreferences]);

  const confirmAlternative = useCallback(
    (alternativeBusId) => {
      if (!alternativeBusId) return;
      updatePreferences({
        isMonitoring: true,
        monitoredBusId: alternativeBusId,
        monitoringActivatedAt: Date.now(),
      });
    },
    [updatePreferences]
  );

  const resetPreferences = useCallback(() => {
    clearGuardianPreferences();
    const fresh = createDefaultGuardianPreferences(Date.now());
    setPreferences(fresh);
    setDismissedAlertIds([]);
    setStorageWarning('');
  }, []);

  const dismissAlert = useCallback((alertId) => {
    setDismissedAlertIds((prev) =>
      prev.includes(alertId) ? prev : [...prev, alertId]
    );
  }, []);

  const deadlineMs = useMemo(
    () =>
      parseColomboDeadlineMs(preferences.deadlineDate, preferences.deadlineTime),
    [preferences.deadlineDate, preferences.deadlineTime]
  );

  const activityStartMs = useMemo(
    () =>
      parseColomboDeadlineMs(preferences.activityDate, preferences.activityTime),
    [preferences.activityDate, preferences.activityTime]
  );

  const evaluation = useMemo(
    () =>
      evaluateJourneyGuardian({
        buses,
        fromStopId: preferences.fromStopId,
        toStopId: preferences.toStopId,
        nowMs,
        walkToStopMinutes: preferences.walkToStopMinutes,
        walkFromDestMinutes: preferences.walkFromDestMinutes,
        safetyBufferMinutes: preferences.safetyBufferMinutes,
        arriveBeforeEnabled: preferences.arriveBeforeEnabled,
        deadlineMs,
        studentMode: preferences.studentMode,
        activityStartMs,
        earlyArrivalMarginMinutes: preferences.earlyArrivalMarginMinutes,
        budgetEnabled: preferences.budgetEnabled,
        maxBudgetLKR: preferences.maxBudgetLKR,
        preference: preferences.preference,
        monitoredBusId: preferences.monitoredBusId,
        isMonitoring: preferences.isMonitoring,
      }),
    [buses, preferences, nowMs, deadlineMs, activityStartMs]
  );

  const visibleAlerts = useMemo(
    () => evaluation.alerts.filter((a) => !dismissedAlertIds.includes(a.id)),
    [evaluation.alerts, dismissedAlertIds]
  );

  return {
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
  };
}

