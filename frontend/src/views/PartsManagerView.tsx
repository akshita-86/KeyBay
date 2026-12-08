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
import type { QueueItem, SorActionType } from "../types/keybay";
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
}

export function PartsManagerView({ queue }: PartsManagerViewProps) {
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
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed.");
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
    <section className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
      <header className="flex items-center justify-between border-b border-slate-800 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-emerald-500/20 p-1.5 text-emerald-300">
            <PackageCheck className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-bold text-white">Parts Manager Queue</h2>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
          <Keyboard className="h-3 w-3 text-emerald-400" />
          ↑↓ H ↵
        </span>
      </header>

      {actionError && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-500/50 bg-rose-500/15 p-2.5 text-xs text-rose-200">
          <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
          <div>
            <div className="font-bold">Rule / Lock Guard Triggered</div>
            <div>{actionError}</div>
          </div>
        </div>
      )}

      {actionSuccess && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2 text-xs text-emerald-200">
          {actionSuccess}
        </div>
      )}

      {approvedQueue.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-700 p-6 text-center text-xs text-slate-400">
          Waiting for Service Advisor approval before parts appear here.
        </div>
      ) : (
        <div className="space-y-2 max-h-[640px] overflow-y-auto pr-1">
          {approvedQueue.map((item, idx) => {
            const isActive = idx === activeIndex;
            const isExpanded = expandedId === item.id;
            const isOrdered = item.status === "ORDERED";
            const isBusy = busyId === item.id;
            const { day, time } = formatSentDayAndTime(item.created_at);

            return (
              <div
                key={item.id}
                className={`rounded-lg border transition ${
                  isActive
                    ? "border-emerald-400/70 bg-slate-950 ring-1 ring-emerald-400/30"
                    : "border-slate-800 bg-slate-950/70 hover:border-slate-700"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveIndex(idx);
                    setExpandedId(isExpanded ? null : item.id);
                  }}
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
                      {isActive && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                      )}
                      <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
                        {item.ro_number}
                      </span>
                      <span className="font-semibold text-white truncate">
                        {item.bay_number}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400 truncate">
                      {item.parsed_part_name} ({item.matched_sku})
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <RoTypeBadge roType={item.ro_type} />
                    <SorStatusBadge status={item.status} />
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-slate-500" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="space-y-2.5 border-t border-slate-800/80 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <BrandBadge brand={item.part_brand_type} />
                        <span className="font-semibold text-slate-100 truncate">
                          {item.parsed_part_name}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400">
                        {item.matched_sku}
                      </span>
                    </div>

                    <StoreComparisonRow
                      quotes={item.store_quotes}
                      selectedStoreId={item.selected_store_id}
                    />

                    <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-800 pt-2">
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
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
