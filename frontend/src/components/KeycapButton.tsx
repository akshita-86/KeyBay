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
      "bg-kb-orange hover:bg-[#f0693a] active:translate-y-px text-white border-kb-rust/80 shadow-sm",
    secondary:
      "bg-[#17212E] hover:bg-[#1E2B3B] active:translate-y-px text-slate-100 border-slate-700 shadow-sm",
    warning:
      "bg-[#1A2432] hover:bg-[#233144] active:translate-y-px text-amber-200 border-slate-700 shadow-sm",
    danger:
      "bg-rose-500/15 hover:bg-rose-500/25 active:translate-y-px text-rose-300 border-rose-500/35 shadow-sm",
  };

  const keycapClasses =
    variant === "primary"
      ? "bg-kb-rust/90 text-white border-white/30 border-b-2"
      : "bg-[#0B1017] text-slate-200 border-slate-600 border-b-2";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed disabled:active:translate-y-0 ${variantClasses[variant]}`}
    >
      <kbd
        className={`inline-flex min-w-[20px] items-center justify-center rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none ${keycapClasses}`}
      >
        {shortcut}
      </kbd>
      <span>{label}</span>
    </button>
  );
}
