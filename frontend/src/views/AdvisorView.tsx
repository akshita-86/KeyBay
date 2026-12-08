import { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  X,
} from "lucide-react";
import { updateAdvisorApproval } from "../api/client";
import type { ApprovalStatus, QueueItem } from "../types/keybay";
import { BrandBadge, RoTypeBadge } from "../components/StatusBadge";
import { StoreComparisonRow } from "../components/StoreComparisonRow";
import { formatSentDayAndTime } from "../utils/dateTime";

interface AdvisorViewProps {
  queue: QueueItem[];
}

export function AdvisorView({ queue }: AdvisorViewProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleApproval = async (
    item: QueueItem,
    status: ApprovalStatus,
    preferredSku?: string | null,
  ) => {
    setError(null);
    setUpdatingId(item.id);
    try {
      await updateAdvisorApproval(item.ro_id, item.id, status, preferredSku);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update approval.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
      <header className="flex items-center justify-between border-b border-slate-800 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-amber-500/20 p-1.5 text-amber-300">
            <ClipboardCheck className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-bold text-white">Service Advisor Screen</h2>
        </div>
        <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-300">
          {queue.length} active
        </span>
      </header>

      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2 text-xs text-rose-200">
          {error}
        </div>
      )}

      {queue.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-700 p-6 text-center text-xs text-slate-400">
          Waiting for Mechanic Tablet to submit a part request...
        </div>
      ) : (
        <div className="space-y-2 max-h-[640px] overflow-y-auto pr-1">
          {queue.map((item) => {
            const isBusy = updatingId === item.id;
            const isExpanded = expandedId === item.id;
            const { day, time } = formatSentDayAndTime(item.created_at);

            return (
              <article
                key={item.id}
                className={`rounded-lg border transition ${
                  isExpanded
                    ? "border-amber-400/60 bg-slate-950"
                    : "border-slate-800 bg-slate-950/70 hover:border-slate-700"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : item.id)}
                  className="flex w-full items-center gap-3 px-2.5 py-2 text-left text-xs"
                >
                  <div className="w-20 shrink-0 border-r border-slate-800 pr-2">
                    <div className="text-[11px] font-bold text-slate-200 leading-tight">
                      {time}
                    </div>
                    <div className="text-[10px] text-slate-400 leading-tight">{day}</div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-300">
                        {item.ro_number}
                      </span>
                      <span className="font-semibold text-white truncate">
                        {item.bay_number}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400 truncate">
                      {item.parsed_part_name.replace(/\s*\((OEM|Aftermarket)\)$/i, "")} (
                      {item.matched_sku})
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <RoTypeBadge roType={item.ro_type} />
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-slate-500" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="space-y-2.5 border-t border-slate-800/80 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-slate-400">
                      <span className="font-medium text-slate-200">{item.vehicle_display}</span>
                      <span>Advisor: {item.advisor_name}</span>
                    </div>

                    <StoreComparisonRow
                      quotes={item.store_quotes}
                      selectedStoreId={item.selected_store_id}
                    />

                    {item.brand_options.length > 1 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {item.brand_options.map((opt) => {
                          const bestQuote =
                            opt.store_quotes.find((q) => q.qty_on_hand > 0) ??
                            opt.store_quotes[0];
                          const isChosen = item.matched_sku === opt.sku;
                          return (
                            <button
                              key={opt.sku}
                              type="button"
                              disabled={isBusy || item.status === "ORDERED"}
                              onClick={() =>
                                handleApproval(item, item.customer_approval_status, opt.sku)
                              }
                              className={`rounded-md border p-2 text-left text-xs transition disabled:cursor-not-allowed disabled:opacity-60 ${
                                isChosen
                                  ? "border-emerald-500/70 bg-emerald-500/15 ring-1 ring-emerald-400/40"
                                  : "border-slate-800 bg-slate-900/70 hover:border-slate-600"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <BrandBadge brand={opt.part_brand_type} />
                                <span className="font-bold text-white">
                                  {bestQuote ? `$${bestQuote.total_cost.toFixed(2)}` : "—"}
                                </span>
                              </div>
                              <div className="mt-1 truncate text-[11px] text-slate-300">
                                {opt.sku}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                {bestQuote
                                  ? bestQuote.eta_minutes === 0
                                    ? "In-house (0m ETA)"
                                    : `${bestQuote.eta_minutes}m courier ETA`
                                  : "No quote"}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-slate-800 pt-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleApproval(item, "APPROVED", item.matched_sku)}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                          item.customer_approval_status === "APPROVED"
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-800 text-emerald-300 hover:bg-emerald-600/30"
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleApproval(item, "PENDING")}
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition ${
                          item.customer_approval_status === "PENDING"
                            ? "bg-slate-600 text-white"
                            : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        Pending
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleApproval(item, "DECLINED")}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                          item.customer_approval_status === "DECLINED"
                            ? "bg-rose-600 text-white"
                            : "bg-slate-800 text-rose-300 hover:bg-rose-600/30"
                        }`}
                      >
                        <X className="h-3.5 w-3.5" />
                        Decline
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
