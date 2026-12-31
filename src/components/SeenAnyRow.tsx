import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, Film, Tv, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUserLists } from "@/contexts/UserListsContext";
import { trackProductEvent } from "@/lib/analytics";
import { getImageUrl } from "@/services/tmdb";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// Same key as the old pop-up, so people who closed it are not asked again.
const DISMISSED_KEY = "cinetrekker_onboarding_quickstart_dismissed";

interface StarterTitle {
  id: number;
  title: string;
  type: "movie" | "tv";
  year: string;
  poster: string;
}

const STARTER_TITLES: StarterTitle[] = [
  { id: 157336, title: "Interstellar", type: "movie", year: "2014", poster: "/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg" },
  { id: 1396, title: "Breaking Bad", type: "tv", year: "2008", poster: "/ztkUQFLlC19CCMYHW9o1zWhJRNq.jpg" },
  { id: 27205, title: "Inception", type: "movie", year: "2010", poster: "/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg" },
  { id: 66732, title: "Stranger Things", type: "tv", year: "2016", poster: "/49WJfeN0moxb9IPfGn8AIqMGskD.jpg" },
  { id: 155, title: "The Dark Knight", type: "movie", year: "2008", poster: "/qJ2tW6WMUDux911r6m7haRef0WH.jpg" },
  { id: 129, title: "Spirited Away", type: "movie", year: "2001", poster: "/jUo8cNmU400WtZiJss45HNXlQ2e.jpg" },
];

function wasDismissed() {
  try {
    return Boolean(window.localStorage.getItem(DISMISSED_KEY));
  } catch {
    return false;
  }
}

function rememberDismissed() {
  try {
    window.localStorage.setItem(DISMISSED_KEY, "true");
  } catch {
    // Storage is unavailable: the row may come back on the next visit.
  }
}

interface SeenAnyRowProps {
  /** Show the row even if the watchlist has titles, as long as nothing is marked watched. */
  ignoreWatchlist?: boolean;
  className?: string;
}

export function SeenAnyRow({ ignoreWatchlist = false, className }: SeenAnyRowProps) {
  const { t } = useTranslation();
  const { watchlist, watched, addToWatched, loading } = useUserLists();

  const [dismissed, setDismissed] = useState(wasDismissed);
  const [saving, setSaving] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [failedPosters, setFailedPosters] = useState<Set<number>>(new Set());

  const hasNothingYet = watched.length === 0 && (ignoreWatchlist || watchlist.length === 0);
  // Wait for the library to load, so a slow connection never looks like an empty one.
  if (dismissed || loading || (!hasNothingYet && !saving)) return null;

  const dismiss = () => {
    rememberDismissed();
    setDismissed(true);
  };

  const togglePick = (id: number) => {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  };

  const save = async () => {
    if (saving || selectedIds.size === 0) return;
    setSaving(true);
    const picked = STARTER_TITLES.filter((item) => selectedIds.has(item.id));
    try {
      for (const item of picked) {
        // No rating: the person has not given one.
        await addToWatched(item.id, item.type);
      }
    } catch {
      toast.error(t("common.error"));
      setSaving(false);
      return;
    }
    // Only the number of picks is recorded, never which titles.
    trackProductEvent("onboarding_quickstart_completed", {
      titles_selected: String(picked.length),
    });
    toast.success(t("onboarding.seenSaved", "Added to Watched. You can rate them there."));
    setSaving(false);
    dismiss();
  };

  return (
    <section
      className={cn("rounded-2xl border border-border/60 bg-card/60 p-4 md:p-6", className)}
      aria-labelledby="seen-any-title"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="seen-any-title" className="section-title mb-1">
            {t("onboarding.seenTitle", "Seen any of these?")}
          </h2>
          <p className="max-w-2xl text-sm text-muted-foreground">
            {t(
              "onboarding.seenDesc",
              "Pick what you have watched. It goes into Watched, counts toward your stats, and shapes your recommendations. You can rate it later.",
            )}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-11 w-11 shrink-0"
          disabled={saving}
          onClick={dismiss}
          aria-label={t("onboarding.seenDismiss", "Hide this suggestion")}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>

      <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
        {STARTER_TITLES.map((item) => {
          const isSelected = selectedIds.has(item.id);
          const posterSrc = getImageUrl(item.poster, "w342");
          const TypeIcon = item.type === "movie" ? Film : Tv;
          return (
            <li key={item.id}>
              <button
                type="button"
                disabled={saving}
                aria-pressed={isSelected}
                onClick={() => togglePick(item.id)}
                className="block w-full rounded-lg text-start focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span
                  className={cn(
                    "relative block aspect-[2/3] overflow-hidden rounded-lg border bg-muted/60",
                    isSelected ? "border-primary ring-2 ring-primary" : "border-border/50",
                  )}
                >
                  {!failedPosters.has(item.id) && posterSrc ? (
                    <img
                      src={posterSrc}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                      onError={() => setFailedPosters((previous) => new Set(previous).add(item.id))}
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-muted-foreground">
                      <TypeIcon className="h-7 w-7" aria-hidden="true" />
                    </span>
                  )}
                  {isSelected && (
                    <span className="absolute end-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check className="h-4 w-4" aria-hidden="true" />
                    </span>
                  )}
                </span>
                <span className="mt-1.5 block truncate text-xs font-semibold text-foreground">{item.title}</span>
                <span className="block text-xs text-muted-foreground">{item.year}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
        <span className="text-xs text-muted-foreground" aria-live="polite">
          {selectedIds.size === 0
            ? t("onboarding.seenSelectHint", "Select at least 1 title")
            : t("onboarding.seenSelected", "{{count}} selected", { count: selectedIds.size })}
        </span>
        <Button disabled={saving || selectedIds.size === 0} onClick={save} className="min-h-11">
          {t("onboarding.seenSave", "Add to Watched")}
          {selectedIds.size > 0 ? ` (${selectedIds.size})` : ""}
        </Button>
      </div>
    </section>
  );
}
