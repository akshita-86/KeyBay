import { useEffect, useState } from "react";
import { useHotkeys } from "react-hotkeys-hook";
import {
  ChevronDown,
  ChevronRight,
  Keyboard,
  PackageCheck,
  ShieldAlert,
} from "lucide-react";
import { executeSorAction } from "../api/client";
import type { QueueItem, SorActionType, SystemTraceEvent } from "../types/keybay";
import { KeycapButton } from "../components/KeycapButton";
import {
  BrandBadge,
  RoTypeBadge,
  SorStatusBadge,
} from "../components/StatusBadge";
import { StoreComparisonRow } from "../components/StoreComparisonRow";
import { formatSentDayAndTime } from "../utils/dateTime";

interface PartsManagerViewProps {
  queue: QueueItem[];
  presentationMode?: boolean;
  onTraceEvent?: (
    stage: SystemTraceEvent["stage"],
    title: string,
    detail: string,
  ) => void;
}

export function PartsManagerView({
  queue,
  presentationMode = false,
  onTraceEvent,
}: PartsManagerViewProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const approvedQueue = queue.filter(
    (item) => item.customer_approval_status === "APPROVED",
  );

  useEffect(() => {
    if (approvedQueue.length === 0) {
      setActiveIndex(0);
    } else if (activeIndex >= approvedQueue.length) {
      setActiveIndex(approvedQueue.length - 1);
    }
  }, [approvedQueue.length, activeIndex]);

  const activeItem = approvedQueue[activeIndex] ?? null;

  const runAction = async (
    item: QueueItem,
    action: SorActionType,
    storeId?: number | null,
  ) => {
    setActionError(null);
    setActionSuccess(null);
    setBusyId(item.id);
    try {
      const updated = await executeSorAction(item.id, action, storeId);
      setActionSuccess(
        `${updated.ro_number} (${updated.matched_sku}): ${action.replace("_", " ")} → ${updated.status}`,
      );
      onTraceEvent?.(
        "DB_LOCK",
        action === "CONFIRM_ORDER"
          ? "PostgreSQL SELECT FOR UPDATE NOWAIT"
          : `Parts Action: ${action}`,
        `${updated.ro_number} (${updated.matched_sku}) → ${updated.status}${
          action === "CONFIRM_ORDER" ? " (stock decremented atomically)" : ""
        }`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Action failed.";
      setActionError(msg);
      onTraceEvent?.("DB_LOCK", "Safety Guard Triggered", msg);
    } finally {
      setBusyId(null);
    }
  };

  // Shortcuts default to enableOnFormTags: false so typing in Mechanic notes never triggers them.
  useHotkeys(
    "up",
    (e) => {
      e.preventDefault();
      setActiveIndex((prev) => {
        const nextIdx = Math.max(0, prev - 1);
        const nextItem = approvedQueue[nextIdx];
        if (nextItem) setExpandedId(nextItem.id);
        return nextIdx;
      });
    },
    { enabled: approvedQueue.length > 0 },
    [approvedQueue],
  );

  useHotkeys(
    "down",
    (e) => {
      e.preventDefault();
      setActiveIndex((prev) => {
        const nextIdx = Math.min(approvedQueue.length - 1, prev + 1);
        const nextItem = approvedQueue[nextIdx];
        if (nextItem) setExpandedId(nextItem.id);
        return nextIdx;
      });
    },
    { enabled: approvedQueue.length > 0 },
    [approvedQueue],
  );

  useHotkeys(
    "h",
    (e) => {
      e.preventDefault();
      if (activeItem && activeItem.status !== "ORDERED") {
        void runAction(activeItem, "HOLD");
      }
    },
    { enabled: Boolean(activeItem) },
    [activeItem],
  );

  useHotkeys(
    "enter",
    (e) => {
      e.preventDefault();
      if (activeItem && activeItem.status !== "ORDERED") {
        void runAction(activeItem, "CONFIRM_ORDER");
      }
    },
    { enabled: Boolean(activeItem) },
    [activeItem],
  );

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-800/90 bg-[#111822] shadow-card">
      <header className="flex items-center justify-between border-b border-slate-800 bg-gradient-to-r from-[#131F24] via-[#111822] to-[#16202C] px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30 shadow-sm">
            <PackageCheck className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-400/25">
                Step 03
              </span>
              <h2 className="text-sm font-bold tracking-tight text-white">
                Parts Manager Queue
              </h2>
            </div>
            <p className="text-[11px] font-medium text-slate-400">
              2-key fulfillment &amp; atomic stock lock
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-800/90 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-200 ring-1 ring-slate-700">
          <Keyboard className="h-3.5 w-3.5 text-kb-orange" />
          ↑↓ H ↵
        </span>
      </header>

      <div className="flex flex-col gap-3.5 p-4 sm:p-5">
        {actionError && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200 shadow-sm">
            <ShieldAlert className="h-4 w-4 shrink-0 text-kb-orange mt-0.5" />
            <div>
              <div className="font-bold">Rule / Lock Guard Triggered</div>
              <div>{actionError}</div>
            </div>
          </div>
        )}

        {actionSuccess && (
          <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 p-3 text-xs font-semibold text-emerald-200 shadow-sm">
            {actionSuccess}
          </div>
        )}

        {approvedQueue.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 bg-[#0D131C] p-8 text-center text-xs text-slate-400">
            Waiting for Service Advisor approval before parts appear here.
          </div>
        ) : (
          <div className="kb-scroll space-y-2.5 max-h-[650px] overflow-y-auto pr-1">
            {approvedQueue.map((item, idx) => {
              const isActive = idx === activeIndex;
              const isExpanded = expandedId === item.id;
              const isOrdered = item.status === "ORDERED";
              const isBusy = busyId === item.id;
              const { day, time } = formatSentDayAndTime(item.created_at);

              return (
                <div
                  key={item.id}
                  className={`rounded-xl border transition ${
                    isActive
                      ? "border-sky-400/50 border-l-4 border-l-kb-orange bg-sky-500/10 shadow-sm"
                      : "border-slate-800 bg-[#151E2B] hover:border-slate-700"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveIndex(idx);
                      setExpandedId(isExpanded ? null : item.id);
                    }}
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
                        {isActive && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-kb-orange" />
                        )}
                        <span className="rounded-md bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] font-bold text-sky-300 ring-1 ring-inset ring-slate-700">
                          {item.ro_number}
                        </span>
                        <span className="font-semibold text-slate-100 truncate">
                          {item.bay_number}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400 truncate">
                        {item.parsed_part_name} ({item.matched_sku})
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
                      <SorStatusBadge status={item.status} />
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="space-y-3 border-t border-slate-800 bg-[#0E151E] p-3.5 rounded-br-xl">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <BrandBadge brand={item.part_brand_type} />
                          <span className="font-semibold text-slate-100 truncate">
                            {item.parsed_part_name}
                          </span>
                        </div>
                        <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] font-medium text-sky-300 ring-1 ring-slate-700">
                          {item.matched_sku}
                        </span>
                      </div>

                      <StoreComparisonRow
                        quotes={item.store_quotes}
                        selectedStoreId={item.selected_store_id}
                        showParallelBadge={presentationMode}
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
                        <span className="text-[10px] font-medium text-slate-400">
                          Tap or press shortcut key
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <KeycapButton
                            shortcut="H"
                            label="Hold"
                            variant="warning"
                            disabled={isOrdered || isBusy}
                            onClick={() => void runAction(item, "HOLD")}
                          />
                          <KeycapButton
                            shortcut="↵"
                            label={isOrdered ? "Ordered" : "Place Order"}
                            variant="primary"
                            disabled={isOrdered || isBusy}
                            onClick={() => void runAction(item, "CONFIRM_ORDER")}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
