// Shared building blocks for the Settings page sections (switch row, section card, divider).
import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Info, type LucideIcon } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

// ─── SettingsSwitchRow ─────────────────────────────────────────────────────────

type SwitchRowProps = {
  id: string;
  icon: LucideIcon;
  title: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  disabledHint?: string;
  onCheckedChange: (v: boolean) => void;
  isPulsing?: boolean;
  tooltipText?: string;
  tooltipAriaLabel?: string;
};

export function SettingsSwitchRow({
  id,
  icon: Icon,
  title,
  description,
  checked,
  disabled = false,
  disabledHint,
  onCheckedChange,
  isPulsing = false,
  tooltipText,
  tooltipAriaLabel,
}: SwitchRowProps) {
  const labelId      = `${id}-label`;
  const descId       = `${id}-desc`;
  const hintId       = disabledHint ? `${id}-hint` : undefined;
  const tipId        = tooltipText  ? `${id}-tip`  : undefined;
  const describedBy  = [descId, hintId, tipId].filter(Boolean).join(" ");

  return (
    <motion.div
      animate={
        isPulsing
          ? { boxShadow: ["0 0 0 rgba(220,38,38,0)", "0 0 0 3px rgba(220,38,38,0.12)", "0 0 0 rgba(220,38,38,0)"] }
          : undefined
      }
      transition={{ duration: 0.5 }}
      className={cn(
        "flex items-start justify-between gap-6 py-4",
        disabled && "opacity-50 pointer-events-none",
      )}
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
        <div className="min-w-0">
          <Label
            htmlFor={id}
            id={labelId}
            className="flex cursor-pointer items-center gap-1.5 text-sm font-medium text-foreground"
          >
            {title}
            {tooltipText && (
              <span className="relative inline-flex group/tip">
                <button
                  type="button"
                  tabIndex={0}
                  aria-label={tooltipAriaLabel ?? `More info about ${title}`}
                  className="text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 rounded"
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
                <span
                  id={tipId}
                  role="tooltip"
                  className="pointer-events-none absolute left-0 top-full z-30 mt-2 w-60 rounded-md border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md opacity-0 transition-opacity group-hover/tip:opacity-100 group-focus-within/tip:opacity-100"
                >
                  {tooltipText}
                </span>
              </span>
            )}
          </Label>
          <p id={descId} className="mt-0.5 text-sm text-muted-foreground leading-snug">
            {description}
          </p>
          {disabledHint && (
            <p id={hintId} className="mt-1 text-xs text-muted-foreground/70 italic">
              {disabledHint}
            </p>
          )}
        </div>
      </div>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
        aria-labelledby={labelId}
        aria-describedby={describedBy}
        className="mt-0.5 shrink-0"
      />
    </motion.div>
  );
}

// ─── SettingsSection ───────────────────────────────────────────────────────────

type SectionProps = {
  id: string;
  label: string;
  icon: LucideIcon;
  title: string;
  description: string;
  children: ReactNode;
  className?: string;
};

export function SettingsSection({ id, label, icon: Icon, title, description, children, className }: SectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn("scroll-mt-24", className)}>
      {/* Section label */}
      <div className="mb-3 flex items-center gap-2">
        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground/70">
          {label}
        </span>
      </div>

      {/* Card */}
      <div className="rounded-xl border border-border bg-card">
        {/* Header */}
        <div className="border-b border-border px-6 py-5">
          <h2 id={`${id}-title`} className="text-sm font-semibold text-foreground">
            {title}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground leading-snug">{description}</p>
        </div>

        {/* Content */}
        <div className="px-6">{children}</div>
      </div>
    </section>
  );
}

// ─── Divider ───────────────────────────────────────────────────────────────────

export function Divider() {
  return <div className="border-t border-border" />;
}

// ─── Main Component ────────────────────────────────────────────────────────────
