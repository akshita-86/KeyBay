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
    <section className="flex flex-col gap-3.5 rounded-2xl border border-kb-ice/70 border-t-4 border-t-kb-navy bg-white/85 p-4 shadow-sm backdrop-blur-md">
      <header className="flex items-center justify-between border-b border-kb-ice/40 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl bg-kb-navy/10 p-2 text-kb-navy ring-1 ring-kb-ice">
            <PackageCheck className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-bold text-kb-navy">Parts Manager Queue</h2>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-kb-ice/30 px-2.5 py-1 text-[11px] font-semibold text-kb-navy ring-1 ring-kb-ice">
          <Keyboard className="h-3.5 w-3.5 text-kb-orange" />
          ↑↓ H ↵
        </span>
      </header>

      {actionError && (
        <div className="flex items-start gap-2 rounded-xl border border-kb-orange/45 bg-kb-orange/10 p-2.5 text-xs text-kb-rust">
          <ShieldAlert className="h-4 w-4 shrink-0 text-kb-orange" />
          <div>
            <div className="font-bold">Rule / Lock Guard Triggered</div>
            <div>{actionError}</div>
          </div>
        </div>
      )}

      {actionSuccess && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-xs font-medium text-emerald-700">
          {actionSuccess}
        </div>
      )}

      {approvedQueue.length === 0 ? (
        <div className="rounded-xl border border-dashed border-kb-ice bg-white/70 p-6 text-center text-xs text-kb-graphite">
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
                className={`rounded-xl border transition ${
                  isActive
                    ? "border-kb-steel bg-kb-ice/20 ring-1 ring-kb-ice shadow-xs"
                    : "border-kb-ice/70 bg-white hover:border-kb-steel/60"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveIndex(idx);
                    setExpandedId(isExpanded ? null : item.id);
                  }}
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
                      {isActive && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-kb-orange" />
                      )}
                      <span className="rounded-md bg-kb-navy/10 px-1.5 py-0.5 font-mono text-[11px] font-bold text-kb-navy ring-1 ring-kb-ice">
                        {item.ro_number}
                      </span>
                      <span className="font-semibold text-kb-navy truncate">
                        {item.bay_number}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-kb-graphite truncate">
                      {item.parsed_part_name} ({item.matched_sku})
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <RoTypeBadge roType={item.ro_type} />
                    <SorStatusBadge status={item.status} />
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-kb-steel" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-kb-steel/60" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="space-y-2.5 border-t border-kb-ice/60 bg-white/80 p-3 rounded-b-xl">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <BrandBadge brand={item.part_brand_type} />
                        <span className="font-semibold text-kb-navy truncate">
                          {item.parsed_part_name}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-kb-steel">
                        {item.matched_sku}
                      </span>
                    </div>

                    <StoreComparisonRow
                      quotes={item.store_quotes}
                      selectedStoreId={item.selected_store_id}
                      showParallelBadge={presentationMode}
                    />

                    <div className="flex flex-wrap items-center gap-2 border-t border-kb-ice/50 pt-2.5">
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
