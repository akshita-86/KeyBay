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
import type { ApprovalStatus, QueueItem, SystemTraceEvent } from "../types/keybay";
import { BrandBadge, RoTypeBadge } from "../components/StatusBadge";
import { StoreComparisonRow } from "../components/StoreComparisonRow";
import { formatSentDayAndTime } from "../utils/dateTime";

interface AdvisorViewProps {
  queue: QueueItem[];
  presentationMode?: boolean;
  onTraceEvent?: (
    stage: SystemTraceEvent["stage"],
    title: string,
    detail: string,
  ) => void;
}

export function AdvisorView({
  queue,
  presentationMode = false,
  onTraceEvent,
}: AdvisorViewProps) {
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
      onTraceEvent?.(
        "ADVISOR",
        `Advisor → ${status}`,
        `${item.ro_number} (${preferredSku ?? item.matched_sku})${
          status === "APPROVED" ? " unlocked in Parts Queue" : ""
        }`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update approval.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <section className="flex flex-col gap-3.5 rounded-2xl border border-kb-ice/70 border-t-4 border-t-kb-orange bg-white/85 p-4 shadow-sm backdrop-blur-md">
      <header className="flex items-center justify-between border-b border-kb-ice/40 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl bg-kb-orange/10 p-2 text-kb-orange ring-1 ring-kb-orange/25">
            <ClipboardCheck className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-bold text-kb-navy">Service Advisor Screen</h2>
        </div>
        <span className="rounded-full bg-kb-orange/10 px-2.5 py-0.5 text-[11px] font-semibold text-kb-rust ring-1 ring-kb-orange/25">
          {queue.length} active
        </span>
      </header>

      {error && (
        <div className="rounded-xl border border-kb-orange/40 bg-kb-orange/10 p-2.5 text-xs text-kb-rust">
          {error}
        </div>
      )}

      {queue.length === 0 ? (
        <div className="rounded-xl border border-dashed border-kb-ice bg-white/70 p-6 text-center text-xs text-kb-graphite">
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
                className={`rounded-xl border transition ${
                  isExpanded
                    ? "border-kb-orange/60 bg-kb-orange/[0.04] shadow-xs"
                    : "border-kb-ice/70 bg-white hover:border-kb-orange/40"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : item.id)}
                  className="flex w-full items-center gap-3 px-3 py-2 text-left text-xs"
                >
                  <div className="w-20 shrink-0 border-r border-kb-ice/60 pr-2">
                    <div className="text-[11px] font-bold text-kb-navy leading-tight">
                      {time}
                    </div>
                    <div className="text-[10px] text-kb-graphite leading-tight">{day}</div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="rounded-md bg-kb-orange/10 px-1.5 py-0.5 font-mono text-[11px] font-bold text-kb-rust ring-1 ring-kb-orange/25">
                        {item.ro_number}
                      </span>
                      <span className="font-semibold text-kb-navy truncate">
                        {item.bay_number}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-kb-graphite truncate">
                      {item.parsed_part_name.replace(/\s*\((OEM|Aftermarket)\)$/i, "")} (
                      {item.matched_sku})
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <RoTypeBadge roType={item.ro_type} />
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-kb-steel" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-kb-steel/60" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="space-y-2.5 border-t border-kb-ice/60 bg-white/80 p-3 rounded-b-xl">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-kb-graphite">
                      <span className="font-semibold text-kb-navy">{item.vehicle_display}</span>
                      <span>Advisor: {item.advisor_name}</span>
                    </div>

                    <StoreComparisonRow
                      quotes={item.store_quotes}
                      selectedStoreId={item.selected_store_id}
                      showParallelBadge={presentationMode}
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
                              className={`rounded-xl border p-2.5 text-left text-xs transition disabled:cursor-not-allowed disabled:opacity-60 ${
                                isChosen
                                  ? "border-kb-orange bg-kb-orange/10 ring-1 ring-kb-orange/30"
                                  : "border-kb-ice bg-white hover:border-kb-steel/60"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <BrandBadge brand={opt.part_brand_type} />
                                <span className="font-extrabold text-kb-navy">
                                  {bestQuote ? `$${bestQuote.total_cost.toFixed(2)}` : "—"}
                                </span>
                              </div>
                              <div className="mt-1 truncate font-mono text-[11px] text-kb-steel">
                                {opt.sku}
                              </div>
                              <div className="text-[10px] text-kb-graphite">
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

                    <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-kb-ice/50 pt-2.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleApproval(item, "APPROVED", item.matched_sku)}
                        className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                          item.customer_approval_status === "APPROVED"
                            ? "bg-emerald-600 text-white shadow-xs"
                            : "bg-white text-emerald-700 border border-emerald-200 hover:bg-emerald-50"
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleApproval(item, "PENDING")}
                        className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium transition ${
                          item.customer_approval_status === "PENDING"
                            ? "bg-kb-navy text-white shadow-xs"
                            : "bg-white text-kb-graphite border border-kb-ice hover:bg-kb-ice/20"
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        Pending
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleApproval(item, "DECLINED")}
                        className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                          item.customer_approval_status === "DECLINED"
                            ? "bg-kb-rust text-white shadow-xs"
                            : "bg-white text-kb-rust border border-kb-orange/30 hover:bg-kb-orange/10"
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
