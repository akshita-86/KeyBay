import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Search,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import { confirmMpiLookup, parseMpiPreview } from "../api/client";
import type { ParsePreviewResponse, QueueItem, RepairOrder } from "../types/keybay";
import {
  ApprovalBadge,
  BrandBadge,
  RoTypeBadge,
  SorStatusBadge,
} from "../components/StatusBadge";

function formatSentDayAndTime(isoTimestamp: string): { day: string; time: string } {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return { day: "—", time: "—" };
  }
  const day = date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const time = date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
  return { day, time };
}

interface MechanicViewProps {
  ros: RepairOrder[];
  queue: QueueItem[];
}

export function MechanicView({ ros, queue }: MechanicViewProps) {
  const [selectedRoId, setSelectedRoId] = useState<number>(0);
  const [roSearch, setRoSearch] = useState("");
  const [rawNote, setRawNote] = useState("");
  const [preview, setPreview] = useState<ParsePreviewResponse | null>(null);
  const [selectedSku, setSelectedSku] = useState("");
  const [busyParse, setBusyParse] = useState(false);
  const [busyConfirm, setBusyConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [expandedStatusId, setExpandedStatusId] = useState<string | null>(null);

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
    setBusyParse(true);
    try {
      const result = await parseMpiPreview(selectedRoId, rawNote);
      setPreview(result);
      setSelectedSku(result.matched_sku);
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
      setSuccessMsg(
        `Submitted ${created.matched_sku} for ${created.ro_number} — synced to Advisor & Parts!`,
      );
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

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
      <header className="flex items-center justify-between border-b border-slate-800 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-sky-500/20 p-1.5 text-sky-300">
            <Wrench className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-bold text-white">Mechanic Tablet</h2>
        </div>
      </header>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="block text-xs font-medium text-slate-300">
            Find Repair Order (Tekion ARC)
          </label>
          {query && (
            <span className="text-[11px] text-slate-400">
              {filteredRos.length} found
            </span>
          )}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={roSearch}
            onChange={(e) => setRoSearch(e.target.value)}
            placeholder="Search by RO#, Bay, Car, or VIN..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 py-1.5 pl-8 pr-7 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
          {roSearch && (
            <button
              type="button"
              onClick={() => setRoSearch("")}
              aria-label="Clear RO search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {query && (
          <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
            {filteredRos.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-700 px-3 py-2 text-center text-xs text-slate-400">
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
                    className={`w-full rounded-lg border px-2.5 py-2 text-left transition ${
                      isSelected
                        ? "border-sky-400 bg-sky-500/15 ring-1 ring-sky-400/40"
                        : "border-slate-800 bg-slate-950/70 hover:border-slate-600"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">
                        {ro.ro_number} • {ro.bay_number}
                      </span>
                      <RoTypeBadge roType={ro.ro_type} />
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span className="truncate">
                        {ro.vehicle_year} {ro.vehicle_make} {ro.vehicle_model} {ro.vehicle_trim}
                      </span>
                      <span className="font-mono text-[10px] text-slate-500">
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
          <div className="flex items-center justify-between gap-2 rounded-lg border border-sky-400/50 bg-sky-500/10 px-2.5 py-2 text-xs">
            <div className="min-w-0">
              <div className="font-bold text-white truncate">
                {selectedRo.ro_number} • {selectedRo.bay_number}
              </div>
              <div className="text-[11px] text-slate-300 truncate">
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
                className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <label className="block text-xs font-medium text-slate-300">
          Messy Inspection Note
        </label>
        <textarea
          rows={3}
          value={rawNote}
          onChange={(e) => setRawNote(e.target.value)}
          placeholder="e.g. front right strut leaking, call John 555-0192"
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
        />
      </div>

      <button
        type="button"
        onClick={handleParsePreview}
        disabled={busyParse || !selectedRoId || !rawNote.trim()}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-sky-500 disabled:opacity-50"
      >
        <Sparkles className="h-3.5 w-3.5" />
        {busyParse ? "Scrubbing, Decoding VIN & Parsing..." : "Review"}
      </button>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-start gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2.5 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}

      {preview && (
        <div className="space-y-3 rounded-lg border border-sky-500/30 bg-slate-950/90 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              PII Scrubbed ({preview.redacted_count} redacted)
            </span>
            <span className="text-[11px] text-slate-400">
              Trim Confidence:{" "}
              <strong
                className={
                  preview.trim_confidence >= 0.85 ? "text-emerald-300" : "text-amber-300"
                }
              >
                {Math.round(preview.trim_confidence * 100)}%
              </strong>
            </span>
          </div>

          <div className="rounded bg-slate-900 px-2.5 py-1.5 font-mono text-[11px] text-slate-300">
            {preview.scrubbed_note}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
            <span>
              VIN ({preview.vin_decoded.source}):{" "}
              <strong className="text-white">
                {preview.vin_decoded.year} {preview.vin_decoded.make} {preview.vin_decoded.model}{" "}
                {preview.vin_decoded.trim}
              </strong>
            </span>
            <BrandBadge brand={preview.part_brand_type} />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-slate-300">
              Confirm or Edit Matched Part SKU
            </label>
            <select
              value={selectedSku}
              onChange={(e) => setSelectedSku(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
            >
              {skuOptions.map((opt) => (
                <option key={opt.sku} value={opt.sku}>
                  {opt.sku} — {opt.name} ({opt.part_brand_type})
                </option>
              ))}
            </select>
            <p className="text-[11px] text-amber-300/90">{preview.warranty_rule_hint}</p>
          </div>

          <button
            type="button"
            onClick={handleConfirmSubmit}
            disabled={busyConfirm}
            className="w-full rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            {busyConfirm ? "Looking up 3 Stores..." : "Confirm & Submit (Sync 3 Screens)"}
          </button>
        </div>
      )}

      <div className="mt-1 space-y-1.5 border-t border-slate-800 pt-2.5">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Bay Live Status ({queue.length})
        </h3>
        {queue.length === 0 ? (
          <p className="text-xs text-slate-500">No requests submitted yet.</p>
        ) : (
          <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
            {queue.map((item) => {
              const isExpanded = expandedStatusId === item.id;
              const { day, time } = formatSentDayAndTime(item.created_at);
              return (
                <div
                  key={item.id}
                  className={`rounded-lg border transition ${
                    isExpanded
                      ? "border-sky-500/50 bg-slate-950"
                      : "border-slate-800 bg-slate-950/70 hover:border-slate-700"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedStatusId(isExpanded ? null : item.id)}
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
                        <span className="rounded bg-sky-500/20 px-1.5 py-0.5 font-mono text-[11px] font-bold text-sky-300">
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

                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="grid grid-cols-3 gap-2 border-t border-slate-800/80 bg-slate-900/60 px-2.5 py-2 text-xs">
                      <div>
                        <div className="text-[10px] uppercase tracking-wide text-slate-400">
                          Status
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1">
                          <SorStatusBadge status={item.status} />
                          <ApprovalBadge status={item.customer_approval_status} />
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase tracking-wide text-slate-400">
                          ETA
                        </div>
                        <div className="mt-1 font-semibold text-slate-100">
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
                        <div className="text-[10px] uppercase tracking-wide text-slate-400">
                          Cost
                        </div>
                        <div className="mt-1 font-bold text-emerald-300">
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
