const STATUS_STYLES = {
  'Demo Success': 'bg-emerald-50 text-[#047857] border-emerald-200',
  Paid: 'bg-emerald-100 text-[#047857] border-emerald-300',
  Unpaid: 'bg-amber-50 text-amber-800 border-amber-200',
  Pending: 'bg-slate-100 text-[#0F172A] border-slate-200',
  Failed: 'bg-rose-50 text-[#B91C1C] border-rose-200',
  Cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function PaymentStatus({ status = 'Unpaid' }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.Pending;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-extrabold ${style}`}
    >
      {status}
    </span>
  );
}

