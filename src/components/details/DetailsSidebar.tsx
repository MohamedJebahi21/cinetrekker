import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ExternalLink } from "lucide-react";
import { formatCurrency, getStatusConfig, toLabelKey } from "@/components/details/detailsFormatters";
import { Provider } from "@/types/media";
import { cn } from "@/lib/utils";

export interface DetailsSidebarProps {
  flatrateProviders: Provider[];
  rentProviders: Provider[];
  buyProviders: Provider[];
  renderProvider: (p: Provider) => ReactNode;
  regionName: string;
  status?: string | null;
  statusConfig: ReturnType<typeof getStatusConfig> | null;
  releaseDate?: string | null;
  mediaType: "movie" | "tv";
  language: string;
  runtime?: number | null;
  originalLanguage?: string | null;
  productionCountries?: Array<{ name: string }>;
  budget?: number | null;
  revenue?: number | null;
  productionCompanies?: Array<{ name: string }>;
  imdbId?: string | null;
  homepage?: string | null;
  showPersonalStats: boolean;
  personalStats?: {
    episodesWatched: number;
    percentageComplete: number;
  } | null;
}

const panelClass = "details-panel rounded-2xl border border-border bg-card p-5";
const headingClass = "mb-4 text-base font-bold text-foreground";
const linkClass = "inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary hover:text-foreground";

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 justify-between gap-2">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words text-right font-medium">{children}</dd>
    </div>
  );
}

export function DetailsSidebar({
  flatrateProviders,
  rentProviders,
  buyProviders,
  renderProvider,
  regionName,
  status,
  statusConfig,
  releaseDate,
  mediaType,
  language,
  runtime,
  originalLanguage,
  productionCountries,
  budget,
  revenue,
  productionCompanies,
  imdbId,
  homepage,
  showPersonalStats,
  personalStats,
}: DetailsSidebarProps) {
  const { t } = useTranslation();
  const providerGroups = [
    { label: t("details.streaming", "Streaming"), providers: flatrateProviders },
    { label: t("titlePage.rent"), providers: rentProviders },
    { label: t("titlePage.buy"), providers: buyProviders },
  ].filter((group) => group.providers.length > 0);

  return (
    <div className="min-w-0 space-y-4">
      <div className={panelClass}>
        <h2 className={headingClass}>{t("details.whereToWatch", "Where to Watch")}</h2>
        <p className="-mt-3 mb-3 text-xs text-muted-foreground">{t("titlePage.providersIn", { country: regionName })}</p>
        {providerGroups.length > 0 ? (
          <div className="space-y-3">
            {providerGroups.map((group) => (
              <div key={group.label}>
                <p className="mb-2 text-xs text-muted-foreground">{group.label}</p>
                <div className="flex flex-wrap gap-2">{group.providers.map(renderProvider)}</div>
              </div>
            ))}
            <p className="pt-1 text-xs text-muted-foreground">{t("titlePage.justWatch")}</p>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{t("titlePage.noProviders")}</p>
        )}
      </div>

      <div className={panelClass}>
        <h2 className={headingClass}>{t("titlePage.facts")}</h2>
        <dl className="space-y-2.5 text-sm">
          {status && statusConfig && (
            <Fact label={t("details.status", "Status")}>
              <span className="inline-flex items-center gap-1.5">
                <span className={cn("h-1.5 w-1.5 rounded-full", statusConfig.dot)} />
                {t(`titlePage.status.${toLabelKey(status)}`, status)}
              </span>
            </Fact>
          )}
          {releaseDate && (
            <Fact label={mediaType === "movie" ? t("titlePage.released") : t("titlePage.firstAired")}>
              {new Date(releaseDate).toLocaleDateString(language, { year: "numeric", month: "long", day: "numeric" })}
            </Fact>
          )}
          {runtime ? (
            <Fact label={t("details.runtime", "Runtime")}>
              {Math.floor(runtime / 60) > 0 ? `${Math.floor(runtime / 60)}h ` : ""}
              {runtime % 60 > 0 ? `${runtime % 60}m` : ""}
            </Fact>
          ) : null}
          {originalLanguage && (
            <Fact label={t("details.language", "Language")}>
              {new Intl.DisplayNames([language], { type: "language" }).of(originalLanguage) || originalLanguage}
            </Fact>
          )}
          {productionCountries && productionCountries.length > 0 && (
            <Fact label={t("titlePage.country")}>
              {productionCountries.slice(0, 2).map((c) => c.name).join(", ")}
            </Fact>
          )}
          {mediaType === "movie" && (budget ?? 0) > 0 && (
            <Fact label={t("titlePage.budget")}>{formatCurrency(budget!)}</Fact>
          )}
          {mediaType === "movie" && (revenue ?? 0) > 0 && (
            <Fact label={t("titlePage.boxOffice")}>{formatCurrency(revenue!)}</Fact>
          )}
          {productionCompanies && productionCompanies.length > 0 && (
            <Fact label={t("titlePage.studio")}>
              {productionCompanies.slice(0, 3).map((c) => c.name).join(", ")}
            </Fact>
          )}
        </dl>
        {(imdbId || homepage) && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
            {imdbId && (
              <a href={`https://www.imdb.com/title/${imdbId}`} target="_blank" rel="noopener noreferrer" className={linkClass}>
                IMDb <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {homepage && (
              <a href={homepage} target="_blank" rel="noopener noreferrer" className={linkClass}>
                {t("titlePage.officialSite")} <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}
      </div>

      {showPersonalStats && personalStats && mediaType === "tv" && (
        <div className={panelClass}>
          <h2 className={headingClass}>{t("details.yourStats", "Your Progress")}</h2>
          <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm">
            <span>{t("titlePage.episodesWatched", { count: personalStats.episodesWatched })}</span>
            <span className="text-muted-foreground">{t("titlePage.percentComplete", { percent: personalStats.percentageComplete })}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted/60">
            <div className="h-2 rounded-full bg-primary" style={{ width: `${personalStats.percentageComplete}%` }} />
          </div>
        </div>
      )}
    </div>
  );
}
