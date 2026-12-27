import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { filterSearchParams, parseSavedSearchFilters, SAVED_FILTERS_KEY, type SavedSearchFilter } from "@/lib/savedSearchFilters";

export function SavedSearchFilters({ params, onApply }: {
  params: URLSearchParams; onApply: (params: URLSearchParams) => void;
}) {
  const { t } = useTranslation();
  const [saved, setSaved] = useState(() => {
    try { return parseSavedSearchFilters(localStorage.getItem(SAVED_FILTERS_KEY)); } catch { return []; }
  });
  const [name, setName] = useState("");
  const [storageError, setStorageError] = useState(false);
  const filters = filterSearchParams(params);
  const update = (next: SavedSearchFilter[]) => {
    try {
      localStorage.setItem(SAVED_FILTERS_KEY, JSON.stringify(next));
      setSaved(next);
      setStorageError(false);
      return true;
    } catch { setStorageError(true); return false; }
  };
  return (
    <details className="mb-4 rounded-xl border border-border/60 bg-card/40 p-3">
      <summary className="cursor-pointer text-sm font-semibold">{t("auditRemediation.savedFilters", "Saved filters")}</summary>
      <p className="mt-2 text-xs text-muted-foreground">{t("auditRemediation.filtersLocal", "Filter presets stay on this device. Search text is excluded.")}</p>
      <form className="mt-3 flex flex-wrap gap-2" onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim() || !filters || saved.length >= 20) return;
        if (update([...saved, { name: name.trim(), filters }])) setName("");
      }}>
        <Input className="max-w-xs" value={name} maxLength={60} onChange={(event) => setName(event.target.value)}
          aria-label={t("auditRemediation.filterName", "Filter name")} placeholder={t("auditRemediation.filterName", "Filter name")} />
        <Button type="submit" variant="outline" disabled={!name.trim() || !filters || saved.length >= 20}>
          {t("auditRemediation.saveFilters", "Save current filters")}
        </Button>
      </form>
      {storageError && <p role="alert">{t("auditRemediation.storageError", "Could not save on this device.")}</p>}
      <ul className="mt-2 space-y-1">
        {saved.map((entry, index) => <li key={`${entry.name}-${index}`} className="flex items-center gap-2">
          <Button type="button" variant="ghost" onClick={() => onApply(new URLSearchParams(entry.filters))}>{entry.name}</Button>
          <Button type="button" variant="ghost" onClick={() => update(saved.filter((_, i) => i !== index))}>
            {t("common.remove", "Remove")}
          </Button>
        </li>)}
      </ul>
    </details>
  );
}
