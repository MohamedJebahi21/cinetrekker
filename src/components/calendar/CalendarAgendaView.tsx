// Calendar agenda view: a vertical timeline of days that have releases, with wide cards.
import type React from 'react';
import { format, isToday } from 'date-fns';
import { Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Image } from '@/components/ui/Image';
import { getBackdropUrl, getImageUrl } from '@/services/tmdb';
import { cn } from '@/lib/utils';
import { activateOnKey, type CalendarItem } from './calendarTypes';

type CalendarAgendaViewProps = {
  calendarRange: 'week' | 'month';
  monthDays: Date[];
  weekDays: Date[];
  itemsByDate: Map<string, CalendarItem[]>;
  setSelectedItem: (item: { id: number; type: 'movie' | 'tv' } | null) => void;
  watchlistMovieIds: Set<number>;
  followedShowIds: Set<number>;
  handleWatchlistToggle: (e: React.MouseEvent, item: CalendarItem) => void;
  handleFollowToggle: (e: React.MouseEvent, item: CalendarItem) => void;
};

export function CalendarAgendaView({
  calendarRange,
  monthDays,
  weekDays,
  itemsByDate,
  setSelectedItem,
  watchlistMovieIds,
  followedShowIds,
  handleWatchlistToggle,
  handleFollowToggle,
}: CalendarAgendaViewProps) {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {(calendarRange === 'month' ? monthDays : weekDays).map((day) => {
        const dateKey = format(day, 'yyyy-MM-dd');
        const dayItems = itemsByDate.get(dateKey) || [];
        if (dayItems.length === 0) return null;

        const isCurrentDay = isToday(day);

        return (
          <div key={dateKey} className="relative pl-6 md:pl-28 group">
            
            {/* Desktop Left-Sticky Date Panel */}
            <div className="hidden md:block absolute left-0 top-1.5 text-right w-20">
              <span className={cn("text-xs font-black uppercase tracking-wider block", isCurrentDay ? "text-primary animate-pulse" : "text-muted-foreground")}>
                {format(day, 'EEE')}
              </span>
              <span className={cn(
                "inline-flex h-9 w-9 items-center justify-center rounded-full text-lg font-black mt-1",
                isCurrentDay ? "bg-primary text-primary-foreground shadow-lg" : "text-foreground/90"
              )}>
                {format(day, 'd')}
              </span>
              <span className="text-[10px] block text-muted-foreground/60 font-semibold mt-1">
                {format(day, 'MMM')}
              </span>
            </div>

            {/* Timeline Connector Line */}
            <div className="absolute left-3 md:left-[96px] top-4 bottom-0 w-0.5 bg-border/40 group-last:bg-transparent" />
            <div className={cn(
              "absolute left-2.5 md:left-[94px] top-1.5 h-2 w-2 rounded-full border-2",
              isCurrentDay ? "bg-primary border-primary" : "bg-muted-foreground/30 border-muted-foreground/20"
            )} />

            {/* Mobile Date Header */}
            <div className="flex md:hidden items-center gap-2 mb-3">
              <span className={cn("text-sm font-bold uppercase", isCurrentDay ? "text-primary" : "text-foreground")}>
                {format(day, 'EEEE, MMM d')}
              </span>
              {isCurrentDay && <Badge className="bg-primary text-primary-foreground text-[8px] font-bold">Today</Badge>}
            </div>

            {/* Wide Releases Cards */}
            <div className="space-y-4">
              {dayItems.map((item) => (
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
                    "group relative overflow-hidden rounded-2xl border border-border/50 bg-card p-4 transition-all duration-300 hover:border-primary/40 hover:-translate-y-0.5 hover:shadow-lg cursor-pointer flex flex-col sm:flex-row gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                    item.isFollowed && "ring-1 ring-primary/40"
                  )}
                >
                  {/* Backdrop backdrop-image panel */}
                  {item.backdropPath && (
                    <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-[0.05] overflow-hidden pointer-events-none">
                      <img
                        src={getBackdropUrl(item.backdropPath, 'w300') ?? undefined}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}

                  <div className="relative aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-xl border border-border/40 shadow-sm">
                    <Image
                      src={getImageUrl(item.posterPath, 'w185')}
                      alt=""
                      width={185}
                      height={278}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  </div>

                  <div className="flex-1 space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className={item.type === 'movie' ? "bg-primary" : "bg-amber-500 text-black"}>
                        {item.type === 'movie' ? 'Movie' : 'TV Series'}
                      </Badge>
                      {item.voteAverage && item.voteAverage > 0 && (
                        <span className="flex items-center gap-1 text-xs font-bold text-yellow-500">
                          <Star className="h-3 w-3 fill-current" />
                          {item.voteAverage.toFixed(1)}
                        </span>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {item.network}
                      </span>
                    </div>

                    <h3 className="text-lg font-black tracking-tight text-foreground group-hover:text-primary transition-colors truncate">
                      {item.title}
                    </h3>

                    {item.type === 'tv' && item.seasonNumber && (
                      <p className="text-xs font-bold text-muted-foreground/80">
                        Season {item.seasonNumber} • Episode {item.episodeNumber}
                      </p>
                    )}

                    <p className="text-xs text-muted-foreground/90 line-clamp-2 leading-relaxed max-w-2xl pr-4">
                      {item.overview || 'Overview details not available.'}
                    </p>
                  </div>

                  {/* Card Actions Panel */}
                  <div className="flex sm:flex-col items-center justify-end gap-2 shrink-0">
                    {item.type === 'movie' ? (
                      <Button
                        variant={watchlistMovieIds.has(item.id) ? 'destructive' : 'secondary'}
                        size="sm"
                        onClick={(e) => handleWatchlistToggle(e, item)}
                        className="rounded-full w-full sm:w-auto"
                      >
                        {watchlistMovieIds.has(item.id) ? 'Remove' : 'Watchlist'}
                      </Button>
                    ) : (
                      <Button
                        variant={followedShowIds.has(item.id) ? 'destructive' : 'secondary'}
                        size="sm"
                        onClick={(e) => handleFollowToggle(e, item)}
                        className="rounded-full w-full sm:w-auto"
                      >
                        {followedShowIds.has(item.id) ? 'Unfollow' : 'Follow'}
                      </Button>
                    )}
                  </div>

                </div>
              ))}
            </div>

          </div>
        );
      })}
    </div>
  );
}
