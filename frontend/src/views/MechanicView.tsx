import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CarFront,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cpu,
  Loader2,
  Search,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import { confirmMpiLookup, parseMpiPreview } from "../api/client";
import type {
  DemoScenarioPreset,
  ParsePreviewResponse,
  QueueItem,
  RepairOrder,
  SystemTraceEvent,
} from "../types/keybay";
import {
  ApprovalBadge,
  BrandBadge,
  RoTypeBadge,
  SorStatusBadge,
} from "../components/StatusBadge";
import { formatSentDayAndTime } from "../utils/dateTime";

interface MechanicViewProps {
  ros: RepairOrder[];
  queue: QueueItem[];
  presentationMode?: boolean;
  demoPreset?: DemoScenarioPreset | null;
  onTraceEvent?: (
    stage: SystemTraceEvent["stage"],
    title: string,
    detail: string,
  ) => void;
}

export function MechanicView({
  ros,
  queue,
  presentationMode = false,
  demoPreset = null,
  onTraceEvent,
}: MechanicViewProps) {
  const [selectedRoId, setSelectedRoId] = useState<number>(0);
  const [roSearch, setRoSearch] = useState("");
  const [rawNote, setRawNote] = useState("");
  const [preview, setPreview] = useState<ParsePreviewResponse | null>(null);
  const [parseMs, setParseMs] = useState<number | null>(null);
  const [lastLookupSummary, setLastLookupSummary] = useState<string | null>(null);
  const [selectedSku, setSelectedSku] = useState("");
  const [busyParse, setBusyParse] = useState(false);
  const [busyConfirm, setBusyConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [expandedStatusId, setExpandedStatusId] = useState<string | null>(null);

  useEffect(() => {
    if (!demoPreset) return;
    const match = ros.find((r) => r.ro_number === demoPreset.roNumber);
    if (match) {
      setSelectedRoId(match.id);
    }
    setRoSearch("");
    setRawNote(demoPreset.note);
    setPreview(null);
    setError(null);
    setSuccessMsg(null);
    setLastLookupSummary(null);
  }, [demoPreset, ros]);

  const selectedRo = ros.find((r) => r.id === selectedRoId) ?? null;

  const query = roSearch.trim().toLowerCase();
  const filteredRos = query
    ? ros.filter((ro) => {
        const searchable = [
          ro.ro_number,
          ro.bay_number,
          String(ro.vehicle_year),
          ro.vehicle_make,
          ro.vehicle_model,
          ro.vehicle_trim,
          ro.vin,
          ro.ro_type === "OEM_WARRANTY" ? "oem warranty" : "customer pay",
        ]
          .join(" ")
          .toLowerCase();
        return searchable.includes(query);
      })
    : [];

  const handleParsePreview = async () => {
    if (!selectedRoId || !rawNote.trim()) return;
    setError(null);
    setSuccessMsg(null);
    setLastLookupSummary(null);
    setBusyParse(true);
    const t0 = performance.now();
    try {
      const result = await parseMpiPreview(selectedRoId, rawNote);
      const elapsed = Math.round(performance.now() - t0);
      setParseMs(elapsed);
      setPreview(result);
      setSelectedSku(result.matched_sku);
      onTraceEvent?.(
        "AI_PARSE",
        "AI Parse + PII Scrub",
        `${result.ro_number}: scrubbed ${result.redacted_count} PII, VIN (${result.vin_decoded.source}) + Gemini matched ${result.matched_sku} in ${elapsed}ms`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse note.");
    } finally {
      setBusyParse(false);
    }
  };

  const handleConfirmSubmit = async () => {
    if (!preview) return;
    setError(null);
    setBusyConfirm(true);
    const t0 = performance.now();
    try {
      const created = await confirmMpiLookup({
        ro_id: preview.ro_id,
        scrubbed_note: preview.scrubbed_note,
        confirmed_sku: selectedSku || preview.matched_sku,
        parsed_part_name: preview.matched_part_name,
        parsed_position: preview.parsed_part.position ?? "unspecified",
        parsed_symptom: preview.parsed_part.symptom ?? "",
        urgency: preview.parsed_part.urgency ?? "recommended",
        trim_confidence: preview.trim_confidence,
        vin_decoded: preview.vin_decoded,
      });
      const elapsed = Math.round(performance.now() - t0);
      const bestStore =
        created.store_quotes.find((q) => q.store_id === created.selected_store_id) ??
        created.store_quotes[0];
      const summary = `Checked ${created.store_quotes.length} stores in ${elapsed}ms → #1 ${
        bestStore?.is_main ? "Main Shop" : bestStore?.store_name ?? "Best Store"
      } ($${bestStore?.total_cost.toFixed(2) ?? "—"}, ${bestStore?.eta_minutes ?? 0}m)`;
      setLastLookupSummary(summary);
      setSuccessMsg(
        `Submitted ${created.matched_sku} for ${created.ro_number} — synced live!`,
      );
      onTraceEvent?.("STORE_SYNC", "Parallel Store Lookup", `${created.ro_number}: ${summary}`);
      setPreview(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to confirm lookup.");
    } finally {
      setBusyConfirm(false);
    }
  };

  const skuOptions = preview
    ? [
        {
          sku: preview.matched_sku,
          name: preview.matched_part_name,
          part_brand_type: preview.part_brand_type,
        },
        ...preview.alternatives,
      ]
    : [];

  const confidencePct = preview ? Math.round(preview.trim_confidence * 100) : 0;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-800/90 bg-[#111822] shadow-card">
      <header className="flex items-center justify-between border-b border-slate-800 bg-gradient-to-r from-[#141E2B] via-[#111822] to-[#132030] px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/30 shadow-sm">
            <Wrench className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-sky-300 ring-1 ring-sky-400/25">
                Step 01
              </span>
              <h2 className="text-sm font-bold tracking-tight text-white">
                Mechanic Tablet
              </h2>
            </div>
            <p className="text-[11px] font-medium text-slate-400">
              Inspection intake, PII scrub &amp; AI SKU match
            </p>
          </div>
        </div>
        <span className="rounded-full bg-slate-800/90 px-2.5 py-1 text-[11px] font-bold text-slate-200 ring-1 ring-slate-700 tabular-nums">
          {ros.length} ROs
        </span>
      </header>

      <div className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold text-slate-200">
              Find Repair Order (Tekion ARC)
            </label>
            {query && (
              <span className="text-[11px] font-semibold text-sky-300 tabular-nums">
                {filteredRos.length} found
              </span>
            )}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={roSearch}
              onChange={(e) => setRoSearch(e.target.value)}
              placeholder="Search by RO#, Bay, Car, or VIN..."
              className="w-full rounded-xl border border-slate-700/80 bg-[#0B1017] py-2.5 pl-9 pr-9 text-xs text-slate-100 placeholder:text-slate-500 transition focus:border-sky-400 focus:bg-[#0E151F] focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
            {roSearch && (
              <button
                type="button"
                onClick={() => setRoSearch("")}
                aria-label="Clear RO search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {query && (
            <div className="kb-scroll max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-slate-700/80 bg-[#0B1017] p-1.5 shadow-sm">
              {filteredRos.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-700 bg-[#111822] px-3 py-2.5 text-center text-xs text-slate-400">
                  No matching Repair Orders for &ldquo;{roSearch}&rdquo;
                </div>
              ) : (
                filteredRos.map((ro) => {
                  const isSelected = ro.id === selectedRoId;
                  return (
                    <button
                      key={ro.id}
                      type="button"
                      onClick={() => {
                        setSelectedRoId(ro.id);
                        setRoSearch("");
                        setPreview(null);
                        setSuccessMsg(null);
                      }}
                      className={`w-full rounded-xl border px-3 py-2 text-left transition ${
                        isSelected
                          ? "border-sky-400/60 bg-sky-500/15 ring-1 ring-sky-400/30"
                          : "border-slate-800 bg-[#141D29] hover:border-slate-600 hover:bg-[#192433]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">
                          {ro.ro_number} • {ro.bay_number}
                        </span>
                        <RoTypeBadge roType={ro.ro_type} />
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                        <span className="truncate">
                          {ro.vehicle_year} {ro.vehicle_make} {ro.vehicle_model} {ro.vehicle_trim}
                        </span>
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-300">
                          …{ro.vin.slice(-6)}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}

          {selectedRo && (
            <div className="rounded-xl border border-sky-400/25 bg-gradient-to-br from-[#162231] to-[#111A25] p-3 text-white shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/30">
                    <CarFront className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-bold truncate">
                      <span className="font-mono text-sky-300">{selectedRo.ro_number}</span>
                      <span className="text-slate-600">•</span>
                      <span>{selectedRo.bay_number}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium text-slate-300 truncate">
                      {selectedRo.vehicle_year} {selectedRo.vehicle_make} {selectedRo.vehicle_model}{" "}
                      {selectedRo.vehicle_trim}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <RoTypeBadge roType={selectedRo.ro_type} />
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRoId(0);
                      setPreview(null);
                      setSuccessMsg(null);
                    }}
                    aria-label="Clear selected RO"
                    className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-2 text-[10px] text-slate-400">
                <span>Mechanic: {selectedRo.mechanic_name}</span>
                <span className="font-mono text-slate-400">VIN …{selectedRo.vin.slice(-6)}</span>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold text-slate-200">
              Messy Inspection Note
            </label>
            <span className="text-[10px] font-medium text-slate-400">
              PII scrubbed before AI
            </span>
          </div>
          <textarea
            rows={3}
            value={rawNote}
            onChange={(e) => setRawNote(e.target.value)}
            placeholder="e.g. front right strut leaking, call John 555-0192"
            className="w-full rounded-xl border border-slate-700/80 bg-[#0B1017] px-3.5 py-2.5 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 transition focus:border-sky-400 focus:bg-[#0E151F] focus:outline-none focus:ring-2 focus:ring-sky-500/20"
          />
        </div>

        <button
          type="button"
          onClick={handleParsePreview}
          disabled={busyParse || !selectedRoId || !rawNote.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-sky-400 active:translate-y-px disabled:opacity-40 disabled:cursor-not-allowed disabled:active:translate-y-0"
        >
          {busyParse ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-950" />
          ) : (
            <Sparkles className="h-3.5 w-3.5 text-slate-950" />
          )}
          {busyParse ? "Scrubbing, Decoding VIN & Parsing..." : "Review"}
        </button>

        {presentationMode && (busyParse || busyConfirm) && (
          <div className="space-y-2 rounded-xl border border-sky-400/30 bg-sky-500/10 p-3.5 text-[11px] text-slate-200">
            <div className="flex items-center gap-1.5 font-bold text-sky-300">
              <Cpu className="h-3.5 w-3.5 text-kb-orange animate-pulse" />
              Live AI &amp; Search Pipeline
            </div>
            {busyParse ? (
              <div className="space-y-1.5 text-slate-300">
                <div className="flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
                  <span>1. Scrubbing customer PII locally with regex...</span>
                </div>
                <div className="flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-kb-orange" />
                  <span>2. Running NHTSA VIN decode + Gemini structured JSON in parallel...</span>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-slate-300">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-kb-orange" />
                <span>3. Searching Main Shop &amp; Sister Stores in parallel (asyncio.gather)...</span>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200 shadow-sm">
            <AlertTriangle className="h-4 w-4 shrink-0 text-kb-orange mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="space-y-1 rounded-xl border border-emerald-400/30 bg-emerald-500/15 p-3 text-xs text-emerald-200 shadow-sm">
            <div className="flex items-start gap-2 font-semibold">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
              <span>{successMsg}</span>
            </div>
            {presentationMode && lastLookupSummary && (
              <div className="pl-6 font-mono text-[10px] text-emerald-300">
                ✓ {lastLookupSummary}
              </div>
            )}
          </div>
        )}

        {preview && (
          <div className="space-y-3 rounded-xl border border-sky-400/30 bg-[#0E1621] p-3.5 shadow-sm">
            {presentationMode && (
              <div className="space-y-1 rounded-lg border border-slate-700/80 bg-[#090E14] px-3 py-2 text-[10px] text-slate-300">
                <div className="font-bold text-white flex items-center justify-between">
                  <span>AI Pipeline Trace (Read-Only JSON)</span>
                  {parseMs !== null && (
                    <span className="font-mono text-sky-300 tabular-nums">{parseMs}ms</span>
                  )}
                </div>
                <div>
                  ✓ Step 1 Regex Scrub: {preview.redacted_count} PII item(s) stripped locally
                </div>
                <div>
                  ✓ Step 2 Gemini + NHTSA:{" "}
                  <code className="rounded bg-slate-800 px-1 py-0.5 text-sky-200">
                    {preview.parsed_part.part_name}
                  </code>{" "}
                  ({preview.parsed_part.position}) → {preview.matched_sku}
                </div>
                <div>
                  ✓ Step 3 Warranty Filter:{" "}
                  {preview.ro_type === "OEM_WARRANTY"
                    ? "OEM-only catalog applied"
                    : "OEM + Aftermarket eligible"}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-300 ring-1 ring-inset ring-emerald-400/30">
                <ShieldCheck className="h-3.5 w-3.5" />
                PII Scrubbed ({preview.redacted_count} redacted)
              </span>
              <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                Trim Match:{" "}
                <strong className={confidencePct >= 85 ? "text-emerald-300" : "text-amber-300"}>
                  {confidencePct}%
                </strong>
              </span>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  confidencePct >= 85 ? "bg-emerald-400" : "bg-kb-orange"
                }`}
                style={{ width: `${confidencePct}%` }}
              />
            </div>

            <div className="rounded-lg border border-slate-700/80 bg-[#090E14] px-3 py-2 font-mono text-[11px] text-slate-200">
              {preview.scrubbed_note}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
              <span>
                VIN ({preview.vin_decoded.source}):{" "}
                <strong className="text-slate-100">
                  {preview.vin_decoded.year} {preview.vin_decoded.make} {preview.vin_decoded.model}{" "}
                  {preview.vin_decoded.trim}
                </strong>
              </span>
              <BrandBadge brand={preview.part_brand_type} />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-slate-200">
                Confirm or Edit Matched Part SKU
              </label>
              <select
                value={selectedSku}
                onChange={(e) => setSelectedSku(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-[#090E14] px-3 py-2 text-xs font-medium text-slate-100 shadow-sm focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              >
                {skuOptions.map((opt) => (
                  <option key={opt.sku} value={opt.sku}>
                    {opt.sku} — {opt.name} ({opt.part_brand_type})
                  </option>
                ))}
              </select>
              <p className="rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-300 ring-1 ring-inset ring-amber-400/25">
                {preview.warranty_rule_hint}
              </p>
            </div>

            <button
              type="button"
              onClick={handleConfirmSubmit}
              disabled={busyConfirm}
              className="w-full rounded-xl bg-kb-orange px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#f0693a] active:translate-y-px disabled:opacity-45"
            >
              {busyConfirm ? "Searching Stores..." : "Confirm & Submit (Sync 3 Screens)"}
            </button>
          </div>
        )}

        <div className="mt-1 space-y-2.5 border-t border-slate-800 pt-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Bay Live Status
            </h3>
            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-300 tabular-nums">
              {queue.length}
            </span>
          </div>

          {queue.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-700 bg-[#0D131C] px-3 py-5 text-center text-xs text-slate-400">
              No requests submitted yet.
            </div>
          ) : (
            <div className="kb-scroll space-y-2 max-h-64 overflow-y-auto pr-1">
              {queue.map((item) => {
                const isExpanded = expandedStatusId === item.id;
                const { day, time } = formatSentDayAndTime(item.created_at);
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border transition ${
                      isExpanded
                        ? "border-sky-400/50 bg-sky-500/10 shadow-sm"
                        : "border-slate-800 bg-[#151E2B] hover:border-slate-700"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedStatusId(isExpanded ? null : item.id)}
                      className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-xs"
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

                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4 shrink-0 text-sky-300" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="grid grid-cols-3 gap-2.5 border-t border-slate-800 bg-[#0E151E] px-3 py-2.5 text-xs rounded-b-xl">
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Status
                          </div>
                          <div className="mt-1 flex flex-wrap gap-1">
                            <SorStatusBadge status={item.status} />
                            <ApprovalBadge status={item.customer_approval_status} />
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            ETA
                          </div>
                          <div className="mt-1 font-semibold text-slate-100 tabular-nums">
                            {item.eta_minutes === null
                              ? "Pending"
                              : item.eta_minutes === 0
                                ? "In-house (0m)"
                                : `${item.eta_minutes} min`}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {item.selected_store_code ?? "—"}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Cost
                          </div>
                          <div className="mt-1 font-extrabold text-orange-300 tabular-nums">
                            {item.total_cost !== null ? `$${item.total_cost.toFixed(2)}` : "—"}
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
      </div>
    </section>
  );
}
