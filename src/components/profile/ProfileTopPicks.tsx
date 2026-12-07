import { motion, type Variants } from "framer-motion";
import { Star } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Image } from "@/components/ui/Image";
import { getImageUrl } from "@/services/tmdb";
import type { ProfileFavoriteEntry, ProfileTextFn } from "./profileTypes";

export interface ProfileTopPicksProps {
  text: ProfileTextFn;
  itemVariants: Variants;
  topPicks: ProfileFavoriteEntry[];
  onOpenFavoritesTab: () => void;
}

// Grille « Top picks » : les quatre premiers favoris épinglés de l'aperçu du profil.
export function ProfileTopPicks({
  text,
  itemVariants,
  topPicks,
  onOpenFavoritesTab,
}: ProfileTopPicksProps) {
  return (
    <motion.section variants={itemVariants} id="profile-top-picks" className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Star className="h-4 w-4 text-primary" />
            {text("profile.topPicks", "Top picks")}
          </h2>
          <p className="text-xs text-muted-foreground">
            {text("profile.topPicksSubtitle", "A quick read on the titles that define your taste.")}
          </p>
        </div>
        <Button asChild size="sm" variant="outline" className="shrink-0 text-xs">
          <button type="button" onClick={onOpenFavoritesTab}>
            {text("profile.viewFavorites", "Favorites")}
          </button>
        </Button>
      </div>
      <div className="profile-top-picks-grid grid grid-cols-4 gap-2 sm:gap-3">
        {topPicks.map(({ item, preview }) => (
          <Link
            key={`top-pick-${item.mediaType}-${item.mediaId}`}
            to={`/${item.mediaType === "movie" ? "movie" : "tv"}/${item.mediaId}`}
            className="group min-w-0"
          >
            <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-border bg-card transition-colors group-hover:border-primary/60">
              <Image
                src={getImageUrl(preview.posterPath, "w342")}
                srcSet={`${getImageUrl(preview.posterPath, "w154")} 154w, ${getImageUrl(preview.posterPath, "w342")} 342w`}
                sizes="(max-width: 640px) 22vw, 132px"
                alt={preview.title}
                width={342}
                height={513}
                loading="lazy"
                className="h-full w-full object-cover"
                showSkeleton
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              <p className="absolute inset-x-0 bottom-0 line-clamp-2 p-2 text-[10px] font-semibold leading-tight text-white sm:text-xs">
                {preview.title}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </motion.section>  );
}
