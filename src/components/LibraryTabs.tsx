import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

export function LibraryTabs() {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  return (
    <nav aria-label={t("nav.library", "Library")} className="mb-5 flex flex-wrap gap-2 border-b border-border/60 pb-3">
      {[{ path: "/watchlist", label: t("nav.watchlist", "Watchlist") }, { path: "/watched", label: t("nav.watched", "Watched") }].map(({ path, label }) => (
        <Link key={path} to={path} aria-current={pathname === path ? "page" : undefined}
          className={cn("inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-medium", pathname === path ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground")}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
