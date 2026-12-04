import { useState } from "react";
import { Layers, Wifi, WifiOff } from "lucide-react";
import { useKeyBaySync } from "./hooks/useKeyBaySync";
import { AdvisorView } from "./views/AdvisorView";
import { MechanicView } from "./views/MechanicView";
import { PartsManagerView } from "./views/PartsManagerView";
import { SplitScreenDemoView } from "./views/SplitScreenDemoView";

type RoleTab = "split" | "mechanic" | "advisor" | "parts";

const TABS: Array<{ id: RoleTab; label: string }> = [
  { id: "split", label: "Split-Screen Demo" },
  { id: "mechanic", label: "Mechanic Tablet" },
  { id: "advisor", label: "Service Advisor" },
  { id: "parts", label: "Parts Manager" },
];

export function App() {
  const [activeTab, setActiveTab] = useState<RoleTab>("split");
  const { ros, queue, wsConnected, loading, syncError } = useKeyBaySync(activeTab);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-indigo-600 p-2 text-white">
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-white">KeyBay</h1>
                <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[11px] font-semibold text-indigo-300 border border-indigo-400/30">
                  Tekion ARC Safety Net
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                PII Scrubbing • NHTSA + Gemini • 3-Store Sync • Deterministic Locks
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <nav className="flex rounded-lg border border-slate-800 bg-slate-900 p-1">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                    activeTab === tab.id
                      ? "bg-indigo-600 text-white"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium border ${
                wsConnected
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                  : "border-amber-500/40 bg-amber-500/15 text-amber-300"
              }`}
            >
              {wsConnected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              {wsConnected ? "Live WS Sync" : "Connecting WS"}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] p-4">
        {syncError && (
          <div className="mb-4 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            Backend connection notice: {syncError}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-8 text-center text-sm text-slate-400">
            Loading Tekion ARC Repair Orders & Parts Queue...
          </div>
        ) : activeTab === "split" ? (
          <SplitScreenDemoView ros={ros} queue={queue} />
        ) : activeTab === "mechanic" ? (
          <div className="mx-auto max-w-2xl">
            <MechanicView ros={ros} queue={queue} />
          </div>
        ) : activeTab === "advisor" ? (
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
