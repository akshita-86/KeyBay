import type { ApprovalStatus, PartBrandType, RoType, SorStatus } from "../types/keybay";

export function RoTypeBadge({ roType }: { roType: RoType }) {
  const isWarranty = roType === "OEM_WARRANTY";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${
        isWarranty
          ? "bg-kb-orange/10 text-kb-rust ring-kb-orange/35"
          : "bg-kb-ice/35 text-kb-navy ring-kb-ice"
      }`}
    >
      {isWarranty ? "OEM Warranty" : "Customer Pay"}
    </span>
  );
}

export function ApprovalBadge({ status }: { status: ApprovalStatus }) {
  const styles: Record<ApprovalStatus, string> = {
    APPROVED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    DECLINED: "bg-rose-50 text-rose-700 ring-rose-200",
    PENDING: "bg-kb-ice/25 text-kb-steel ring-kb-ice/70",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${styles[status]}`}
    >
      Customer: {status}
    </span>
  );
}

export function SorStatusBadge({ status }: { status: SorStatus }) {
  const styles: Record<SorStatus, string> = {
    ORDERED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    HELD: "bg-kb-orange/10 text-kb-rust ring-kb-orange/35",
    QUEUED: "bg-kb-ice/35 text-kb-steel ring-kb-ice",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${styles[status]}`}
    >
      {status}
    </span>
  );
}

export function BrandBadge({ brand }: { brand: PartBrandType }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wide border ${
        brand === "OEM"
          ? "bg-kb-ice/35 text-kb-navy border-kb-ice"
          : "bg-kb-orange/10 text-kb-rust border-kb-orange/30"
      }`}
    >
      {brand}
    </span>
  );
}
