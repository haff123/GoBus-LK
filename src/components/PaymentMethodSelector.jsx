import { Building2, CreditCard, QrCode, Wallet } from 'lucide-react';

const OPTIONS = [
  {
    id: 'Demo Card',
    title: 'Credit or Debit Card (Demo)',
    subtitle: 'Fixed Visa / Mastercard test card simulation — no real card input',
    badge: 'Demo Only',
    icon: CreditCard,
  },
  {
    id: 'Demo QR',
    title: 'QR Payment (Demo)',
    subtitle: 'Simulated LankaQR-style demonstration scan',
    badge: 'Demo Only',
    icon: QrCode,
  },
  {
    id: 'Demo Bank Transfer',
    title: 'Bank Transfer (Demo)',
    subtitle: 'Fictional demonstration bank details — do not send real funds',
    badge: 'Demo Only',
    icon: Building2,
  },
  {
    id: 'Pay on Boarding',
    title: 'Pay on Boarding',
    subtitle: 'Reserve seats now and pay cash to the conductor/driver when boarding',
    badge: 'Recommended',
    icon: Wallet,
  },
];

export default function PaymentMethodSelector({ selectedMethod, onSelect }) {
  return (
    <div className="space-y-3" role="radiogroup" aria-label="Select payment method">
      {OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = selectedMethod === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onSelect(opt.id)}
            className={`flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
              active
                ? 'border-[#059669] bg-emerald-50/70 ring-1 ring-[#059669]'
                : 'border-[#E2E8F0] bg-white hover:border-emerald-300'
            }`}
          >
            <div
              className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                active ? 'bg-[#059669] text-white' : 'bg-[#F8FAFC] text-[#0F172A]'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-extrabold text-[#0F172A]">{opt.title}</p>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                    opt.id === 'Pay on Boarding'
                      ? 'bg-emerald-100 text-[#047857]'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {opt.badge}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#64748B]">{opt.subtitle}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

