interface KeycapButtonProps {
  shortcut: string;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "warning" | "danger";
}

export function KeycapButton({
  shortcut,
  label,
  onClick,
  disabled = false,
  variant = "secondary",
}: KeycapButtonProps) {
  const variantClasses: Record<NonNullable<KeycapButtonProps["variant"]>, string> = {
    primary:
      "bg-kb-orange hover:bg-kb-rust text-white border-kb-rust/50 shadow-xs",
    secondary:
      "bg-white hover:bg-kb-ice/20 text-kb-navy border-kb-ice shadow-xs",
    warning:
      "bg-kb-ice/25 hover:bg-kb-ice/45 text-kb-navy border-kb-ice shadow-xs",
    danger:
      "bg-rose-50 hover:bg-rose-100/80 text-rose-700 border-rose-200 shadow-xs",
  };

  const keycapClasses =
    variant === "primary"
      ? "bg-kb-rust/80 text-white border-white/30"
      : "bg-white text-kb-navy border-kb-steel/35 border-b-2";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-45 disabled:cursor-not-allowed ${variantClasses[variant]}`}
    >
      <kbd
        className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none ${keycapClasses}`}
      >
        {shortcut}
      </kbd>
      <span>{label}</span>
    </button>
  );
}
