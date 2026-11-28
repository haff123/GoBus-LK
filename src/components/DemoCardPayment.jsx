import { CreditCard, ShieldCheck } from 'lucide-react';

export default function DemoCardPayment({ cardholderName = 'Demo Passenger', amount = 0 }) {
  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-[#0F172A]">
          Fixed Sandbox Test Card (No Real Card Required)
        </span>
        <div className="flex items-center gap-1.5">
          <span className="rounded bg-[#0F172A] px-2 py-0.5 text-[10px] font-extrabold text-white">
            VISA
          </span>
          <span className="rounded bg-amber-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
            Mastercard
          </span>
        </div>
      </div>

      {/* Illustrative Test Card */}
      <div className="rounded-2xl bg-gradient-to-br from-[#0F172A] to-[#047857] p-5 text-white shadow-sm">
        <div className="flex items-center justify-between">
          <CreditCard className="h-6 w-6 text-emerald-300" aria-hidden="true" />
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold">
            TEST SANDBOX CARD
          </span>
        </div>
        <p className="mt-5 font-mono text-base tracking-widest">
          4242 •••• •••• 4242
        </p>
        <div className="mt-4 flex items-end justify-between text-xs">
          <div>
            <p className="text-[10px] text-emerald-200 uppercase">Cardholder</p>
            <p className="font-bold">{cardholderName || 'Demo Passenger'}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-emerald-200 uppercase">Expires / CVV</p>
            <p className="font-mono font-bold">12/28 • •••</p>
          </div>
        </div>
      </div>

      <p className="flex items-start gap-2 text-[11px] text-[#64748B]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
        <span>
          For security, GoBus LK never collects or stores real card numbers or CVV codes.
          Confirming will simulate a <strong>LKR {amount}</strong> demo authorization.
        </span>
      </p>
    </div>
  );
}

