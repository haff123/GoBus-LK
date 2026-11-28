import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, UserPlus } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { getSupabaseClient } from '../lib/supabase';

export default function PassengerRegister() {
  const { isCloudMode, isSupabaseConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  if (!isCloudMode) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="card-surface p-8">
          <h1 className="text-xl font-extrabold text-[#0F172A]">
            Local Demo Mode
          </h1>
          <p className="mt-2 text-sm text-[#64748B]">
            Registration is only used in Cloud Mode. Continue booking in Local Demo
            Mode without an account.
          </p>
          <Link to="/find-bus" className="btn-primary mt-5">
            Find Bus
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setError('');
    setSuccess('');
    setSubmitting(true);
    const { error: signUpErr } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    setSubmitting(false);

    if (signUpErr) {
      setError(signUpErr.message || 'Unable to register.');
      return;
    }
    setSuccess('Account created! Check your email to verify, then sign in.');
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card-surface p-6 sm:p-8">
        <h1 className="text-xl font-extrabold text-[#0F172A]">
          Create Passenger Account
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Register to reserve bus seats in Cloud Mode.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-[#B91C1C]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-[#047857]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="reg-email"
              className="block text-xs font-bold text-[#64748B] uppercase"
            >
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              required
              disabled={!isSupabaseConfigured || submitting}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="reg-pass"
              className="block text-xs font-bold text-[#64748B] uppercase"
            >
              Password (min 6 chars)
            </label>
            <input
              id="reg-pass"
              type="password"
              minLength={6}
              required
              disabled={!isSupabaseConfigured || submitting}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={!isSupabaseConfigured || submitting}
            className="btn-primary w-full py-3 disabled:opacity-50"
          >
            <UserPlus className="h-4 w-4" />
            <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#64748B]">
          Already registered?{' '}
          <Link to="/login" className="font-bold text-[#059669] underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

