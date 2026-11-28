import { useCallback, useEffect, useState } from 'react';
import { AuthContext } from './authContextValue';
import {
  getSupabaseClient,
  getSupabaseConfig,
  getTransitMode,
} from '../lib/supabase';

export function AuthProvider({ children }) {
  const mode = getTransitMode();
  const isCloudMode = mode === 'cloud';
  const { isConfigured } = getSupabaseConfig();
  const supabase = isCloudMode && isConfigured ? getSupabaseClient() : null;

  const [session, setSession] = useState(null);
  const [assignedBusIds, setAssignedBusIds] = useState([]);
  const [assignmentError, setAssignmentError] = useState('');
  const [loading, setLoading] = useState(Boolean(supabase));

  const fetchAssignments = useCallback(
    async (userId) => {
      if (!supabase || !userId) {
        setAssignedBusIds([]);
        setAssignmentError('');
        return [];
      }
      try {
        const { data, error } = await supabase
          .from('driver_assignments')
          .select('bus_id')
          .eq('driver_id', userId);

        if (error) {
          setAssignedBusIds([]);
          setAssignmentError('Unable to load driver bus assignments.');
          return [];
        }
        const ids = Array.isArray(data) ? data.map((row) => row.bus_id) : [];
        setAssignedBusIds(ids);
        setAssignmentError('');
        return ids;
      } catch {
        setAssignedBusIds([]);
        setAssignmentError('Network error while verifying driver assignments.');
        return [];
      }
    },
    [supabase]
  );

  useEffect(() => {
    if (!supabase) return undefined;

    let mounted = true;

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!mounted) return;
        const currentSession = data?.session || null;
        setSession(currentSession);
        if (currentSession?.user?.id) {
          await fetchAssignments(currentSession.user.id);
        }
        if (mounted) setLoading(false);
      })
      .catch(() => {
        if (mounted) {
          setSession(null);
          setAssignedBusIds([]);
          setLoading(false);
        }
      });

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (_event, nextSession) => {
        if (!mounted) return;
        setSession(nextSession);
        if (nextSession?.user?.id) {
          await fetchAssignments(nextSession.user.id);
        } else {
          setAssignedBusIds([]);
          setAssignmentError('');
        }
      }
    );

    return () => {
      mounted = false;
      authListener?.subscription?.unsubscribe();
    };
  }, [supabase, fetchAssignments]);

  const signIn = useCallback(
    async (email, password) => {
      if (!supabase) {
        return {
          ok: false,
          error: 'Cloud authentication is not configured for this environment.',
        };
      }
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: (email || '').trim(),
          password: password || '',
        });

        if (error) {
          return {
            ok: false,
            error: error.message || 'Invalid email or password.',
          };
        }

        const userId = data?.user?.id;
        if (userId) {
          await fetchAssignments(userId);
        }
        return { ok: true, user: data?.user || null };
      } catch {
        return {
          ok: false,
          error: 'Unable to reach authentication service. Check your connection.',
        };
      }
    },
    [supabase, fetchAssignments]
  );

  const signOut = useCallback(async () => {
    if (!supabase) return { ok: true };
    try {
      await supabase.auth.signOut();
      setSession(null);
      setAssignedBusIds([]);
      setAssignmentError('');
      return { ok: true };
    } catch {
      return { ok: false, error: 'Failed to sign out cleanly.' };
    }
  }, [supabase]);

  const value = {
    isCloudMode,
    isSupabaseConfigured: isConfigured,
    session,
    user: session?.user || null,
    assignedBusIds,
    assignmentError,
    loading,
    signIn,
    signOut,
    refreshAssignments: () => fetchAssignments(session?.user?.id),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

