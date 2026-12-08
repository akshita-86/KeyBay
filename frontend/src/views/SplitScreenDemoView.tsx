import { useState } from "react";
import { Activity, Lock, Play, ShieldCheck, Terminal } from "lucide-react";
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
  AI_PARSE: "bg-kb-ice/40 text-kb-navy ring-kb-ice",
  STORE_SYNC: "bg-kb-steel/15 text-kb-steel ring-kb-steel/30",
  ADVISOR: "bg-kb-orange/15 text-kb-rust ring-kb-orange/30",
  DB_LOCK: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  WS: "bg-indigo-50 text-indigo-700 ring-indigo-200",
};

export function SplitScreenDemoView({
  ros,
  queue,
  traceEvents,
  onTraceEvent,
}: SplitScreenDemoViewProps) {
  const [demoPreset, setDemoPreset] = useState<DemoScenarioPreset | null>(null);
  const recentLock = traceEvents[0]?.stage === "DB_LOCK";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-kb-ice/80 bg-white/80 px-3.5 py-2.5 shadow-xs backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1 rounded-full bg-kb-ice/35 px-2.5 py-0.5 text-kb-navy ring-1 ring-kb-ice">
            <ShieldCheck className="h-3.5 w-3.5 text-kb-steel" />
            AI Scope: Read-Only JSON
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-kb-orange/10 px-2.5 py-0.5 text-kb-rust ring-1 ring-kb-orange/30">
            Warranty Guard: Pure Python
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 ring-1 transition ${
              recentLock
                ? "bg-emerald-50 text-emerald-700 ring-emerald-300"
                : "bg-kb-navy/5 text-kb-navy ring-kb-ice"
            }`}
          >
            <Lock className="h-3 w-3" />
            DB Lock: SELECT FOR UPDATE NOWAIT
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-kb-steel">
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
              className="inline-flex items-center gap-1 rounded-lg border border-kb-ice bg-white px-2 py-1 text-[11px] font-semibold text-kb-navy transition hover:border-kb-orange/50 hover:bg-kb-orange/10 hover:text-kb-rust"
            >
              <Play className="h-2.5 w-2.5 text-kb-orange" />
              {sc.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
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

      <section className="rounded-2xl border border-kb-ice/80 bg-white/85 p-3.5 shadow-xs backdrop-blur-md">
        <header className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-kb-navy">
            <Terminal className="h-4 w-4 text-kb-orange" />
            <span>Live Under-the-Hood Execution Log</span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] text-kb-steel">
            <Activity className="h-3.5 w-3.5 text-emerald-600" />
            Real-time API, AI &amp; WebSocket trace
          </span>
        </header>

        {traceEvents.length === 0 ? (
          <div className="rounded-xl border border-dashed border-kb-ice bg-[#F8FBFD] px-3 py-2.5 text-xs text-kb-graphite">
            Click a <strong>Quick Load</strong> scenario above or run a Mechanic Review to watch PII scrubbing, Gemini + NHTSA parsing, parallel store lookups, WebSocket sync, and row locks fire live.
          </div>
        ) : (
          <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
            {traceEvents.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center gap-2 rounded-lg border border-kb-ice/60 bg-[#F8FBFD] px-2.5 py-1.5 text-[11px]"
              >
                <span className="font-mono text-[10px] text-kb-steel">{ev.time}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ring-1 ${STAGE_STYLES[ev.stage]}`}
                >
                  {ev.title}
                </span>
                <span className="text-kb-navy truncate">{ev.detail}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
