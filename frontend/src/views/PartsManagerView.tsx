import { useEffect, useState } from "react";
import { useHotkeys } from "react-hotkeys-hook";
import { PackageCheck, ShieldAlert, Keyboard } from "lucide-react";
import { executeSorAction } from "../api/client";
import type { QueueItem, SorActionType } from "../types/keybay";
import { KeycapButton } from "../components/KeycapButton";
import {
  ApprovalBadge,
  BrandBadge,
  RoTypeBadge,
  SorStatusBadge,
} from "../components/StatusBadge";
import { StoreComparisonRow } from "../components/StoreComparisonRow";

interface PartsManagerViewProps {
  queue: QueueItem[];
}

export function PartsManagerView({ queue }: PartsManagerViewProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (queue.length === 0) {
      setActiveIndex(0);
    } else if (activeIndex >= queue.length) {
      setActiveIndex(queue.length - 1);
    }
  }, [queue.length, activeIndex]);

  const activeItem = queue[activeIndex] ?? null;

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
      setActiveIndex((prev) => Math.max(0, prev - 1));
    },
    { enabled: queue.length > 0 },
    [queue.length],
  );

  useHotkeys(
    "down",
    (e) => {
      e.preventDefault();
      setActiveIndex((prev) => Math.min(queue.length - 1, prev + 1));
    },
    { enabled: queue.length > 0 },
    [queue.length],
  );

  useHotkeys(
    "1",
    (e) => {
      e.preventDefault();
      if (activeItem && activeItem.status !== "ORDERED") {
        void runAction(activeItem, "SELECT_STORE_1");
      }
    },
    { enabled: Boolean(activeItem) },
    [activeItem],
  );

  useHotkeys(
    "2",
    (e) => {
      e.preventDefault();
      if (activeItem && activeItem.status !== "ORDERED") {
        void runAction(activeItem, "SELECT_STORE_2");
      }
    },
    { enabled: Boolean(activeItem) },
    [activeItem],
  );

  useHotkeys(
    "s",
    (e) => {
      e.preventDefault();
      if (activeItem && activeItem.status !== "ORDERED") {
        void runAction(activeItem, "SUBSTITUTE");
      }
    },
    { enabled: Boolean(activeItem) },
    [activeItem],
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
          <div>
            <h2 className="text-sm font-bold text-white">Parts Manager Queue</h2>
            <p className="text-[11px] text-slate-400">
              Step 3: 2-Keystroke Ordering & OEM Locks
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
          <Keyboard className="h-3 w-3 text-emerald-400" />
          ↑↓ 1 2 S H ↵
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

      {queue.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-700 p-6 text-center text-xs text-slate-400">
          Queue is empty. Submit a part from the Mechanic Tablet to begin.
        </div>
      ) : (
        <div className="space-y-3 max-h-[640px] overflow-y-auto pr-1">
          {queue.map((item, idx) => {
            const isActive = idx === activeIndex;
            const isOrdered = item.status === "ORDERED";
            const isBusy = busyId === item.id;

            return (
              <div
                key={item.id}
                onClick={() => setActiveIndex(idx)}
                className={`cursor-pointer space-y-2.5 rounded-lg border p-3 transition ${
                  isActive
                    ? "border-emerald-400/70 bg-slate-950 ring-1 ring-emerald-400/30"
                    : "border-slate-800 bg-slate-950/60 hover:border-slate-700"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-2">
                    {isActive && (
                      <span className="h-2 w-2 rounded-full bg-emerald-400" title="Active row" />
                    )}
                    <span className="text-xs font-bold text-white">{item.ro_number}</span>
                    <span className="text-[11px] text-slate-400">{item.bay_number}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <RoTypeBadge roType={item.ro_type} />
                    <ApprovalBadge status={item.customer_approval_status} />
                    <SorStatusBadge status={item.status} />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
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
                  disabled={isOrdered || isBusy}
                  onSelectStore={(storeId) => {
                    const chosen = item.store_quotes.find((q) => q.store_id === storeId);
                    if (!chosen) return;
                    void runAction(
                      item,
                      chosen.is_main ? "SELECT_STORE_1" : "SELECT_STORE_2",
                      storeId,
                    );
                  }}
                />

                <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-800 pt-2">
                  <KeycapButton
                    shortcut="↑"
                    label="Prev"
                    onClick={() => setActiveIndex((prev) => Math.max(0, prev - 1))}
                    disabled={idx === 0}
                  />
                  <KeycapButton
                    shortcut="↓"
                    label="Next"
                    onClick={() => setActiveIndex((prev) => Math.min(queue.length - 1, prev + 1))}
                    disabled={idx === queue.length - 1}
                  />
                  <KeycapButton
                    shortcut="1"
                    label="Main Shop"
                    disabled={isOrdered || isBusy}
                    onClick={() => void runAction(item, "SELECT_STORE_1")}
                  />
                  <KeycapButton
                    shortcut="2"
                    label="Sister Store"
                    disabled={isOrdered || isBusy}
                    onClick={() => void runAction(item, "SELECT_STORE_2")}
                  />
                  <KeycapButton
                    shortcut="S"
                    label={
                      item.ro_type === "OEM_WARRANTY" ? "Sub (OEM Guard)" : "Substitute"
                    }
                    variant={item.ro_type === "OEM_WARRANTY" ? "warning" : "secondary"}
                    disabled={isOrdered || isBusy}
                    onClick={() => void runAction(item, "SUBSTITUTE")}
                  />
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
            );
          })}
        </div>
      )}
    </section>
  );
}
