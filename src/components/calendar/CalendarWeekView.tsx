// Calendar week view: one column per day with compact release cards and quick actions.
import type React from 'react';
import { useTranslation } from 'react-i18next';
import { format, isBefore, isToday, parseISO } from 'date-fns';
import { Calendar as CalendarIcon, Minus, Plus, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Image } from '@/components/ui/Image';
import { getImageUrl } from '@/services/tmdb';
import { cn } from '@/lib/utils';
import { activateOnKey, type CalendarItem } from './calendarTypes';

type CalendarWeekViewProps = {
  weekDays: Date[];
  itemsByDate: Map<string, CalendarItem[]>;
  setSelectedItem: (item: { id: number; type: 'movie' | 'tv' } | null) => void;
  watchlistMovieIds: Set<number>;
  followedShowIds: Set<number>;
  handleWatchlistToggle: (e: React.MouseEvent, item: CalendarItem) => void;
  handleFollowToggle: (e: React.MouseEvent, item: CalendarItem) => void;
};

export function CalendarWeekView({
  weekDays,
  itemsByDate,
  setSelectedItem,
  watchlistMovieIds,
  followedShowIds,
  handleWatchlistToggle,
  handleFollowToggle,
}: CalendarWeekViewProps) {
  const { t } = useTranslation();
  return (
    <div className="ct-panel overflow-hidden rounded-3xl border border-border/40 bg-card/30">
      <div className="grid grid-cols-1 divide-y divide-border md:grid-cols-7 md:divide-y-0 md:divide-x">
        {weekDays.map((day) => {
          const dateKey = format(day, 'yyyy-MM-dd');
          const dayItems = itemsByDate.get(dateKey) || [];
          const isCurrentDay = isToday(day);
          const isPastDay = isBefore(day, new Date()) && !isCurrentDay;
          const sortedItems = [...dayItems].sort(
            (a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime()
          );

          return (
            <div key={dateKey} className="flex flex-col min-w-0">
              {/* Day Header */}
              <div
                className={cn(
                  "border-b border-border/40 p-4 text-center md:sticky md:top-0 z-20 backdrop-blur-md",
                  isCurrentDay ? "bg-primary/10" : isPastDay ? "bg-muted/30" : "bg-card/40"
                )}
              >
                <span className={cn("text-[10px] font-black uppercase tracking-widest block mb-0.5", isCurrentDay ? "text-primary" : "text-muted-foreground")}>
                  {format(day, 'EEEE')}
                </span>
                <span className={cn(
                  "inline-flex h-9 w-9 items-center justify-center rounded-full text-lg font-black transition-all",
                  isCurrentDay ? "bg-primary text-primary-foreground shadow-lg" : "text-foreground"
                )}>
                  {format(day, 'd')}
                </span>
                <span className="text-[10px] block text-muted-foreground font-semibold mt-1">
                  {format(day, 'MMM')}
                </span>
              </div>

              {/* Day Items Stack */}
              <div className={cn(
                "flex-1 p-3 space-y-3 min-h-[120px] md:min-h-[380px] transition-colors",
                isCurrentDay ? "bg-primary/5" : isPastDay ? "bg-muted/10" : "bg-background/10"
              )}>
                {sortedItems.length > 0 ? (
                  sortedItems.map((item) => (
                    <div
                      key={`${item.type}-${item.id}`}
                      role="button"
                      tabIndex={0}
                      aria-label={`View details for ${item.title}`}
                      onClick={() => setSelectedItem({ id: item.id, type: item.type })}
                      onKeyDown={activateOnKey(() =>
                        setSelectedItem({ id: item.id, type: item.type }),
                      )}
                      className={cn(
                        "group relative flex items-center gap-3 rounded-xl border border-border/50 bg-card p-2.5 transition-all duration-300 hover:border-primary/40 hover:-translate-y-0.5 hover:shadow-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                        item.isFollowed && "ring-1 ring-primary/40"
                      )}
                    >
                      {/* Card Quick-Action Overlay */}
                      <div className="absolute right-2 top-2 z-10 opacity-100 transition-opacity duration-200 md:opacity-0 md:group-hover:opacity-100">
                        {item.type === 'movie' ? (
                          <button
                            type="button"
                            onClick={(e) => handleWatchlistToggle(e, item)}
                            aria-label={
                              watchlistMovieIds.has(item.id)
                                ? t("actions.removeFromWatchlistTitle", "Remove {{title}} from watchlist", { title: item.title })
                                : t("actions.addToWatchlistTitle", "Add {{title}} to watchlist", { title: item.title })
                            }
                            className={cn(
                              "flex h-11 w-11 items-center justify-center rounded-full shadow-md backdrop-blur border text-white transition",
                              watchlistMovieIds.has(item.id)
                                ? "bg-destructive border-destructive/20 hover:bg-destructive/80"
                                : "bg-primary border-primary/20 hover:bg-primary/80"
                            )}
                          >
                            {watchlistMovieIds.has(item.id) ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => handleFollowToggle(e, item)}
                            aria-label={
                              followedShowIds.has(item.id)
                                ? t("calendar.unfollowTitle", "Unfollow {{title}}", { title: item.title })
                                : t("calendar.followTitle", "Follow {{title}}", { title: item.title })
                            }
                            className={cn(
                              "flex h-11 w-11 items-center justify-center rounded-full shadow-md backdrop-blur border text-white transition",
                              followedShowIds.has(item.id)
                                ? "bg-destructive border-destructive/20 hover:bg-destructive/80"
                                : "bg-amber-500 border-amber-500/20 hover:bg-amber-500/80"
                            )}
                          >
                            <Star className={cn("h-4 w-4", followedShowIds.has(item.id) && "fill-current")} />
                          </button>
                        )}
                      </div>

                      <div className="relative aspect-[2/3] w-12 shrink-0 overflow-hidden rounded-lg border border-border/40">
                        <Image
                          src={getImageUrl(item.posterPath, 'w154')}
                          alt=""
                          width={154}
                          height={231}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          loading="lazy"
                          showSkeleton
                        />
                        {item.voteAverage && item.voteAverage > 0 && (
                          <div className="absolute bottom-0.5 right-0.5 flex h-4 items-center justify-center rounded bg-black/80 px-1 text-[8px] font-black text-yellow-500">
                            {item.voteAverage.toFixed(1)}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <Badge className={cn(
                            "px-1 py-0 text-[8px] font-bold border-0 leading-none",
                            item.type === 'movie' ? "bg-primary text-primary-foreground" : "bg-amber-500 text-black"
                          )}>
                            {item.type === 'movie' ? 'Movie' : 'TV'}
                          </Badge>
                          {item.isFollowed && (
                            <Star className="h-3 w-3 fill-primary text-primary" />
                          )}
                        </div>
                        <h4 className="truncate text-xs font-bold leading-tight group-hover:text-primary transition-colors">
                          {item.title}
                        </h4>
                        {item.type === 'tv' && item.seasonNumber && (
                          <p className="text-[10px] text-muted-foreground">
                            S{item.seasonNumber} E{item.episodeNumber}
                          </p>
                        )}
                        <p className="truncate text-[9px] text-muted-foreground">
                          {item.network}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="flex h-full flex-col items-center justify-center py-12 text-center opacity-30">
                    <CalendarIcon className="w-8 h-8 text-muted-foreground/30 mb-2" />
                    <p className="text-[10px] font-bold text-muted-foreground">No releases</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
