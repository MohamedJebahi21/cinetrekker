import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/AuthContext";
import { useViewingDiary } from "@/hooks/useViewingDiary";
import { Button } from "@/components/ui/button";
import { GUEST_DIARY_KEY, parseGuestDiary } from "@/lib/viewingDiary";
import { buildMediaPath } from "@/lib/seo";

export default function ViewingDiary() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const diary = useViewingDiary();
  let guestCount = 0;
  try { guestCount = parseGuestDiary(localStorage.getItem(GUEST_DIARY_KEY)).length; } catch { /* unavailable */ }
  return <main className="page-container min-h-screen pb-24 pt-24">
    <Link to="/watched" className="text-primary underline">{t("watched.title", "Watched")}</Link>
    <h1 className="mt-4 text-3xl font-bold">{t("auditRemediation.viewDiary", "Viewing diary")}</h1>
    <p className="mt-2 text-muted-foreground">{t("auditRemediation.diaryHint", "Each entry records a viewing date. You can log the same title again for a rewatch.")}</p>
    {user && guestCount > 0 && <div className="mt-4">
      <Button variant="outline" disabled={diary.importGuest.isPending} onClick={() => diary.importGuest.mutate()}>
        {t("auditRemediation.importDiary", "Import {{count}} local entries", { count: guestCount })}
      </Button>
      {diary.importGuest.isError && <p role="alert">{t("auditRemediation.diaryError", "Could not save or load the diary. Please try again.")}</p>}
    </div>}
    {diary.isLoading ? <p role="status">{t("common.loading", "Loading…")}</p>
      : diary.isError ? <p role="alert">{t("auditRemediation.diaryError", "Could not save or load the diary. Please try again.")} <Button onClick={() => void diary.refetch()}>{t("common.retry", "Retry")}</Button></p>
      : !diary.data?.length ? <p className="mt-5">{t("auditRemediation.diaryEmpty", "Open a title and choose Log viewing to start your diary.")}</p>
      : <ul className="mt-6 space-y-2">{diary.data.map((entry) => <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
        <div><Link className="font-semibold text-primary underline" to={buildMediaPath(entry.media_type, entry.media_id, entry.title)}>{entry.title}</Link>
          <p className="text-sm text-muted-foreground">{entry.watched_on}</p></div>
        <Button variant="outline" disabled={diary.remove.isPending} onClick={() => {
          if (window.confirm(t("auditRemediation.removeDiaryConfirm", "Remove this diary entry?"))) diary.remove.mutate(entry.id);
        }}>{t("common.remove", "Remove")}</Button>
      </li>)}</ul>}
    {diary.remove.isError && <p role="alert">{t("auditRemediation.diaryError", "Could not save or load the diary. Please try again.")}</p>}
  </main>;
}
