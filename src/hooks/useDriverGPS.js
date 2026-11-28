import { useCallback, useEffect, useRef, useState } from 'react';
import { getSupabaseClient } from '../lib/supabase';
import {
  isGeolocationSupported,
  isSecureGeolocationContext,
  startGeolocationWatch,
  stopGeolocationWatch,
} from '../services/geolocationService';
import {
  publishLocation,
  startSharingSession,
  stopSharingSession,
} from '../services/gpsRepository';
import { shouldUploadGpsReading } from '../utils/gpsValidation';
import { classifyGpsAccuracy } from '../utils/locationFreshness';

export function useDriverGPS({
  isCloudMode,
  user,
  selectedBus,
  isOfflineReadOnly,
}) {
  const [gpsStatus, setGpsStatus] = useState('GPS Sharing Off');
  const [isSharing, setIsSharing] = useState(false);
  const [latestReading, setLatestReading] = useState(null);
  const [lastUploadedAt, setLastUploadedAt] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  const watchIdRef = useRef(null);
  const sessionRef = useRef(null); // { sessionId, tripId }
  const lastUploadedRef = useRef(null);
  const uploadingRef = useRef(false);

  const cleanupWatcherOnly = useCallback(() => {
    if (watchIdRef.current !== null) {
      stopGeolocationWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    sessionRef.current = null;
    lastUploadedRef.current = null;
    uploadingRef.current = false;
    setIsSharing(false);
  }, []);

  const stopSharing = useCallback(
    async (nextStatus = 'GPS Sharing Off') => {
      const currentSession = sessionRef.current;
      cleanupWatcherOnly();
      setGpsStatus(nextStatus);

      const supabase = getSupabaseClient();
      if (supabase && currentSession?.tripId) {
        await stopSharingSession(supabase, currentSession);
      }
    },
    [cleanupWatcherOnly]
  );

  // Stop sharing automatically if user signs out, bus changes, or trip ends
  useEffect(() => {
    const activeSession = sessionRef.current;
    if (!activeSession) return;

    if (
      !isCloudMode ||
      !user ||
      !selectedBus ||
      selectedBus.id !== activeSession.tripId ||
      selectedBus.status !== 'Active'
    ) {
      cleanupWatcherOnly();
      const supabase = getSupabaseClient();
      if (supabase && activeSession.tripId) {
        stopSharingSession(supabase, activeSession);
      }
    }
  }, [isCloudMode, user, selectedBus, cleanupWatcherOnly]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      const currentSession = sessionRef.current;
      cleanupWatcherOnly();
      const supabase = getSupabaseClient();
      if (supabase && currentSession?.tripId) {
        stopSharingSession(supabase, currentSession);
      }
    };
  }, [cleanupWatcherOnly]);

  const startSharing = useCallback(async () => {
    setErrorMessage('');

    if (!isCloudMode || !user) {
      setErrorMessage('GPS sharing requires authenticated Cloud Mode.');
      return { ok: false };
    }
    if (isOfflineReadOnly) {
      setGpsStatus('Connection Interrupted');
      setErrorMessage('Cloud connection is unavailable. Cannot start GPS sharing.');
      return { ok: false };
    }
    if (!selectedBus || selectedBus.status !== 'Active') {
      setErrorMessage('Start the journey (Active status) before enabling GPS sharing.');
      return { ok: false };
    }
    if (!isGeolocationSupported()) {
      setGpsStatus('GPS Unavailable');
      setErrorMessage('Browser geolocation is not supported on this device.');
      return { ok: false };
    }
    if (!isSecureGeolocationContext()) {
      setGpsStatus('GPS Unavailable');
      setErrorMessage('Browser geolocation requires HTTPS or localhost.');
      return { ok: false };
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      setGpsStatus('GPS Unavailable');
      setErrorMessage('Supabase client is not configured.');
      return { ok: false };
    }

    setGpsStatus('Requesting Permission');
    const sessionRes = await startSharingSession(supabase, selectedBus.id);
    if (!sessionRes.ok) {
      setGpsStatus('GPS Unavailable');
      setErrorMessage(sessionRes.error);
      return { ok: false };
    }

    const activeSession = {
      sessionId: sessionRes.sessionId,
      tripId: selectedBus.id,
    };
    sessionRef.current = activeSession;
    lastUploadedRef.current = null;
    setIsSharing(true);
    setGpsStatus('Waiting for Location');

    const watchRes = startGeolocationWatch(
      async (reading) => {
        // Ignore late callbacks if sharing stopped or session superseded
        if (
          !sessionRef.current ||
          sessionRef.current.sessionId !== activeSession.sessionId
        ) {
          return;
        }

        setLatestReading(reading);
        const acc = classifyGpsAccuracy(reading.accuracyMeters);
        if (acc.category === 'Poor') {
          setGpsStatus('Poor Location Accuracy');
        }

        const nowMs = Date.now();
        const decision = shouldUploadGpsReading({
          lastUploaded: lastUploadedRef.current,
          candidate: reading,
          nowMs,
        });

        if (!decision.shouldUpload || uploadingRef.current) {
          return;
        }

        uploadingRef.current = true;
        setGpsStatus('Synchronizing');

        const uploadRes = await publishLocation(supabase, {
          tripId: activeSession.tripId,
          sessionId: activeSession.sessionId,
          reading,
        });

        uploadingRef.current = false;

        // Re-check session validity after async await
        if (
          !sessionRef.current ||
          sessionRef.current.sessionId !== activeSession.sessionId
        ) {
          return;
        }

        if (!uploadRes.ok) {
          if (uploadRes.expired) {
            cleanupWatcherOnly();
            setGpsStatus('GPS Sharing Expired');
            setErrorMessage('GPS sharing session expired. Press Start GPS Sharing to resume.');
          } else if (uploadRes.networkError) {
            setGpsStatus('Connection Interrupted');
            setErrorMessage(uploadRes.error);
          } else if (!uploadRes.rateLimited) {
            setErrorMessage(uploadRes.error);
          }
          return;
        }

        lastUploadedRef.current = {
          latitude: reading.latitude,
          longitude: reading.longitude,
          capturedAt: reading.capturedAt,
          uploadedAt: Date.now(),
        };
        setLastUploadedAt(Date.now());
        setErrorMessage('');
        setGpsStatus(
          acc.category === 'Poor' ? 'Poor Location Accuracy' : 'GPS Sharing Active'
        );
      },
      (geoErr) => {
        if (!sessionRef.current) return;
        setErrorMessage(geoErr.message);
        if (geoErr.code === 'PERMISSION_DENIED') {
          stopSharing('Permission Denied');
        } else {
          setGpsStatus('GPS Unavailable');
        }
      }
    );

    if (!watchRes.ok) {
      await stopSharing('GPS Unavailable');
      setErrorMessage(watchRes.error);
      return { ok: false };
    }

    watchIdRef.current = watchRes.watchId;
    return { ok: true };
  }, [isCloudMode, user, isOfflineReadOnly, selectedBus, cleanupWatcherOnly, stopSharing]);

  return {
    gpsStatus,
    isSharing,
    latestReading,
    lastUploadedAt,
    errorMessage,
    startSharing,
    stopSharing,
  };
}

