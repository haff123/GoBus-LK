export default function MapLegend() {
  return (
    <div className="card-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold tracking-wide text-[#64748B] uppercase">
          Map Legend
        </p>
        <span className="text-[11px] font-medium text-[#64748B]">
          Illustrative stop-to-stop connections (not road routing)
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-[#0F172A]">
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-[#059669] ring-2 ring-emerald-200" />
          On-Time Bus
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-[#F59E0B] ring-2 ring-amber-200" />
          Delayed Bus
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-[#2563EB] ring-2 ring-blue-200" />
          Selected Bus
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-[#0F172A] ring-2 ring-slate-300" />
          Bus Stop (Approx.)
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-0.5 w-5 bg-[#64748B]" />
          Completed Segment
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-0.5 w-5 bg-[#2563EB]" />
          Remaining Segment
        </span>
      </div>
    </div>
  );
}

