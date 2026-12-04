import type { ApprovalStatus, PartBrandType, RoType, SorStatus } from "../types/keybay";

export function RoTypeBadge({ roType }: { roType: RoType }) {
  const isWarranty = roType === "OEM_WARRANTY";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
        isWarranty
          ? "bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40"
          : "bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40"
      }`}
    >
      {isWarranty ? "OEM Warranty" : "Customer Pay"}
    </span>
  );
}

export function ApprovalBadge({ status }: { status: ApprovalStatus }) {
  const styles: Record<ApprovalStatus, string> = {
    APPROVED: "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40",
    DECLINED: "bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/40",
    PENDING: "bg-slate-700/80 text-slate-300 ring-1 ring-slate-500/40",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${styles[status]}`}>
      Customer: {status}
    </span>
  );
}

export function SorStatusBadge({ status }: { status: SorStatus }) {
  const styles: Record<SorStatus, string> = {
    ORDERED: "bg-emerald-600/25 text-emerald-300 ring-1 ring-emerald-400/50",
    HELD: "bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40",
    QUEUED: "bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-400/40",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${styles[status]}`}>
      {status}
    </span>
  );
}

export function BrandBadge({ brand }: { brand: PartBrandType }) {
  return (
    <span
      className={`inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-bold tracking-wide ${
        brand === "OEM"
          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
          : "bg-purple-500/20 text-purple-300 border border-purple-500/40"
      }`}
    >
      {brand}
    </span>
  );
}
