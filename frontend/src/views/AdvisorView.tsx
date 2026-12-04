import { useState } from "react";
import { ClipboardCheck, Check, X, Clock } from "lucide-react";
import { updateAdvisorApproval } from "../api/client";
import type { ApprovalStatus, QueueItem } from "../types/keybay";
import {
  ApprovalBadge,
  BrandBadge,
  RoTypeBadge,
  SorStatusBadge,
} from "../components/StatusBadge";
import { StoreComparisonRow } from "../components/StoreComparisonRow";

interface AdvisorViewProps {
  queue: QueueItem[];
}

export function AdvisorView({ queue }: AdvisorViewProps) {
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleApproval = async (item: QueueItem, status: ApprovalStatus) => {
    setError(null);
    setUpdatingId(item.id);
    try {
      await updateAdvisorApproval(item.ro_id, item.id, status);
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
          <div>
            <h2 className="text-sm font-bold text-white">Service Advisor Screen</h2>
            <p className="text-[11px] text-slate-400">Step 2: Live Cost, ETA & Customer Approval</p>
          </div>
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
        <div className="space-y-3 max-h-[640px] overflow-y-auto pr-1">
          {queue.map((item) => {
            const isBusy = updatingId === item.id;
            return (
              <article
                key={item.id}
                className="space-y-2.5 rounded-lg border border-slate-800 bg-slate-950/80 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div>
                    <div className="text-xs font-bold text-white">
                      {item.ro_number} • {item.vehicle_display}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {item.bay_number} • Advisor: {item.advisor_name}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <RoTypeBadge roType={item.ro_type} />
                    <SorStatusBadge status={item.status} />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-slate-900 px-2.5 py-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <BrandBadge brand={item.part_brand_type} />
                    <span className="font-semibold text-slate-100 truncate">
                      {item.parsed_part_name}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">{item.matched_sku}</span>
                </div>

                <StoreComparisonRow
                  quotes={item.store_quotes}
                  selectedStoreId={item.selected_store_id}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2">
                  <ApprovalBadge status={item.customer_approval_status} />
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleApproval(item, "APPROVED")}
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
                      className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-1 text-xs font-medium text-slate-300 hover:bg-slate-700"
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
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
