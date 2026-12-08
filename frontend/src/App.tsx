import { useState } from "react";
import { ArrowRight, Layers, Loader2, Presentation, Wifi, WifiOff } from "lucide-react";
import { useKeyBaySync } from "./hooks/useKeyBaySync";
import { AdvisorView } from "./views/AdvisorView";
import { MechanicView } from "./views/MechanicView";
import { PartsManagerView } from "./views/PartsManagerView";
import { SplitScreenDemoView } from "./views/SplitScreenDemoView";

type ServiceTab = "mechanic" | "advisor" | "parts";

const SERVICE_TABS: Array<{ id: ServiceTab; label: string }> = [
  { id: "mechanic", label: "Mechanic Tablet" },
  { id: "advisor", label: "Service Advisor" },
  { id: "parts", label: "Parts Manager" },
];

export function App() {
  const [presentationMode, setPresentationMode] = useState(true);
  const [activeService, setActiveService] = useState<ServiceTab>("mechanic");
  const { ros, queue, traceEvents, pushTraceEvent, wsConnected, loading, syncError } =
    useKeyBaySync(presentationMode ? "split" : activeService);

  return (
    <div className="min-h-screen bg-[#090E14] bg-[radial-gradient(ellipse_at_top,_rgba(56,189,248,0.08),_transparent_55%)] text-slate-100">
      {/* Dark Command Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#0D141D]/90 text-white shadow-lg backdrop-blur-md">
        <div className="mx-auto flex max-w-[1640px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3.5">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-kb-orange to-kb-rust text-white shadow-md ring-1 ring-white/15">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-white">
                  KeyBay
                </h1>
                <span className="rounded-md bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-300 ring-1 ring-inset ring-sky-400/25">
                  Tekion ARC Safety Net
                </span>
              </div>
              <div className="mt-1 hidden md:flex items-center gap-2 text-[11px] font-medium text-slate-400">
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-sky-400/15 text-[10px] font-bold text-sky-300 ring-1 ring-sky-400/30">
                    1
                  </span>
                  Mechanic Intake
                </span>
                <ArrowRight className="h-3 w-3 text-slate-600" />
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-kb-orange/20 text-[10px] font-bold text-orange-300 ring-1 ring-kb-orange/40">
                    2
                  </span>
                  Advisor Approval
                </span>
                <ArrowRight className="h-3 w-3 text-slate-600" />
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-emerald-400/15 text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-400/30">
                    3
                  </span>
                  Parts 2-Key Order
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!presentationMode && (
              <nav className="flex rounded-xl border border-slate-800 bg-[#090E14] p-1">
                {SERVICE_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveService(tab.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      activeService === tab.id
                        ? "bg-slate-800 text-white shadow-sm ring-1 ring-slate-700"
                        : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </nav>
            )}

            <button
              type="button"
              role="switch"
              aria-checked={presentationMode}
              onClick={() => setPresentationMode((prev) => !prev)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                presentationMode
                  ? "border-kb-orange/45 bg-kb-orange/15 text-orange-200 hover:bg-kb-orange/25"
                  : "border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-800"
              }`}
            >
              <Presentation className="h-3.5 w-3.5" />
              <span>Presentation</span>
              <span
                className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                  presentationMode ? "bg-kb-orange" : "bg-slate-600"
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-sm transition-transform ${
                    presentationMode ? "translate-x-3.5" : "translate-x-0.5"
                  }`}
                />
              </span>
            </button>

            <span
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${
                wsConnected
                  ? "bg-emerald-500/15 text-emerald-300 ring-emerald-400/30"
                  : "bg-amber-500/15 text-amber-300 ring-amber-400/30"
              }`}
            >
              {wsConnected ? (
                <>
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  <Wifi className="h-3.5 w-3.5" />
                  Live WS Sync
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5" />
                  Connecting WS
                </>
              )}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1640px] px-4 py-5 sm:px-6">
        {syncError && (
          <div className="mb-4 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs font-medium text-amber-200 shadow-sm">
            Backend connection notice: {syncError}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-800 bg-[#111822] p-14 text-center shadow-card">
            <Loader2 className="h-7 w-7 animate-spin text-kb-orange" />
            <div className="text-sm font-bold text-white">
              Loading Tekion ARC Repair Orders &amp; Parts Queue...
            </div>
            <div className="text-xs text-slate-400">
              Establishing live WebSocket sync across bay screens
            </div>
          </div>
        ) : presentationMode ? (
          <SplitScreenDemoView
            ros={ros}
            queue={queue}
            traceEvents={traceEvents}
            onTraceEvent={pushTraceEvent}
          />
        ) : activeService === "mechanic" ? (
          <div className="mx-auto max-w-2xl">
            <MechanicView ros={ros} queue={queue} />
          </div>
        ) : activeService === "advisor" ? (
          <div className="mx-auto max-w-3xl">
            <AdvisorView queue={queue} />
          </div>
        ) : (
          <div className="mx-auto max-w-4xl">
            <PartsManagerView queue={queue} />
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
