import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeftRight, MapPin, Navigation, Search } from 'lucide-react';
import { useBus } from '../hooks/useBus';

export default function SearchForm({
  initialFrom = 'kalmunai',
  initialTo = 'oluvil',
  variant = 'hero',
}) {
  const navigate = useNavigate();
  const { stops } = useBus();

  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [error, setError] = useState('');

  const handleSwap = () => {
    setError('');
    setFrom(to);
    setTo(from);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!from) {
      setError('Please select a starting location.');
      return;
    }
    if (!to) {
      setError('Please select a destination.');
      return;
    }
    if (from === to) {
      setError('Starting location and destination cannot be the same.');
      return;
    }
    setError('');
    navigate(`/find-bus?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
  };

  const isHero = variant === 'hero';

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-2xl bg-white p-5 sm:p-6 ${
        isHero
          ? 'shadow-2xl shadow-slate-950/30 ring-1 ring-[#E2E8F0]'
          : 'card-surface'
      }`}
    >
      <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-[1fr_auto_1fr_auto]">
        {/* Starting Location */}
        <div>
          <label
            htmlFor={`from-${variant}`}
            className="mb-1.5 flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#64748B] uppercase"
          >
            <MapPin className="h-3.5 w-3.5 text-[#059669]" />
            Starting Location
          </label>
          <select
            id={`from-${variant}`}
            value={from}
            onChange={(e) => {
              setError('');
              setFrom(e.target.value);
            }}
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-3 text-sm font-semibold text-[#0F172A] transition-colors focus:border-[#059669] focus:bg-white focus:outline-none cursor-pointer"
          >
            <option value="">Select starting location</option>
            {stops.map((stop) => (
              <option key={stop.id} value={stop.id}>
                {stop.name}
              </option>
            ))}
          </select>
        </div>

        {/* Swap Button */}
        <div className="flex justify-center md:pb-0.5">
          <button
            type="button"
            onClick={handleSwap}
            title="Swap starting location and destination"
            aria-label="Swap starting location and destination"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] transition-colors hover:border-[#059669] hover:bg-emerald-50 hover:text-[#059669] cursor-pointer"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>
        </div>

        {/* Destination */}
        <div>
          <label
            htmlFor={`to-${variant}`}
            className="mb-1.5 flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#64748B] uppercase"
          >
            <Navigation className="h-3.5 w-3.5 text-[#0F172A]" />
            Destination
          </label>
          <select
            id={`to-${variant}`}
            value={to}
            onChange={(e) => {
              setError('');
              setTo(e.target.value);
            }}
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-3 text-sm font-semibold text-[#0F172A] transition-colors focus:border-[#059669] focus:bg-white focus:outline-none cursor-pointer"
          >
            <option value="">Select destination</option>
            {stops.map((stop) => (
              <option key={stop.id} value={stop.id}>
                {stop.name}
              </option>
            ))}
          </select>
        </div>

        {/* Submit Button */}
        <button type="submit" className="btn-primary h-[46px] px-6">
          <Search className="h-4 w-4" />
          <span>Find My Bus</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-center gap-2 rounded-xl border border-[#EF4444]/30 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-[#EF4444]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </form>
  );
}
