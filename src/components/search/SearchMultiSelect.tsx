// Sélecteur multiple (popover + cases à cocher) utilisé par les filtres de recherche.
import type { TFunction } from "i18next";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { toggleMultiValue, type MultiSelectOption } from "./searchFilters";

export function SearchMultiSelect({
  label,
  options,
  selectedValues,
  onChange,
  allLabel,
  t,
}: {
  label: string;
  options: MultiSelectOption[];
  selectedValues: string[];
  onChange: (values: string[]) => void;
  allLabel: string;
  t: TFunction;
}) {
  const selectedLabels = options
    .filter((option) => selectedValues.includes(option.id))
    .map((option) => option.label);

  const summary =
    selectedLabels.length === 0
      ? allLabel
      : selectedLabels.length <= 2
        ? selectedLabels.join(", ")
        : `${selectedLabels.slice(0, 2).join(", ")} +${selectedLabels.length - 2}`;

  return (
    <div className="space-y-1">
      <span className="block text-xs font-medium text-muted-foreground">{label}</span>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full justify-between bg-background/50 px-3 font-normal"
            aria-label={t("search.openMultiSelect", "Choose {{label}} filters", { label })}
          >
            {selectedValues.length > 0 ? (
              <span className="flex items-center gap-1.5 flex-wrap">
                {options
                  .filter(o => selectedValues.includes(o.id))
                  .slice(0, 3)
                  .map(o => o.logo ? (
                    <img
                      key={o.id}
                      src={`https://image.tmdb.org/t/p/w45/${o.logo}`}
                      alt={o.label}
                      className="h-5 w-5 rounded-sm object-cover"
                    />
                  ) : (
                    <span key={o.id} className="text-xs">{o.label}</span>
                  ))}
                {selectedValues.length > 3 && <span className="text-xs text-muted-foreground">+{selectedValues.length - 3}</span>}
              </span>
            ) : (
              <span className="truncate text-left text-muted-foreground">{summary}</span>
            )}
            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[min(20rem,calc(100vw-2rem))] p-0">
          <div className="border-b border-border/60 px-4 py-3">
            <p className="text-sm font-semibold text-foreground">{label}</p>
            <p className="text-xs text-muted-foreground">
              {t("search.multiSelectHint", "Select one or more options.")}
            </p>
          </div>
          <div className="max-h-72 space-y-1 overflow-y-auto p-2">
            <button
              type="button"
              onClick={() => onChange([])}
              aria-pressed={selectedValues.length === 0}
              className={cn(
                "flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                selectedValues.length === 0 ? "bg-accent text-accent-foreground" : "hover:bg-accent/60",
              )}
            >
              <div className="flex h-4 w-4 items-center justify-center rounded border border-border">
                {selectedValues.length === 0 && <Check className="h-3 w-3" />}
              </div>
              <span>{allLabel}</span>
            </button>
            {options.map((option) => {
              const checked = selectedValues.includes(option.id);
              return (
                <label
                  key={option.id}
                  className={cn(
                    "flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                    checked ? "bg-accent text-accent-foreground" : "hover:bg-accent/60",
                  )}
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={() =>
                      onChange(toggleMultiValue(selectedValues, option.id))
                    }
                    aria-label={
                      checked
                        ? t("search.removeOptionAria", "Remove {{label}}", {
                            label: option.label,
                          })
                        : t("search.selectOptionAria", "Select {{label}}", {
                            label: option.label,
                          })
                    }
                  />
                  {option.logo ? (
                    <img
                      src={`https://image.tmdb.org/t/p/w45/${option.logo}`}
                      alt={option.label}
                      className="h-6 w-6 rounded-md object-cover flex-shrink-0"
                    />
                  ) : null}
                  <span className="flex-1">{option.label}</span>
                </label>
              );
            })}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
