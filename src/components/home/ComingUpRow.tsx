import { useQueries } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useFollowedShows } from "@/hooks/useFollowedShows";
import { buildMediaPath } from "@/lib/seo";
import { getImageUrl, getTVDetails } from "@/services/tmdb";

const MAX_SHOWS = 20;
const MAX_ITEMS = 5;
// Generic episode names ("Episode 3", "97. Bölüm") that repeat the number already displayed.
const GENERIC_NAME = /^(episode|épisode|episodio|folge|bölüm|الحلقة)\s*\d+$|^\d+\.\s*bölüm$/i;

export function ComingUpRow() {
  const { t, i18n } = useTranslation();
  const { followedShows } = useFollowedShows();

  const results = useQueries({
    queries: followedShows.slice(0, MAX_SHOWS).map((show) => ({
      queryKey: ["coming-up", show.show_id, i18n.language],
      queryFn: () => getTVDetails(show.show_id, i18n.language),
      staleTime: 1000 * 60 * 20,
    })),
  });

  // en-CA formats dates as YYYY-MM-DD, matching TMDB air_date strings.
  const today = new Date().toLocaleDateString("en-CA");
  const items = results
    .flatMap(({ data }) => {
      const episode = data?.next_episode_to_air;
      return data && episode?.air_date && episode.air_date >= today ? [{ show: data, episode }] : [];
    })
    .sort((a, b) => a.episode.air_date.localeCompare(b.episode.air_date))
    .slice(0, MAX_ITEMS);

  if (items.length === 0) return null;

  const relativeFormat = new Intl.RelativeTimeFormat(i18n.language, { numeric: "auto" });
  const formatAirDate = (airDate: string) => {
    const days = Math.round((Date.parse(airDate) - Date.parse(today)) / 86_400_000);
    if (days <= 1) return relativeFormat.format(days, "day");
    return new Intl.DateTimeFormat(i18n.language, {
      month: "short",
      day: "numeric",
      year: airDate.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
      timeZone: "UTC",
    }).format(new Date(airDate));
  };

  return (
    <section aria-labelledby="coming-up-title" className="rounded-2xl border border-border/60 bg-card/60 p-4 md:p-5">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 id="coming-up-title" className="heading-cinematic text-xl font-semibold text-foreground">
          {t("home.comingUpTitle", "Coming up for you")}
        </h2>
        <Link to="/calendar" className="shrink-0 text-xs font-semibold text-muted-foreground hover:text-foreground">
          {t("nav.calendar", "Calendar")}
        </Link>
      </div>
      <ul className="grid gap-x-4 sm:grid-cols-2 lg:grid-cols-1">
        {items.map(({ show, episode }) => (
          <li key={show.id}>
            <Link
              to={buildMediaPath("tv", show.id, show.name)}
              className="-mx-2 flex items-center gap-3 rounded-lg p-2 hover:bg-muted/60"
            >
              {show.poster_path ? (
                <img src={getImageUrl(show.poster_path, "w92") ?? ""} alt="" loading="lazy" className="h-14 w-10 shrink-0 rounded-md object-cover" />
              ) : null}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-foreground">{show.name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  S{episode.season_number} E{episode.episode_number}
                  {episode.name && !GENERIC_NAME.test(episode.name) ? ` · ${episode.name}` : ""}
                </span>
              </span>
              <span className="block shrink-0 text-xs font-semibold text-primary first-letter:uppercase">
                {formatAirDate(episode.air_date)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
