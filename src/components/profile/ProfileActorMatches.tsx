import { lazy, Suspense } from "react";
import { motion, type Variants } from "framer-motion";
import { Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";

const ActorMatchesSection = lazy(() => import("./ActorMatchesSection"));

export function ProfileActorMatches(props: {
  variants: Variants; dateOfBirth: string; userAge: number | null;
  language: string; hasPreferences: boolean; ratingsCount: number; favoriteGenres: number[];
}) {
  const { t } = useTranslation();
  const { variants, ...matches } = props;
  return <motion.section variants={variants}>
    <div className="mb-4 space-y-1">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <Sparkles className="h-5 w-5 text-primary" />{t("profile.actorMatches")}
      </h2>
      <p className="text-sm text-muted-foreground">{t("profile.actorMatchesIntro",
        "Discover performers whose age range and genre footprint line up with the movies you rate most.")}</p>
    </div>
    <Suspense fallback={<div className="grid grid-cols-1 gap-3" aria-busy="true">
      {[...Array(4)].map((_, index) => <div key={index} className="rounded-lg border border-border/60 bg-card/50 p-3">
        <div className="flex gap-3"><div className="h-32 w-24 rounded-md skeleton-shimmer" />
          <div className="flex-1 space-y-2"><div className="h-4 w-1/2 rounded skeleton-shimmer" />
            <div className="h-3 w-1/3 rounded skeleton-shimmer" /><div className="h-3 w-2/3 rounded skeleton-shimmer" /></div>
        </div>
      </div>)}
    </div>}><ActorMatchesSection {...matches} /></Suspense>
  </motion.section>;
}
