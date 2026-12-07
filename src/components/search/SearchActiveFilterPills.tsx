// Pastilles des filtres actifs : un clic retire le filtre correspondant.
import type { TFunction } from "i18next";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export type ActiveFilterPill = {
  key: string;
  label: string;
  ariaLabel: string;
  clear: () => void;
};

export function SearchActiveFilterPills({
  pills: activeFilterPills,
  clearFilters,
  t,
}: {
  pills: ActiveFilterPill[];
  clearFilters: () => void;
  t: TFunction;
}) {
  if (activeFilterPills.length === 0) return null;

  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      {activeFilterPills.map((pill) => (
        <button
          key={pill.key}
          type="button"
          onClick={pill.clear}
          aria-label={pill.ariaLabel}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-border/60 bg-card/70 px-3 py-2 text-sm text-foreground transition-colors hover:border-primary/30 hover:bg-accent/50"
        >
          <span>{pill.label}</span>
          <X className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      ))}
      <Button variant="ghost" size="sm" onClick={clearFilters}>
        {t("search.clearFilters")}
      </Button>
    </div>
  );
}
