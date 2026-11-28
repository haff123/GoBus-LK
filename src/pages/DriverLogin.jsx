import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export default function DriverLogin() {
  const navigate = useNavigate();
  const { isCloudMode, isSupabaseConfigured, user, loading, signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isCloudMode) {
    return (
      <div className="animate-fade-in mx-auto max-w-md px-4 py-16">
        <div className="card-surface p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-[#F59E0B]" aria-hidden="true" />
          <h1 className="mt-4 text-2xl font-extrabold text-[#0F172A]">
            Local Demo Mode Active
          </h1>
          <p className="mt-2 text-sm text-[#64748B]">
            Driver authentication is disabled in Local Demo Mode. Changes affect
            only this browser.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link to="/driver" className="btn-primary">
              Open Local Driver Dashboard
            </Link>
            <Link to="/" className="btn-secondary">
              <ArrowLeft className="h-4 w-4" />
              Return to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!loading && user) {
    return <Navigate to="/driver" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setError('');
    setSubmitting(true);
    const res = await signIn(email, password);
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Unable to sign in.');
      return;
    }

    navigate('/driver', { replace: true });
  };

  return (
    <div className="animate-fade-in mx-auto max-w-md px-4 py-12 sm:py-16">
      <div className="card-surface p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <img
            src="/images/gobus-logo.svg"
            alt="GoBus LK Logo"
            className="h-11 w-11 rounded-xl shadow-sm"
          />
          <div>
            <h1 className="text-xl font-extrabold text-[#0F172A]">
              Driver Portal
            </h1>
            <p className="text-xs font-medium text-[#059669]">
              GoBus LK Cloud Authentication
            </p>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#64748B]">
          Sign in to manage your assigned buses and provide updated transportation
          information to passengers.
        </p>

        {!isSupabaseConfigured && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-[#F59E0B]/40 bg-amber-50 p-3 text-xs font-semibold text-amber-900"
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
            <span>
              Cloud configuration missing. Set <code>VITE_SUPABASE_URL</code> and{' '}
              <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> in <code>.env.local</code>.
            </span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-xl border border-[#EF4444]/30 bg-rose-50 p-3 text-xs font-semibold text-[#B91C1C]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-[#EF4444]" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="driver-email"
              className="block text-xs font-bold text-[#64748B] uppercase"
            >
              Email Address
            </label>
            <input
              id="driver-email"
              type="email"
              autoComplete="email"
              required
              disabled={!isSupabaseConfigured || submitting}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="driver@example.com"
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium text-[#0F172A] focus:border-[#059669] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="driver-password"
              className="block text-xs font-bold text-[#64748B] uppercase"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="driver-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                disabled={!isSupabaseConfigured || submitting}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2.5 pr-10 pl-3.5 text-sm font-medium text-[#0F172A] focus:border-[#059669] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={!isSupabaseConfigured || submitting}
            className="btn-primary w-full py-3 disabled:opacity-50"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-[#E2E8F0] pt-4 text-xs text-[#64748B]">
          <Link
            to="/"
            className="inline-flex items-center gap-1 font-semibold text-[#0F172A] hover:text-[#059669]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Home
          </Link>
          <span className="inline-flex items-center gap-1">
            <Lock className="h-3 w-3" aria-hidden="true" />
            Supabase Auth
          </span>
        </div>
      </div>
    </div>
  );
}

