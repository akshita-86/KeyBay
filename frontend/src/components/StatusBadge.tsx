import type { ApprovalStatus, PartBrandType, RoType, SorStatus } from "../types/keybay";

export function RoTypeBadge({ roType }: { roType: RoType }) {
  const isWarranty = roType === "OEM_WARRANTY";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
        isWarranty
          ? "bg-amber-500/15 text-amber-300 ring-amber-400/30"
          : "bg-sky-500/15 text-sky-300 ring-sky-400/30"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isWarranty ? "bg-kb-orange" : "bg-sky-400"
        }`}
      />
      {isWarranty ? "OEM Warranty" : "Customer Pay"}
    </span>
  );
}

export function ApprovalBadge({ status }: { status: ApprovalStatus }) {
  const styles: Record<ApprovalStatus, string> = {
    APPROVED: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/30",
    DECLINED: "bg-rose-500/15 text-rose-300 ring-rose-400/30",
    PENDING: "bg-slate-700/60 text-slate-300 ring-slate-600/80",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${styles[status]}`}
    >
      Customer: {status}
    </span>
  );
}

export function SorStatusBadge({ status }: { status: SorStatus }) {
  const styles: Record<SorStatus, string> = {
    ORDERED: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/30",
    HELD: "bg-amber-500/15 text-amber-300 ring-amber-400/30",
    QUEUED: "bg-sky-500/15 text-sky-300 ring-sky-400/30",
  };
  const dotStyles: Record<SorStatus, string> = {
    ORDERED: "bg-emerald-400",
    HELD: "bg-amber-400",
    QUEUED: "bg-sky-400",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${styles[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotStyles[status]}`} />
      {status}
    </span>
  );
}

export function BrandBadge({ brand }: { brand: PartBrandType }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ring-1 ring-inset ${
        brand === "OEM"
          ? "bg-sky-500/20 text-sky-200 ring-sky-400/35"
          : "bg-kb-orange/20 text-orange-300 ring-kb-orange/35"
      }`}
    >
      {brand}
    </span>
  );
}
