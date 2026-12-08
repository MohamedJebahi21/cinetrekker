// Dialog listing every release of one day (opened from the month view's "+ more").
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { getImageUrl } from '@/services/tmdb';
import { activateOnKey, type CalendarItem } from './calendarTypes';

type CalendarDayDialogProps = {
  dayModalItems: CalendarItem[] | null;
  dayModalDate: Date | null;
  setDayModalItems: (items: CalendarItem[] | null) => void;
  setSelectedItem: (item: { id: number; type: 'movie' | 'tv' } | null) => void;
};

export function CalendarDayDialog({
  dayModalItems,
  dayModalDate,
  setDayModalItems,
  setSelectedItem,
}: CalendarDayDialogProps) {
  return (
    <Dialog open={!!dayModalItems} onOpenChange={(open) => { if (!open) setDayModalItems(null); }}>
      <DialogContent className="max-w-md rounded-2xl border border-border/50 bg-card/95 p-6 shadow-2xl backdrop-blur-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-black tracking-tight text-foreground">
            Releases on {dayModalDate && format(dayModalDate, 'MMMM d, yyyy')}
          </DialogTitle>
        </DialogHeader>
        <div className="mt-4 space-y-3 max-h-[350px] overflow-y-auto pr-1">
          {dayModalItems?.map((item) => (
            <div
              key={`${item.type}-${item.id}`}
              role="button"
              tabIndex={0}
              aria-label={`View details for ${item.title}`}
              onClick={() => {
                setDayModalItems(null);
                setSelectedItem({ id: item.id, type: item.type });
              }}
              onKeyDown={activateOnKey(() => {
                setDayModalItems(null);
                setSelectedItem({ id: item.id, type: item.type });
              })}
              className="flex items-center gap-3 rounded-xl border border-border/50 bg-muted/20 p-2 hover:bg-muted/40 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="relative aspect-[2/3] w-10 overflow-hidden rounded-lg border border-border/40">
                <img src={getImageUrl(item.posterPath, 'w92')} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="truncate text-sm font-bold text-foreground">{item.title}</h4>
                <p className="text-xs text-muted-foreground">{item.network}</p>
              </div>
              <Badge className={item.type === 'movie' ? "bg-primary" : "bg-amber-500 text-black"}>
                {item.type === 'movie' ? 'Movie' : 'TV'}
              </Badge>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
