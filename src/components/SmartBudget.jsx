import { Wallet } from 'lucide-react';

const BUDGET_PRESETS = [50, 100, 150, 200, 500];

export default function SmartBudget({
  enabled,
  maxBudgetLKR,
  budgetError,
  recommendedJourney,
  onToggle,
  onBudgetChange,
}) {
  return (
    <section className="card-surface p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Wallet className="h-4 w-4 text-[#059669]" aria-hidden="true" />
          <h2 className="text-sm font-extrabold text-[#0F172A]">Smart Budget</h2>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0F172A] cursor-pointer">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => onToggle(e.target.checked)}
            className="h-4 w-4 rounded accent-[#059669]"
          />
          <span>Limit Fare</span>
        </label>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {BUDGET_PRESETS.map((amount) => {
          const active = enabled && Number(maxBudgetLKR) === amount;
          return (
            <button
              key={amount}
              type="button"
              onClick={() => {
                onToggle(true);
                onBudgetChange(amount);
              }}
              className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#059669] text-white'
                  : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:bg-slate-100'
              }`}
            >
              Rs. {amount}
            </button>
          );
        })}
      </div>

      <div className="mt-3">
        <label
          htmlFor="jg-max-budget"
          className="block text-[11px] font-bold text-[#64748B] uppercase"
        >
          Maximum Fare (LKR)
        </label>
        <input
          id="jg-max-budget"
          type="number"
          min={0}
          disabled={!enabled}
          value={maxBudgetLKR}
          onChange={(e) => onBudgetChange(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm font-semibold text-[#0F172A] disabled:opacity-50"
        />
      </div>

      {budgetError && (
        <p role="alert" className="mt-2 text-xs font-semibold text-[#EF4444]">
          {budgetError}
        </p>
      )}

      {enabled && !budgetError && recommendedJourney && (
        <p className="mt-2.5 text-xs font-semibold text-[#047857]">
          Fare LKR {recommendedJourney.estimatedFareLKR} • Remaining budget: LKR{' '}
          {recommendedJourney.budgetRemainingLKR} (illustrative fare)
        </p>
      )}
    </section>
  );
}

