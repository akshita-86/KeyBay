import type { StoreQuote } from "../types/keybay";

interface StoreComparisonRowProps {
  quotes: StoreQuote[];
  selectedStoreId: number | null;
  onSelectStore?: (storeId: number) => void;
  disabled?: boolean;
}

export function StoreComparisonRow({
  quotes,
  selectedStoreId,
}: StoreComparisonRowProps) {
  const bestQuote =
    quotes.find((q) => q.store_id === selectedStoreId) ??
    quotes.find((q) => q.qty_on_hand > 0) ??
    quotes[0];

  if (!bestQuote) {
    return (
      <div className="rounded-lg border border-dashed border-slate-700 p-2 text-xs text-slate-400">
        No store availability found.
      </div>
    );
  }

  const outOfStock = bestQuote.qty_on_hand <= 0;

  return (
    <div
      className={`rounded-lg border border-indigo-400/70 bg-indigo-500/10 p-2.5 ring-1 ring-indigo-400/30 ${
        outOfStock ? "opacity-65" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-white">
          {bestQuote.is_main ? "Main Shop" : bestQuote.store_name}
        </span>
        <span
          className={`text-[11px] font-bold ${
            outOfStock ? "text-rose-400" : "text-emerald-400"
          }`}
        >
          {outOfStock ? "Out of stock" : `${bestQuote.qty_on_hand} in stock`}
        </span>
      </div>
      <div className="mt-1 flex items-baseline justify-between text-xs">
        <span className="font-bold text-white">${bestQuote.total_cost.toFixed(2)}</span>
        <span className="text-slate-300">
          {bestQuote.eta_minutes === 0 ? "On shelf (0m)" : `${bestQuote.eta_minutes}m ETA`}
        </span>
      </div>
      <div className="mt-0.5 text-[10px] text-slate-400">
        Part ${bestQuote.unit_price.toFixed(2)} + Delivery ${bestQuote.delivery_fee.toFixed(2)}
      </div>
    </div>
  );
}
