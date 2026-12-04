import { useEffect, useState } from "react";
import { ShieldCheck, Sparkles, Wrench, CheckCircle2, AlertTriangle } from "lucide-react";
import { confirmMpiLookup, parseMpiPreview } from "../api/client";
import type { ParsePreviewResponse, QueueItem, RepairOrder } from "../types/keybay";
import { BrandBadge, RoTypeBadge, SorStatusBadge } from "../components/StatusBadge";

interface MechanicViewProps {
  ros: RepairOrder[];
  queue: QueueItem[];
}

const SAMPLE_NOTES = [
  "front right strut leaking oil, call John 555-0192",
  "front brake pads squeaking badly, tell Mrs. Miller",
  "alternator whining & battery light on, email bob@example.com",
];

export function MechanicView({ ros, queue }: MechanicViewProps) {
  const [selectedRoId, setSelectedRoId] = useState<number>(0);
  const [rawNote, setRawNote] = useState(SAMPLE_NOTES[0]);
  const [preview, setPreview] = useState<ParsePreviewResponse | null>(null);
  const [selectedSku, setSelectedSku] = useState("");
  const [busyParse, setBusyParse] = useState(false);
  const [busyConfirm, setBusyConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (ros.length > 0 && selectedRoId === 0) {
      setSelectedRoId(ros[0].id);
    }
  }, [ros, selectedRoId]);

  const selectedRo = ros.find((r) => r.id === selectedRoId) ?? null;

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
          <div>
            <h2 className="text-sm font-bold text-white">Mechanic Tablet</h2>
            <p className="text-[11px] text-slate-400">Step 1: MPI Note Parse & VIN Match</p>
          </div>
        </div>
        {selectedRo && <RoTypeBadge roType={selectedRo.ro_type} />}
      </header>

      <div className="space-y-2">
        <label className="block text-xs font-medium text-slate-300">
          Select Repair Order (Tekion ARC)
        </label>
        <select
          value={selectedRoId}
          onChange={(e) => {
            setSelectedRoId(Number(e.target.value));
            setPreview(null);
            setSuccessMsg(null);
          }}
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
        >
          {ros.map((ro) => (
            <option key={ro.id} value={ro.id}>
              {ro.ro_number} • {ro.bay_number} • {ro.vehicle_year} {ro.vehicle_make}{" "}
              {ro.vehicle_model} ({ro.ro_type === "OEM_WARRANTY" ? "OEM Warranty" : "Customer Pay"})
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-slate-300">Messy Inspection Note</label>
          <span className="text-[10px] text-slate-400">PII auto-scrubbed before Gemini</span>
        </div>
        <textarea
          rows={3}
          value={rawNote}
          onChange={(e) => setRawNote(e.target.value)}
          placeholder="e.g. front right strut leaking, call John 555-0192"
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
        />
        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_NOTES.map((sample, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setRawNote(sample)}
              className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-1 text-[10px] text-slate-300 hover:border-sky-500/60 hover:text-white"
            >
              Sample {idx + 1}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={handleParsePreview}
        disabled={busyParse || !selectedRoId || !rawNote.trim()}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-sky-500 disabled:opacity-50"
      >
        <Sparkles className="h-3.5 w-3.5" />
        {busyParse ? "Scrubbing, Decoding VIN & Parsing..." : "Parse & Preview"}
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
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {queue.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-slate-200 truncate">
                    {item.ro_number} • {item.matched_sku}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {item.selected_store_code ?? "Pending"} •{" "}
                    {item.eta_minutes === 0 ? "In-house" : `${item.eta_minutes}m ETA`}
                  </div>
                </div>
                <SorStatusBadge status={item.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
