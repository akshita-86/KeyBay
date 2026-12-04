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
      "bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400/50",
    secondary:
      "bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-600",
    warning:
      "bg-amber-600/25 hover:bg-amber-600/40 text-amber-200 border-amber-400/40",
    danger:
      "bg-rose-600/25 hover:bg-rose-600/40 text-rose-200 border-rose-400/40",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition disabled:opacity-40 disabled:cursor-not-allowed ${variantClasses[variant]}`}
    >
      <kbd className="rounded bg-slate-950/70 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-200 border border-slate-600/70">
        {shortcut}
      </kbd>
      <span>{label}</span>
    </button>
  );
}
