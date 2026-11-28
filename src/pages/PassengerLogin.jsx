import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, LogIn, ShieldAlert } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export default function PassengerLogin() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/my-bookings';

  const { isCloudMode, isSupabaseConfigured, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isCloudMode) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="card-surface p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-[#F59E0B]" />
          <h1 className="mt-4 text-2xl font-extrabold text-[#0F172A]">
            Local Demo Mode
          </h1>
          <p className="mt-2 text-sm text-[#64748B]">
            Passenger login is optional in Local Demo Mode. You can book demo seats
            and view demo tickets directly.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Link to="/my-bookings" className="btn-primary">
              Go to My Bookings
            </Link>
            <Link to="/find-bus" className="btn-secondary">
              <ArrowLeft className="h-4 w-4" />
              Find Bus
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await signIn(email, password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Invalid credentials.');
      return;
    }
    navigate(redirect, { replace: true });
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card-surface p-6 sm:p-8">
        <h1 className="text-xl font-extrabold text-[#0F172A]">Passenger Sign In</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Sign in to reserve seats and access your digital QR tickets.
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="pax-email"
              className="block text-xs font-bold text-[#64748B] uppercase"
            >
              Email
            </label>
            <input
              id="pax-email"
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
              htmlFor="pax-pass"
              className="block text-xs font-bold text-[#64748B] uppercase"
            >
              Password
            </label>
            <input
              id="pax-pass"
              type="password"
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
            <LogIn className="h-4 w-4" />
            <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#64748B]">
          Need an account?{' '}
          <Link to="/register" className="font-bold text-[#059669] underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}

