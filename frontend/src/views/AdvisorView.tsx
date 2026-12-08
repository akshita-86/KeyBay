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
import { ApprovalBadge, BrandBadge, RoTypeBadge } from "../components/StatusBadge";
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

const APPROVAL_BORDER_ACCENT: Record<ApprovalStatus, string> = {
  APPROVED: "border-l-4 border-l-emerald-400",
  DECLINED: "border-l-4 border-l-rose-400",
  PENDING: "border-l-4 border-l-kb-orange",
};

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
    <section className="overflow-hidden rounded-2xl border border-slate-800/90 bg-[#111822] shadow-card">
      <header className="flex items-center justify-between border-b border-slate-800 bg-gradient-to-r from-[#211815] via-[#111822] to-[#171C24] px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-kb-orange/20 text-kb-orange ring-1 ring-kb-orange/35 shadow-sm">
            <ClipboardCheck className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-kb-orange/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-orange-300 ring-1 ring-kb-orange/30">
                Step 02
              </span>
              <h2 className="text-sm font-bold tracking-tight text-white">
                Service Advisor Screen
              </h2>
            </div>
            <p className="text-[11px] font-medium text-slate-400">
              Quotes, OEM/Aftermarket choice &amp; customer sign-off
            </p>
          </div>
        </div>
        <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-300 ring-1 ring-amber-400/30 tabular-nums">
          {queue.length} active
        </span>
      </header>

      <div className="flex flex-col gap-3.5 p-4 sm:p-5">
        {error && (
          <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200 shadow-sm">
            {error}
          </div>
        )}

        {queue.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 bg-[#0D131C] p-8 text-center text-xs text-slate-400">
            Waiting for Mechanic Tablet to submit a part request...
          </div>
        ) : (
          <div className="kb-scroll space-y-2.5 max-h-[650px] overflow-y-auto pr-1">
            {queue.map((item) => {
              const isBusy = updatingId === item.id;
              const isExpanded = expandedId === item.id;
              const { day, time } = formatSentDayAndTime(item.created_at);

              return (
                <article
                  key={item.id}
                  className={`rounded-xl border transition ${APPROVAL_BORDER_ACCENT[item.customer_approval_status]} ${
                    isExpanded
                      ? "border-kb-orange/50 bg-[#181E28] shadow-sm"
                      : "border-slate-800 bg-[#151E2B] hover:border-slate-700"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : item.id)}
                    className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left text-xs"
                  >
                    <div className="w-16 shrink-0 border-r border-slate-700/80 pr-2.5 tabular-nums">
                      <div className="text-[11px] font-bold text-white leading-tight">
                        {time}
                      </div>
                      <div className="text-[10px] text-slate-400 leading-tight mt-0.5">
                        {day}
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 truncate">
                        <span className="rounded-md bg-amber-500/15 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-300 ring-1 ring-inset ring-amber-400/25">
                          {item.ro_number}
                        </span>
                        <span className="font-semibold text-slate-100 truncate">
                          {item.bay_number}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400 truncate">
                        {item.parsed_part_name.replace(/\s*\((OEM|Aftermarket)\)$/i, "")} (
                        {item.matched_sku})
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <div className="flex items-center gap-1">
                        <RoTypeBadge roType={item.ro_type} />
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4 text-slate-300" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-slate-500" />
                        )}
                      </div>
                      <ApprovalBadge status={item.customer_approval_status} />
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="space-y-3 border-t border-slate-800 bg-[#0E151E] p-3.5 rounded-br-xl">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                        <span className="font-semibold text-slate-100">{item.vehicle_display}</span>
                        <span>Advisor: {item.advisor_name}</span>
                      </div>

                      <StoreComparisonRow
                        quotes={item.store_quotes}
                        selectedStoreId={item.selected_store_id}
                        showParallelBadge={presentationMode}
                      />

                      {item.brand_options.length > 1 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                                className={`rounded-xl border p-3 text-left text-xs transition disabled:cursor-not-allowed disabled:opacity-60 ${
                                  isChosen
                                    ? "border-kb-orange/60 bg-kb-orange/15 ring-1 ring-kb-orange/35 shadow-sm"
                                    : "border-slate-700/80 bg-[#141D29] hover:border-slate-500"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <BrandBadge brand={opt.part_brand_type} />
                                  <span className="font-extrabold text-white tabular-nums">
                                    {bestQuote ? `$${bestQuote.total_cost.toFixed(2)}` : "—"}
                                  </span>
                                </div>
                                <div className="mt-1.5 truncate font-mono text-[11px] font-medium text-sky-300">
                                  {opt.sku}
                                </div>
                                <div className="mt-0.5 text-[10px] text-slate-400 tabular-nums">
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

                      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-800 pt-3">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleApproval(item, "APPROVED", item.matched_sku)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition shadow-sm ${
                            item.customer_approval_status === "APPROVED"
                              ? "bg-emerald-500 text-slate-950 font-bold"
                              : "bg-[#151F2C] text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/15"
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleApproval(item, "PENDING")}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition shadow-sm ${
                            item.customer_approval_status === "PENDING"
                              ? "bg-slate-200 text-slate-950 font-bold"
                              : "bg-[#151F2C] text-slate-300 border border-slate-700 hover:bg-slate-800"
                          }`}
                        >
                          <Clock className="h-3.5 w-3.5" />
                          Pending
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleApproval(item, "DECLINED")}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition shadow-sm ${
                            item.customer_approval_status === "DECLINED"
                              ? "bg-rose-500 text-white font-bold"
                              : "bg-[#151F2C] text-rose-300 border border-rose-500/35 hover:bg-rose-500/15"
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
      </div>
    </section>
  );
}
