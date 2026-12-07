// Settings "Content safety" section: maturity filtering level.
import { Baby, Check, Globe, Shield, ShieldCheck } from "lucide-react";
import { SafetyLevel } from "@/lib/contentFilter";
import { cn } from "@/lib/utils";
import { Divider, SettingsSection } from "./SettingsPrimitives";

type SettingsContentSafetySectionProps = {
  text: (key: string, fallback: string) => string;
  maturityRating: SafetyLevel;
  updateSafetyMode: (nextLevel: SafetyLevel) => Promise<void>;
  isAgeKnown: boolean;
  ageLabel: string;
};

export function SettingsContentSafetySection({
  text,
  maturityRating,
  updateSafetyMode,
  isAgeKnown,
  ageLabel,
}: SettingsContentSafetySectionProps) {
  return (
    <SettingsSection
      id="section-content-safety"
      label={text("settings.contentSafetySection", "Content Safety")}
      icon={Shield}
      title={text("contentPolicy.safetySettingsTitle", "Content safety")}
      description={text("contentPolicy.safetySettingsDesc", "Choose what maturity levels are visible across the app.")}
    >
      {/* Safety level selector */}
      <div className="py-4">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {(
            [
              { level: SafetyLevel.NONE,     label: "All ages",      sublabel: "No filtering applied",      icon: Globe       },
              { level: SafetyLevel.MODERATE, label: "Teen safe",     sublabel: "Hides explicit 18+ titles",  icon: ShieldCheck },
              { level: SafetyLevel.STRICT,   label: "Family",        sublabel: "Hides all mature content",   icon: Baby        },
            ] as const
          ).map(({ level, label, sublabel, icon: LevelIcon }) => {
            const active = maturityRating === level;
            return (
              <button
                key={level}
                type="button"
                onClick={() => void updateSafetyMode(level)}
                className={cn(
                  "group relative flex items-start gap-3 rounded-lg border p-3.5 text-left transition-colors",
                  active
                    ? "border-primary bg-primary/5"
                    : "border-border bg-card hover:bg-accent",
                )}
              >
                <LevelIcon className={cn("mt-0.5 h-4 w-4 shrink-0", active ? "text-primary" : "text-muted-foreground")} />
                <div>
                  <p className={cn("text-sm font-medium", active ? "text-foreground" : "text-foreground/80")}>
                    {label}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{sublabel}</p>
                </div>
                {active && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary">
                    <Check className="h-2.5 w-2.5 text-primary-foreground" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <Divider />

      {/* Info strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-3">
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Filtering hierarchy:</span>{" "}
          {text("contentPolicy.hierarchyHintDesc", "Family Friendly includes Teen Safe filtering.")}
        </p>
        <span className={cn(
          "rounded-md border px-2.5 py-1 text-xs font-medium",
          isAgeKnown
            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
            : "border-border bg-muted text-muted-foreground",
        )}>
          {text("contentPolicy.ageStatus", "Age")}: {ageLabel}
        </span>
      </div>
    </SettingsSection>
  );
}
