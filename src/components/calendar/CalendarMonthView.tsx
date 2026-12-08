// Calendar month view: grid of days with up to two releases each and a "+ more" overflow.
import { format, isSameMonth, isToday } from 'date-fns';
import { Film, Tv } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CalendarItem } from './calendarTypes';

type CalendarMonthViewProps = {
  monthDays: Date[];
  itemsByDate: Map<string, CalendarItem[]>;
  currentDate: Date;
  setSelectedItem: (item: { id: number; type: 'movie' | 'tv' } | null) => void;
  setDayModalItems: (items: CalendarItem[] | null) => void;
  setDayModalDate: (date: Date | null) => void;
};

export function CalendarMonthView({
  monthDays,
  itemsByDate,
  currentDate,
  setSelectedItem,
  setDayModalItems,
  setDayModalDate,
}: CalendarMonthViewProps) {
  return (
    <div className="ct-panel overflow-hidden rounded-3xl border border-border/40 bg-card/30">
      {/* Grid Headers */}
      <div className="grid grid-cols-7 border-b border-border/40 text-center bg-card/60 py-3 font-bold text-xs text-muted-foreground">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>

      {/* Grid cells */}
      <div className="grid grid-cols-7 divide-y divide-x divide-border/40">
        {monthDays.map((day) => {
          const dateKey = format(day, 'yyyy-MM-dd');
          const dayItems = itemsByDate.get(dateKey) || [];
          const isCurrentDay = isToday(day);
          const isCurrentMonth = isSameMonth(day, currentDate);

          return (
            <div
              key={dateKey}
              className={cn(
                "min-h-[85px] sm:min-h-[120px] p-2 flex flex-col justify-between border-b border-r border-border/40 transition-all hover:bg-muted/5 relative",
                !isCurrentMonth && "opacity-30 bg-muted/5",
                isCurrentDay && "bg-primary/5 ring-1 ring-primary/20"
              )}
            >
              <div className="flex items-center justify-between">
                <span
                  className={cn(
                    "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-black",
                    isCurrentDay && "bg-primary text-primary-foreground shadow-sm"
                  )}
                >
                  {format(day, 'd')}
                </span>
                {dayItems.length > 0 && (
                  <span className="text-[9px] text-muted-foreground font-black hidden sm:inline">
                    {dayItems.length} {dayItems.length === 1 ? 'release' : 'releases'}
                  </span>
                )}
              </div>

              <div className="mt-1 flex-1 flex flex-col justify-end space-y-1">
                {/* Desktop: show up to 2 items list */}
                <div className="hidden sm:block space-y-1">
                  {dayItems.slice(0, 2).map((item) => (
                    <button
                      key={`${item.type}-${item.id}`}
                      onClick={() => setSelectedItem({ id: item.id, type: item.type })}
                      className={cn(
                        "w-full text-left truncate text-[10px] font-semibold px-1.5 py-0.5 rounded border flex items-center gap-1 transition",
                        item.type === 'movie'
                          ? "bg-primary/10 border-primary/20 text-primary hover:bg-primary/15"
                          : "bg-amber-500/10 border-amber-500/20 text-amber-500 hover:bg-amber-500/15"
                      )}
                    >
                      {item.type === 'movie' ? <Film className="h-2.5 w-2.5 shrink-0" /> : <Tv className="h-2.5 w-2.5 shrink-0" />}
                      <span className="truncate">{item.title}</span>
                    </button>
                  ))}
                  {dayItems.length > 2 && (
                    <button
                      onClick={() => {
                        setDayModalItems(dayItems);
                        setDayModalDate(day);
                      }}
                      className="w-full text-center text-[9px] font-bold text-muted-foreground hover:text-foreground py-0.5 bg-muted/20 rounded border border-border/40"
                    >
                      + {dayItems.length - 2} more
                    </button>
                  )}
                </div>

                {/* Mobile: mini dots */}
                <div className="flex sm:hidden gap-1 justify-center mt-1">
                  {dayItems.slice(0, 4).map((item, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        item.type === 'movie' ? "bg-primary" : "bg-amber-500"
                      )}
                    />
                  ))}
                  {dayItems.length > 4 && (
                    <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground" />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
