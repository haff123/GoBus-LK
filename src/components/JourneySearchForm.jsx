import { useState } from 'react';
import { ArrowLeftRight, MapPin, Navigation, Search, AlertCircle } from 'lucide-react';
import { LOCATIONS } from '../data/busData';

export default function JourneySearchForm({
  from,
  to,
  onFromChange,
  onToChange,
  onSearch,
  variant = 'hero',
}) {
  const [error, setError] = useState('');

  const handleSwap = () => {
    setError('');
    const prevFrom = from;
    onFromChange(to);
    onToChange(prevFrom);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!from || !to) {
      setError('Please select both a starting point and a destination.');
      return;
    }
    if (from === to) {
      setError('Starting point and destination cannot be the same.');
      return;
    }
    setError('');
    onSearch(from, to);
  };

  const isHero = variant === 'hero';

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-2xl transition-all ${
        isHero
          ? 'bg-white p-5 shadow-2xl shadow-slate-950/30 ring-1 ring-slate-200/80 sm:p-6'
          : 'bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6'
      }`}
    >
      <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-[1fr_auto_1fr_auto]">
        {/* Starting Point */}
        <div>
          <label
            htmlFor={`from-${variant}`}
            className="mb-1.5 flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-600 uppercase"
          >
            <MapPin className="h-3.5 w-3.5 text-emerald-600" />
            Starting Point
          </label>
          <select
            id={`from-${variant}`}
            value={from}
            onChange={(e) => {
              setError('');
              onFromChange(e.target.value);
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-semibold text-slate-900 transition-colors focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none cursor-pointer"
          >
            <option value="">Select starting point</option>
            {LOCATIONS.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name} — {loc.subtitle}
              </option>
            ))}
          </select>
        </div>

        {/* Swap Button */}
        <div className="flex justify-center md:pb-0.5">
          <button
            type="button"
            onClick={handleSwap}
            title="Swap starting point and destination"
            aria-label="Swap starting point and destination"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition-all hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-700 active:scale-95 cursor-pointer"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>
        </div>

        {/* Destination */}
        <div>
          <label
            htmlFor={`to-${variant}`}
            className="mb-1.5 flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-600 uppercase"
          >
            <Navigation className="h-3.5 w-3.5 text-slate-800" />
            Destination
          </label>
          <select
            id={`to-${variant}`}
            value={to}
            onChange={(e) => {
              setError('');
              onToChange(e.target.value);
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-semibold text-slate-900 transition-colors focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none cursor-pointer"
          >
            <option value="">Select destination</option>
            {LOCATIONS.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name} — {loc.subtitle}
              </option>
            ))}
          </select>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          className="inline-flex h-[46px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition-all duration-200 hover:bg-emerald-500 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
        >
          <Search className="h-4 w-4" />
          <span>Find My Bus</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-center gap-2 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </form>
  );
}

