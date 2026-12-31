import { useEffect, useMemo } from "react";
import { format, subDays } from "date-fns";
import { useTranslation } from "react-i18next";
import { Check } from "lucide-react";
import { Link } from "react-router-dom";

import { useEngagementLoop } from "@/hooks/useEngagementLoop";
import { trackEngagementEvent } from "@/lib/engagement";
import { cn } from "@/lib/utils";

const CHECKIN_EVENT_KEY = "cinetrekker_daily_checkin_event_day_v1";
const RANKS = [
  { threshold: 0, key: "newcomer", name: "Newcomer" },
  { threshold: 3, key: "regular", name: "Regular" },
  { threshold: 7, key: "dedicated", name: "Dedicated" },
  { threshold: 14, key: "enthusiast", name: "Enthusiast" },
  { threshold: 30, key: "expert", name: "Expert" },
  { threshold: 60, key: "veteran", name: "Veteran" },
] as const;

function getRank(streakDays: number) {
  return [...RANKS].reverse().find((rank) => streakDays >= rank.threshold) ?? RANKS[0];
}

function getNextRank(streakDays: number) {
  return RANKS.find((rank) => rank.threshold > streakDays) ?? null;
}

export function DailyCheckInCard({ compact = false }: { compact?: boolean }) {
  const { t, i18n } = useTranslation();
  const { streakDays, checkedInToday, reminderTone } = useEngagementLoop();

  const rank = useMemo(() => getRank(streakDays), [streakDays]);
  const nextRank = useMemo(() => getNextRank(streakDays), [streakDays]);
  const daysToNextRank = nextRank ? Math.max(0, nextRank.threshold - streakDays) : 0;
  const progress = nextRank
    ? Math.min(100, Math.max(8, ((streakDays - rank.threshold) / (nextRank.threshold - rank.threshold)) * 100))
    : 100;

  useEffect(() => {
    if (!checkedInToday || typeof window === "undefined") return;

    const today = format(new Date(), "yyyy-MM-dd");
    if (window.localStorage.getItem(CHECKIN_EVENT_KEY) === today) return;

    window.localStorage.setItem(CHECKIN_EVENT_KEY, today);
    trackEngagementEvent("daily_checkin", {
      streakDays,
      rank: rank.name,
    });
  }, [checkedInToday, rank.name, streakDays]);

  const toneCopy =
    reminderTone === "comeback"
      ? t("home.checkInComeback", "Welcome back. Your streak starts again today.")
      : t("home.checkInNudge", "Visit tomorrow to extend your streak.");

  const rankName = (item: (typeof RANKS)[number]) => t(`home.ranks.${item.key}`, item.name);

  return (
    <section
      className="relative overflow-hidden rounded-2xl border border-border/60 bg-card/60 p-5 shadow-sm backdrop-blur-sm md:p-6"
      aria-labelledby="daily-check-in-title"
    >
      <div className={cn("relative grid gap-6", !compact && "lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.72fr)] lg:items-center")}>
        <div>
          <h2 id="daily-check-in-title" className={cn("heading-cinematic font-semibold text-foreground", compact ? "text-lg" : "text-xl md:text-2xl")}>
            {t("home.dailyCheckInEyebrow", "Daily check-in")}
          </h2>
          {!compact && <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{toneCopy}</p>}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="rounded-xl border border-primary/20 px-3 py-1.5 text-xs font-medium text-muted-foreground">
              {t("home.currentStreak", "Current streak")}:{" "}
              <span className="font-semibold text-foreground">
                {/* Intl handles singular/plural units ("1 day", "2 days"). */}
                {new Intl.NumberFormat(i18n.language, { style: "unit", unit: "day", unitDisplay: "long" }).format(streakDays)}
              </span>
            </span>
            <span className="rounded-xl border border-border/60 bg-background/50 px-3 py-1.5 text-xs font-medium text-muted-foreground">
              {t("home.rankLabel", "Rank")}: <span className="font-semibold text-foreground">{rankName(rank)}</span>
            </span>
            <Link
              to="/watched"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {t("home.logSomething", "Open watched list")}
            </Link>
          </div>

          {compact && (
            <div className="mt-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  {nextRank ? t("home.nextRank", "Next rank") : t("home.maxRank", "Top rank")}:{" "}
                  <strong className="text-foreground">{rankName(nextRank ?? rank)}</strong>
                </span>
                <span>
                  {nextRank
                    ? t("home.daysToNextRank", "Days left: {{count}}", { count: daysToNextRank })
                    : t("home.topRankReached", "Highest rank reached")}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted/50">
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {!compact && (
        <div className="rounded-xl border border-border/60 bg-background/40 p-4">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="font-medium text-muted-foreground">
              {nextRank ? t("home.nextRank", "Next rank") : t("home.maxRank", "Top rank")}:{" "}
              <strong className="text-foreground">{rankName(nextRank ?? rank)}</strong>
            </span>
            <span className="text-xs text-muted-foreground">
              {nextRank
                ? t("home.daysToNextRank", "Days left: {{count}}", { count: daysToNextRank })
                : t("home.topRankReached", "Highest rank reached")}
            </span>
          </div>

          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-muted/50">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1" aria-label={t("home.streakLastSeven", "Last seven days of streak")}>
            {Array.from({ length: 7 }, (_, index) => {
              const day = subDays(new Date(), 6 - index);
              const isFilled = checkedInToday && index >= Math.max(0, 7 - Math.min(streakDays, 7));
              return (
                <div key={format(day, "yyyy-MM-dd")} className="flex flex-col items-center gap-1">
                  <span className="text-xs font-medium text-muted-foreground">{new Intl.DateTimeFormat(i18n.language, { weekday: "narrow" }).format(day)}</span>
                  <span
                    className={cn(
                      "inline-flex h-6 w-6 items-center justify-center rounded-lg border text-[10px] font-semibold transition-colors",
                      isFilled
                        ? "border-primary/40 bg-primary text-primary-foreground"
                        : "border-border/50 bg-background/30 text-muted-foreground/80",
                    )}
                    title={new Intl.DateTimeFormat(i18n.language, { month: "short", day: "numeric" }).format(day)}
                  >
                    {isFilled ? <Check className="h-3 w-3" aria-hidden="true" /> : format(day, "d")}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        )}
      </div>
    </section>
  );
}
