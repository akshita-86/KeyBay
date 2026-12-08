import { Clock, MapPin, Zap } from "lucide-react";
import type { StoreQuote } from "../types/keybay";

interface StoreComparisonRowProps {
  quotes: StoreQuote[];
  selectedStoreId: number | null;
  showParallelBadge?: boolean;
}

export function StoreComparisonRow({
  quotes,
  selectedStoreId,
  showParallelBadge = false,
}: StoreComparisonRowProps) {
  const bestQuote =
    quotes.find((q) => q.store_id === selectedStoreId) ??
    quotes.find((q) => q.qty_on_hand > 0) ??
    quotes[0];

  if (!bestQuote) {
    return (
      <div className="rounded-xl border border-dashed border-slate-700 bg-[#0D131B] p-3 text-xs text-slate-400">
        No store availability found.
      </div>
    );
  }

  const outOfStock = bestQuote.qty_on_hand <= 0;
  const mainOut = quotes.find((q) => q.is_main)?.qty_on_hand === 0;

  return (
    <div
      className={`rounded-xl border border-slate-700/80 bg-[#0D141E] p-3.5 shadow-sm ${
        outOfStock ? "opacity-75" : ""
      }`}
    >
      {showParallelBadge && quotes.length > 0 && (
        <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-300 ring-1 ring-inset ring-sky-400/30">
            <Zap className="h-3 w-3 text-kb-orange" />
            #1 fastest of {quotes.length} stores checked in parallel
          </span>
          {mainOut && !bestQuote.is_main && (
            <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300 ring-1 ring-inset ring-amber-400/30">
              Main Shop: 0 left → Auto-routed
            </span>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-100">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/30">
            <MapPin className="h-3.5 w-3.5" />
          </span>
          {bestQuote.is_main ? "Main Shop" : bestQuote.store_name}
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
            outOfStock
              ? "bg-rose-500/15 text-rose-300 ring-rose-400/30"
              : "bg-emerald-500/15 text-emerald-300 ring-emerald-400/30"
          }`}
        >
          {outOfStock ? "Out of stock" : `${bestQuote.qty_on_hand} in stock`}
        </span>
      </div>

      <div className="mt-2.5 flex items-baseline justify-between border-t border-slate-800 pt-2.5">
        <div>
          <span className="text-lg font-extrabold tracking-tight text-white tabular-nums">
            ${bestQuote.total_cost.toFixed(2)}
          </span>
          <span className="ml-2 text-[11px] text-slate-400 tabular-nums">
            (${bestQuote.unit_price.toFixed(2)} + ${bestQuote.delivery_fee.toFixed(2)} del.)
          </span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-800/90 px-2 py-1 text-[11px] font-semibold text-slate-200 ring-1 ring-slate-700 tabular-nums">
          <Clock className="h-3 w-3 text-sky-400" />
          {bestQuote.eta_minutes === 0 ? "On shelf (0m)" : `${bestQuote.eta_minutes}m ETA`}
        </span>
      </div>

      {quotes.length > 1 && (
        <div className="mt-2.5 grid grid-cols-3 gap-1.5 border-t border-slate-800 pt-2.5">
          {quotes.map((q) => {
            const isSelected = q.store_id === bestQuote.store_id;
            return (
              <div
                key={q.store_id}
                className={`rounded-lg border px-2 py-1.5 text-[10px] tabular-nums ${
                  isSelected
                    ? "border-sky-400/45 bg-sky-500/10 text-slate-100"
                    : "border-slate-800 bg-[#141D29] text-slate-400"
                }`}
              >
                <div className="truncate font-bold">
                  {q.is_main ? "Main" : q.store_code}
                </div>
                <div className="mt-0.5 flex items-center justify-between">
                  <span className="font-semibold text-slate-200">
                    {q.qty_on_hand > 0 ? `$${q.total_cost.toFixed(0)}` : "0 qty"}
                  </span>
                  <span className="text-[9px] text-slate-400">
                    {q.eta_minutes}m
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
