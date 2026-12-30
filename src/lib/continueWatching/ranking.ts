/**
 * Classement de « Continue Watching » : fonction pure.
 *
 * La série regardée le plus récemment passe en premier. Le nombre d'épisodes
 * vus n'intervient plus, pour qu'une longue série ancienne ne masque pas celle
 * commencée ce soir.
 *
 * L'achèvement est décidé uniquement par isShowDefinitelyCompleted().
 */

import type { UserShowProgress } from "@/types/continueWatching";
import { isShowDefinitelyCompleted } from "./progress";

export function rankShows(
  shows: UserShowProgress[],
  { limit = 50 }: { limit?: number } = {},
): UserShowProgress[] {
  return shows
    .filter((show) => !isShowDefinitelyCompleted(show))
    .sort((a, b) => Date.parse(b.lastActivityAt) - Date.parse(a.lastActivityAt))
    .slice(0, limit);
}
