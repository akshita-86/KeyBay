import { useState } from "react";
import { Layers, Presentation, Wifi, WifiOff } from "lucide-react";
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
    <div className="min-h-screen bg-gradient-to-br from-[#F6FAFD] via-[#B0CEE2]/25 to-[#E95D2C]/5 text-kb-navy">
      <header className="sticky top-0 z-20 border-b border-kb-ice/70 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-gradient-to-br from-kb-navy to-kb-steel p-2 text-white shadow-xs">
              <Layers className="h-4 w-4 text-kb-ice" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-kb-navy">
                  KeyBay
                </h1>
                <span className="rounded-full bg-kb-ice/40 px-2.5 py-0.5 text-[11px] font-semibold text-kb-navy ring-1 ring-kb-ice">
                  Tekion ARC Safety Net
                </span>
              </div>
              <div className="mt-0.5 hidden sm:flex items-center gap-1.5 text-[11px] font-semibold text-kb-graphite">
                <span className="text-kb-steel">1. Mechanic Intake</span>
                <span className="text-kb-ice">→</span>
                <span className="text-kb-orange">2. Advisor Approval</span>
                <span className="text-kb-ice">→</span>
                <span className="text-kb-navy">3. Parts 2-Key Order</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!presentationMode && (
              <nav className="flex rounded-xl border border-kb-ice bg-kb-ice/20 p-1">
                {SERVICE_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveService(tab.id)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                      activeService === tab.id
                        ? "bg-white text-kb-navy shadow-xs"
                        : "text-kb-graphite hover:text-kb-navy"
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
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                presentationMode
                  ? "border-kb-orange/40 bg-kb-orange/10 text-kb-rust shadow-xs"
                  : "border-kb-ice bg-white text-kb-graphite hover:bg-kb-ice/20"
              }`}
            >
              <Presentation className="h-3.5 w-3.5" />
              <span>Presentation</span>
              <span
                className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                  presentationMode ? "bg-kb-orange" : "bg-kb-ice"
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                    presentationMode ? "translate-x-3.5" : "translate-x-0.5"
                  }`}
                />
              </span>
            </button>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold border ${
                wsConnected
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-kb-orange/35 bg-kb-orange/10 text-kb-rust"
              }`}
            >
              {wsConnected ? (
                <>
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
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

      <main className="mx-auto max-w-[1600px] p-4">
        {syncError && (
          <div className="mb-4 rounded-xl border border-kb-orange/40 bg-kb-orange/10 p-3 text-xs text-kb-rust">
            Backend connection notice: {syncError}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-kb-ice/80 bg-white/80 p-8 text-center text-sm text-kb-graphite shadow-xs backdrop-blur-md">
            Loading Tekion ARC Repair Orders & Parts Queue...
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
