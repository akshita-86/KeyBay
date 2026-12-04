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
  onSelectStore,
  disabled = false,
}: StoreComparisonRowProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
      {quotes.map((quote) => {
        const isSelected = quote.store_id === selectedStoreId;
        const outOfStock = quote.qty_on_hand <= 0;

        return (
          <button
            key={quote.store_id}
            type="button"
            disabled={disabled || !onSelectStore}
            onClick={() => onSelectStore?.(quote.store_id)}
            className={`text-left rounded-lg border p-2 transition ${
              isSelected
                ? "border-indigo-400 bg-indigo-500/15 ring-1 ring-indigo-400/40"
                : "border-slate-700/80 bg-slate-900/70 hover:border-slate-500"
            } ${outOfStock ? "opacity-55" : ""} ${
              !onSelectStore ? "cursor-default" : "cursor-pointer"
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-semibold text-slate-200 truncate">
                {quote.is_main ? "Main Shop" : quote.store_name.replace(" Sister Store", "")}
              </span>
              <span
                className={`text-[11px] font-bold ${
                  outOfStock ? "text-rose-400" : "text-emerald-400"
                }`}
              >
                {outOfStock ? "0 left" : `${quote.qty_on_hand} in stock`}
              </span>
            </div>
            <div className="mt-1 flex items-baseline justify-between text-xs">
              <span className="font-bold text-white">${quote.total_cost.toFixed(2)}</span>
              <span className="text-slate-400">
                {quote.eta_minutes === 0 ? "On shelf" : `${quote.eta_minutes}m ETA`}
              </span>
            </div>
            <div className="mt-0.5 text-[10px] text-slate-400">
              Part ${quote.unit_price.toFixed(2)} + Del ${quote.delivery_fee.toFixed(2)}
            </div>
          </button>
        );
      })}
    </div>
  );
}
