import { MapPin, Zap } from "lucide-react";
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
      <div className="rounded-xl border border-dashed border-kb-ice bg-white/70 p-2.5 text-xs text-kb-graphite">
        No store availability found.
      </div>
    );
  }

  const outOfStock = bestQuote.qty_on_hand <= 0;
  const mainOut = quotes.find((q) => q.is_main)?.qty_on_hand === 0;

  return (
    <div
      className={`rounded-xl border border-kb-ice bg-gradient-to-br from-kb-ice/30 via-white to-kb-ice/15 p-3 shadow-xs ${
        outOfStock ? "opacity-65" : ""
      }`}
    >
      {showParallelBadge && quotes.length > 0 && (
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-kb-steel ring-1 ring-kb-ice">
            <Zap className="h-3 w-3 text-kb-orange" />
            #1 fastest of {quotes.length} stores checked in parallel
          </span>
          {mainOut && !bestQuote.is_main && (
            <span className="rounded-full bg-kb-orange/10 px-2 py-0.5 text-[10px] font-semibold text-kb-rust ring-1 ring-kb-orange/30">
              Main Shop: 0 left → Auto-routed
            </span>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-kb-navy">
          <MapPin className="h-3.5 w-3.5 text-kb-steel" />
          {bestQuote.is_main ? "Main Shop" : bestQuote.store_name}
        </span>
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            outOfStock
              ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
              : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
          }`}
        >
          {outOfStock ? "Out of stock" : `${bestQuote.qty_on_hand} in stock`}
        </span>
      </div>
      <div className="mt-1.5 flex items-baseline justify-between text-xs">
        <span className="text-sm font-extrabold text-kb-navy">
          ${bestQuote.total_cost.toFixed(2)}
        </span>
        <span className="font-semibold text-kb-steel">
          {bestQuote.eta_minutes === 0 ? "On shelf (0m)" : `${bestQuote.eta_minutes}m ETA`}
        </span>
      </div>
      <div className="mt-0.5 text-[11px] text-kb-graphite">
        Part ${bestQuote.unit_price.toFixed(2)} + Delivery ${bestQuote.delivery_fee.toFixed(2)}
      </div>
    </div>
  );
}
