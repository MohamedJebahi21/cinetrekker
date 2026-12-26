import { useTranslation } from "react-i18next";

export function DocumentContents({ items }: { items: { id: string; label: string }[] }) {
  const { t } = useTranslation();
  return (
    <nav aria-label={t("common.contents", "Contents")} className="border-y border-border/60 py-4">
      <p className="mb-2 text-sm font-semibold text-foreground">{t("common.contents", "Contents")}</p>
      <ul className="flex flex-wrap gap-x-5 gap-y-1">
        {items.map(({ id, label }) => <li key={id}><a className="inline-flex min-h-9 items-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline" href={"#" + id}>{label}</a></li>)}
      </ul>
    </nav>
  );
}
