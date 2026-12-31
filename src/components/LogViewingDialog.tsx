import { useState } from "react";
import { format } from "date-fns";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useViewingDiary } from "@/hooks/useViewingDiary";

export function LogViewingDialog({ id, type, title }: { id: number; type: "movie" | "tv"; title: string }) {
  const { t } = useTranslation();
  const { add } = useViewingDiary(false);
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [saved, setSaved] = useState(false);
  return <Dialog open={open} onOpenChange={(next) => { setOpen(next); setSaved(false); add.reset(); }}>
    <DialogTrigger asChild><Button variant="outline">{t("auditRemediation.logViewing", "Log viewing")}</Button></DialogTrigger>
    <DialogContent>
      <DialogHeader><DialogTitle>{t("auditRemediation.logViewing", "Log viewing")} · {title}</DialogTitle></DialogHeader>
      <p className="text-sm text-muted-foreground">{t("auditRemediation.diaryHint", "Each entry records a viewing date. You can log the same title again for a rewatch.")}</p>
      <form className="space-y-3" onSubmit={async (event) => {
        event.preventDefault();
        try { await add.mutateAsync({ media_id: id, media_type: type, title: title.slice(0, 200), watched_on: date }); setSaved(true); } catch { /* shown below */ }
      }}>
        <Label htmlFor="viewing-date">{t("auditRemediation.viewingDate", "Viewing date")}</Label>
        <Input id="viewing-date" className="h-11 focus-visible:outline-2 focus-visible:outline-offset-2 dark:[color-scheme:dark]" type="date" required max={format(new Date(), "yyyy-MM-dd")} value={date} onChange={(event) => { setDate(event.target.value); setSaved(false); }} />
        {add.isError && <p role="alert">{t("auditRemediation.diaryError", "Could not save or load the diary. Please try again.")}</p>}
        {saved ? <p role="status">{t("auditRemediation.diarySaved", "Viewing saved.")} <Link className="underline" to="/diary" onClick={() => setOpen(false)}>{t("auditRemediation.viewDiary", "View diary")}</Link></p>
          : <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("common.cancel", "Cancel")}</Button>
            <Button type="submit" disabled={add.isPending}>{t("common.save", "Save")}</Button>
          </div>}
      </form>
    </DialogContent>
  </Dialog>;
}
