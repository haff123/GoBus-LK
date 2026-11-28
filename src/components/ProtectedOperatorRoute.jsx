import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getSupabaseClient } from '../lib/supabase';

export default function ProtectedOperatorRoute({ children }) {
  const { isCloudMode, user, loading } = useAuth();
  const [roleState, setRoleState] = useState({ checked: !isCloudMode, allowed: !isCloudMode });

  useEffect(() => {
    if (!isCloudMode || !user?.id) return undefined;
    const supabase = getSupabaseClient();
    if (!supabase) return undefined;

    let active = true;
    supabase
      .from('operator_roles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        setRoleState({
          checked: true,
          allowed: !error && Boolean(data?.role),
        });
      })
      .catch(() => {
        if (active) setRoleState({ checked: true, allowed: false });
      });

    return () => {
      active = false;
    };
  }, [isCloudMode, user?.id]);

  if (!isCloudMode) {
    return children;
  }

  if (loading || (user && !roleState.checked)) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center text-sm font-semibold text-[#64748B]">
        Verifying operator authorization...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/driver/login" replace />;
  }

  if (!roleState.allowed) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="card-surface p-8">
          <h1 className="text-xl font-extrabold text-[#0F172A]">
            Operator Access Restricted
          </h1>
          <p className="mt-2 text-sm text-[#64748B]">
            Your account does not have an assigned role in{' '}
            <code>operator_roles</code>.
          </p>
        </div>
      </div>
    );
  }

  return children;
}

