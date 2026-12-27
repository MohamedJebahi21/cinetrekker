import { useMemo } from "react";
import { useLocation, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { decodeSharedCollection } from "@/lib/sharedCollection";
import { mapWithConcurrency } from "@/lib/mapWithConcurrency";
import { fetchMediaDetailsByReference } from "@/lib/mediaEnrichment";
import { getMediaTitle } from "@/services/tmdb";
import { buildMediaPath } from "@/lib/seo";

export default function SharedCollection() {
  const { hash } = useLocation();
  const { t, i18n } = useTranslation();
  const collection = useMemo(() => decodeSharedCollection(hash), [hash]);
  const titles = useQuery({
    queryKey: ["shared-collection-titles", hash, i18n.language],
    enabled: Boolean(collection),
    queryFn: () => mapWithConcurrency(collection?.items ?? [], 5, async (item) => {
      try {
        const details = await fetchMediaDetailsByReference(item, i18n.language);
        return getMediaTitle(details);
      } catch { return null; }
    }),
  });
  if (!collection) return <main className="page-container pt-24">
    <h1 className="text-xl font-bold">{t("auditRemediation.invalidShare", "This collection link is invalid.")}</h1>
    <Link to="/collections">{t("collections.backToCollections", "Back to collections")}</Link>
  </main>;
  return <main className="page-container min-h-screen pb-24 pt-24">
    <p className="text-sm text-muted-foreground">{t("auditRemediation.sharedSnapshot", "Shared collection snapshot")}</p>
    <h1 className="text-3xl font-bold">{collection.name}</h1>
    <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{collection.description}</p>
    <ul className="mt-6 space-y-2">{collection.items.map((item, index) => {
      const title = titles.data?.[index] || `${item.mediaType === "tv" ? t("common.tvShows", "TV Shows") : t("common.movies", "Movies")} #${item.mediaId}`;
      return <li key={`${item.mediaType}-${item.mediaId}`}>
        <Link className="text-primary underline" to={buildMediaPath(item.mediaType, item.mediaId, title)}>{title}</Link>
      </li>;
    })}</ul>
  </main>;
}
