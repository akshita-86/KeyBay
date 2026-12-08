import { useEffect, useState } from "react";
import {
  AlertTriangle,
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
    <section className="flex flex-col gap-3.5 rounded-2xl border border-kb-ice/70 border-t-4 border-t-kb-steel bg-white/85 p-4 shadow-sm backdrop-blur-md">
      <header className="flex items-center justify-between border-b border-kb-ice/40 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl bg-kb-ice/35 p-2 text-kb-navy ring-1 ring-kb-ice">
            <Wrench className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-bold text-kb-navy">Mechanic Tablet</h2>
        </div>
      </header>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="block text-xs font-semibold text-kb-navy">
            Find Repair Order (Tekion ARC)
          </label>
          {query && (
            <span className="text-[11px] font-medium text-kb-steel">
              {filteredRos.length} found
            </span>
          )}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-kb-steel" />
          <input
            type="text"
            value={roSearch}
            onChange={(e) => setRoSearch(e.target.value)}
            placeholder="Search by RO#, Bay, Car, or VIN..."
            className="w-full rounded-xl border border-kb-ice/80 bg-[#F8FBFD] py-2 pl-8 pr-8 text-xs text-kb-navy placeholder:text-kb-steel/60 focus:border-kb-steel focus:bg-white focus:outline-none focus:ring-2 focus:ring-kb-ice/40"
          />
          {roSearch && (
            <button
              type="button"
              onClick={() => setRoSearch("")}
              aria-label="Clear RO search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-kb-steel hover:text-kb-navy"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {query && (
          <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
            {filteredRos.length === 0 ? (
              <div className="rounded-xl border border-dashed border-kb-ice bg-white/70 px-3 py-2 text-center text-xs text-kb-graphite">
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
                        ? "border-kb-steel bg-kb-ice/35 ring-1 ring-kb-ice"
                        : "border-kb-ice/60 bg-white hover:border-kb-steel/60 hover:bg-kb-ice/15"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-kb-navy">
                        {ro.ro_number} • {ro.bay_number}
                      </span>
                      <RoTypeBadge roType={ro.ro_type} />
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-kb-graphite">
                      <span className="truncate">
                        {ro.vehicle_year} {ro.vehicle_make} {ro.vehicle_model} {ro.vehicle_trim}
                      </span>
                      <span className="font-mono text-[10px] text-kb-steel">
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
          <div className="flex items-center justify-between gap-2 rounded-xl border border-kb-ice bg-kb-ice/25 px-3 py-2 text-xs">
            <div className="min-w-0">
              <div className="font-bold text-kb-navy truncate">
                {selectedRo.ro_number} • {selectedRo.bay_number}
              </div>
              <div className="text-[11px] text-kb-graphite truncate">
                {selectedRo.vehicle_year} {selectedRo.vehicle_make} {selectedRo.vehicle_model}{" "}
                {selectedRo.vehicle_trim}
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
                className="rounded-lg p-1 text-kb-steel hover:bg-white hover:text-kb-navy"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-kb-navy">
          Messy Inspection Note
        </label>
        <textarea
          rows={3}
          value={rawNote}
          onChange={(e) => setRawNote(e.target.value)}
          placeholder="e.g. front right strut leaking, call John 555-0192"
          className="w-full rounded-xl border border-kb-ice/80 bg-[#F8FBFD] px-3 py-2 text-xs text-kb-navy placeholder:text-kb-steel/60 focus:border-kb-steel focus:bg-white focus:outline-none focus:ring-2 focus:ring-kb-ice/40"
        />
      </div>

      <button
        type="button"
        onClick={handleParsePreview}
        disabled={busyParse || !selectedRoId || !rawNote.trim()}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-kb-steel px-3.5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-kb-navy disabled:opacity-45"
      >
        <Sparkles className="h-3.5 w-3.5" />
        {busyParse ? "Scrubbing, Decoding VIN & Parsing..." : "Review"}
      </button>

      {presentationMode && (busyParse || busyConfirm) && (
        <div className="space-y-1.5 rounded-xl border border-kb-ice bg-kb-ice/20 p-3 text-[11px] text-kb-navy">
          <div className="flex items-center gap-1.5 font-bold text-kb-steel">
            <Cpu className="h-3.5 w-3.5 text-kb-orange animate-pulse" />
            Live AI &amp; Search Pipeline
          </div>
          {busyParse ? (
            <div className="space-y-1 text-kb-graphite">
              <div className="flex items-center gap-1.5">
                <Loader2 className="h-3 w-3 animate-spin text-kb-steel" />
                <span>1. Scrubbing customer PII locally with regex...</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Loader2 className="h-3 w-3 animate-spin text-kb-orange" />
                <span>2. Running NHTSA VIN decode + Gemini structured JSON in parallel...</span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-kb-graphite">
              <Loader2 className="h-3 w-3 animate-spin text-kb-orange" />
              <span>3. Searching Main Shop &amp; Sister Stores in parallel (asyncio.gather)...</span>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-kb-orange/40 bg-kb-orange/10 p-2.5 text-xs text-kb-rust">
          <AlertTriangle className="h-4 w-4 shrink-0 text-kb-orange" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="space-y-1 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-700">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
          {presentationMode && lastLookupSummary && (
            <div className="pl-6 font-mono text-[10px] text-emerald-800">
              ✓ {lastLookupSummary}
            </div>
          )}
        </div>
      )}

      {preview && (
        <div className="space-y-3 rounded-xl border border-kb-ice bg-gradient-to-br from-kb-ice/25 to-white p-3.5">
          {presentationMode && (
            <div className="space-y-1 rounded-lg border border-kb-ice/70 bg-white/90 p-2 text-[10px] text-kb-graphite">
              <div className="font-bold text-kb-navy flex items-center justify-between">
                <span>AI Pipeline Trace (Read-Only JSON)</span>
                {parseMs !== null && <span className="font-mono text-kb-steel">{parseMs}ms</span>}
              </div>
              <div>
                ✓ Step 1 Regex Scrub: {preview.redacted_count} PII item(s) stripped locally
              </div>
              <div>
                ✓ Step 2 Gemini + NHTSA: <code>{preview.parsed_part.part_name}</code> (
                {preview.parsed_part.position}) → {preview.matched_sku}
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
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              PII Scrubbed ({preview.redacted_count} redacted)
            </span>
            <span className="text-[11px] font-medium text-kb-graphite">
              Trim Match:{" "}
              <strong className={confidencePct >= 85 ? "text-emerald-700" : "text-kb-rust"}>
                {confidencePct}%
              </strong>
            </span>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-kb-ice/50">
            <div
              className={`h-full rounded-full transition-all ${
                confidencePct >= 85 ? "bg-emerald-500" : "bg-kb-orange"
              }`}
              style={{ width: `${confidencePct}%` }}
            />
          </div>

          <div className="rounded-lg border border-kb-ice/70 bg-white px-2.5 py-1.5 font-mono text-[11px] text-kb-navy">
            {preview.scrubbed_note}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-kb-graphite">
            <span>
              VIN ({preview.vin_decoded.source}):{" "}
              <strong className="text-kb-navy">
                {preview.vin_decoded.year} {preview.vin_decoded.make} {preview.vin_decoded.model}{" "}
                {preview.vin_decoded.trim}
              </strong>
            </span>
            <BrandBadge brand={preview.part_brand_type} />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-kb-navy">
              Confirm or Edit Matched Part SKU
            </label>
            <select
              value={selectedSku}
              onChange={(e) => setSelectedSku(e.target.value)}
              className="w-full rounded-xl border border-kb-ice bg-white px-2.5 py-2 text-xs text-kb-navy focus:border-kb-steel focus:outline-none"
            >
              {skuOptions.map((opt) => (
                <option key={opt.sku} value={opt.sku}>
                  {opt.sku} — {opt.name} ({opt.part_brand_type})
                </option>
              ))}
            </select>
            <p className="text-[11px] font-medium text-kb-rust">
              {preview.warranty_rule_hint}
            </p>
          </div>

          <button
            type="button"
            onClick={handleConfirmSubmit}
            disabled={busyConfirm}
            className="w-full rounded-xl bg-kb-orange px-3.5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-kb-rust disabled:opacity-45"
          >
            {busyConfirm ? "Searching Stores..." : "Confirm & Submit (Sync 3 Screens)"}
          </button>
        </div>
      )}

      <div className="mt-1 space-y-2 border-t border-kb-ice/40 pt-3">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-kb-steel">
          Bay Live Status ({queue.length})
        </h3>
        {queue.length === 0 ? (
          <div className="rounded-xl border border-dashed border-kb-ice bg-white/70 px-3 py-4 text-center text-xs text-kb-graphite">
            No requests submitted yet.
          </div>
        ) : (
          <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
            {queue.map((item) => {
              const isExpanded = expandedStatusId === item.id;
              const { day, time } = formatSentDayAndTime(item.created_at);
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border transition ${
                    isExpanded
                      ? "border-kb-steel bg-kb-ice/20 shadow-xs"
                      : "border-kb-ice/70 bg-white hover:border-kb-steel/60"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedStatusId(isExpanded ? null : item.id)}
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
                        <span className="rounded-md bg-kb-ice/35 px-1.5 py-0.5 font-mono text-[11px] font-bold text-kb-navy ring-1 ring-kb-ice">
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

                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-kb-steel" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-kb-steel/60" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="grid grid-cols-3 gap-2 border-t border-kb-ice/60 bg-white/80 px-3 py-2.5 text-xs rounded-b-xl">
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-kb-steel">
                          Status
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1">
                          <SorStatusBadge status={item.status} />
                          <ApprovalBadge status={item.customer_approval_status} />
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-kb-steel">
                          ETA
                        </div>
                        <div className="mt-1 font-semibold text-kb-navy">
                          {item.eta_minutes === null
                            ? "Pending"
                            : item.eta_minutes === 0
                              ? "In-house (0m)"
                              : `${item.eta_minutes} min`}
                        </div>
                        <div className="text-[10px] text-kb-graphite">
                          {item.selected_store_code ?? "—"}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-kb-steel">
                          Cost
                        </div>
                        <div className="mt-1 font-bold text-kb-rust">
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
    </section>
  );
}
