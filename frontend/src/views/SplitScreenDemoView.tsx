import { useState } from "react";
import {
  Activity,
  CheckCircle2,
  ClipboardList,
  Clock,
  Lock,
  PackageCheck,
  Play,
  ShieldCheck,
  Terminal,
  Wrench,
} from "lucide-react";
import type {
  DemoScenarioPreset,
  QueueItem,
  RepairOrder,
  SystemTraceEvent,
} from "../types/keybay";
import { AdvisorView } from "./AdvisorView";
import { MechanicView } from "./MechanicView";
import { PartsManagerView } from "./PartsManagerView";

interface SplitScreenDemoViewProps {
  ros: RepairOrder[];
  queue: QueueItem[];
  traceEvents: SystemTraceEvent[];
  onTraceEvent: (
    stage: SystemTraceEvent["stage"],
    title: string,
    detail: string,
  ) => void;
}

const DEMO_SCENARIOS: Array<{ label: string; roNumber: string; note: string }> = [
  {
    label: "Demo 1: Customer Pay (F-150)",
    roNumber: "RO-10422",
    note: "front right strut leaking oil, call John 555-0192",
  },
  {
    label: "Demo 2: Sister Store (Outback Alt)",
    roNumber: "RO-10428",
    note: "alternator whining and battery light on, tell Sarah",
  },
  {
    label: "Demo 3: OEM Warranty (Accord)",
    roNumber: "RO-10421",
    note: "front right strut leaking badly, text 555-8821",
  },
];

const STAGE_STYLES: Record<SystemTraceEvent["stage"], string> = {
  AI_PARSE: "bg-sky-400/15 text-sky-200 ring-sky-400/30",
  STORE_SYNC: "bg-cyan-400/15 text-cyan-200 ring-cyan-400/30",
  ADVISOR: "bg-amber-400/15 text-amber-200 ring-amber-400/35",
  DB_LOCK: "bg-emerald-400/15 text-emerald-200 ring-emerald-400/35",
  WS: "bg-indigo-400/15 text-indigo-200 ring-indigo-400/35",
};

export function SplitScreenDemoView({
  ros,
  queue,
  traceEvents,
  onTraceEvent,
}: SplitScreenDemoViewProps) {
  const [demoPreset, setDemoPreset] = useState<DemoScenarioPreset | null>(null);
  const recentLock = traceEvents[0]?.stage === "DB_LOCK";

  const pendingAdvisorCount = queue.filter(
    (q) => q.customer_approval_status === "PENDING",
  ).length;
  const readyForPartsCount = queue.filter(
    (q) => q.customer_approval_status === "APPROVED" && q.status !== "ORDERED",
  ).length;
  const orderedCount = queue.filter((q) => q.status === "ORDERED").length;

  return (
    <div className="space-y-5">
      {/* Live Operations KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="flex items-center justify-between rounded-2xl border border-slate-800/90 bg-[#111822] px-4 py-3.5 shadow-card">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Open Repair Orders
            </div>
            <div className="mt-1 text-2xl font-extrabold tracking-tight text-white tabular-nums">
              {ros.length}
            </div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/25">
            <Wrench className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-800/90 bg-[#111822] px-4 py-3.5 shadow-card">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Awaiting Advisor
            </div>
            <div className="mt-1 text-2xl font-extrabold tracking-tight text-amber-300 tabular-nums">
              {pendingAdvisorCount}
            </div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-kb-orange ring-1 ring-kb-orange/25">
            <Clock className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-800/90 bg-[#111822] px-4 py-3.5 shadow-card">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Ready for Parts
            </div>
            <div className="mt-1 text-2xl font-extrabold tracking-tight text-sky-300 tabular-nums">
              {readyForPartsCount}
            </div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/25">
            <ClipboardList className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-800/90 bg-[#111822] px-4 py-3.5 shadow-card">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Orders Confirmed
            </div>
            <div className="mt-1 text-2xl font-extrabold tracking-tight text-emerald-300 tabular-nums">
              {orderedCount}
            </div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-400/25">
            <CheckCircle2 className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Guardrails & Quick Load Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/90 bg-[#111822] px-4 py-3 shadow-card">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800/80 px-2.5 py-1 text-slate-200 ring-1 ring-inset ring-slate-700">
            <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
            AI Scope: Read-Only JSON
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/15 px-2.5 py-1 text-amber-300 ring-1 ring-inset ring-amber-400/30">
            <PackageCheck className="h-3.5 w-3.5 text-kb-orange" />
            Warranty Guard: Pure Python
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 ring-1 ring-inset transition ${
              recentLock
                ? "bg-emerald-500/15 text-emerald-300 ring-emerald-400/35 shadow-sm"
                : "bg-slate-800/80 text-slate-200 ring-slate-700"
            }`}
          >
            <Lock className="h-3 w-3 text-emerald-400" />
            DB Lock: SELECT FOR UPDATE NOWAIT
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Quick Load:
          </span>
          {DEMO_SCENARIOS.map((sc) => (
            <button
              key={sc.roNumber}
              type="button"
              onClick={() =>
                setDemoPreset({
                  roNumber: sc.roNumber,
                  note: sc.note,
                  nonce: Date.now(),
                })
              }
              className="group inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#17212E] px-3 py-1.5 text-[11px] font-semibold text-slate-200 shadow-sm transition hover:border-kb-orange/60 hover:bg-kb-orange hover:text-white"
            >
              <Play className="h-2.5 w-2.5 fill-kb-orange text-kb-orange group-hover:fill-white group-hover:text-white" />
              {sc.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3-Column Dealership Workflow Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
        <MechanicView
          ros={ros}
          queue={queue}
          presentationMode
          demoPreset={demoPreset}
          onTraceEvent={onTraceEvent}
        />
        <AdvisorView
          queue={queue}
          presentationMode
          onTraceEvent={onTraceEvent}
        />
        <PartsManagerView
          queue={queue}
          presentationMode
          onTraceEvent={onTraceEvent}
        />
      </div>

      {/* Dark Telemetry Console */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0D131C] p-4 text-slate-100 shadow-card">
        <header className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2.5 text-xs font-bold text-white">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-kb-orange/20 text-kb-orange ring-1 ring-kb-orange/35">
              <Terminal className="h-3.5 w-3.5" />
            </span>
            <span>Live Under-the-Hood Execution Log</span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-800/80 px-3 py-1 text-[11px] font-medium text-slate-300 ring-1 ring-slate-700">
            <Activity className="h-3.5 w-3.5 text-emerald-400" />
            Real-time API, AI &amp; WebSocket trace
          </span>
        </header>

        {traceEvents.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 bg-[#111924] px-4 py-3 text-xs text-slate-400">
            Click a <strong className="text-slate-200">Quick Load</strong> scenario above or run a Mechanic Review to watch PII scrubbing, Gemini + NHTSA parsing, parallel store lookups, WebSocket sync, and row locks fire live.
          </div>
        ) : (
          <div className="kb-scroll space-y-1.5 max-h-44 overflow-y-auto pr-1">
            {traceEvents.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-800 bg-[#131C28] px-3 py-2 text-[11px]"
              >
                <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                  {ev.time}
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold ring-1 ring-inset ${STAGE_STYLES[ev.stage]}`}
                >
                  {ev.title}
                </span>
                <span className="text-slate-200 truncate">{ev.detail}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
