import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { encodeSharedCollection, makeSharedCollection, type SharedCollection } from "@/lib/sharedCollection";

export function ShareCollectionDialog({ collection, titles }: { collection: SharedCollection; titles: string[] }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const preview = makeSharedCollection(collection);
  const url = `${window.location.origin}/shared-collection#${encodeSharedCollection(preview)}`;
  return <Dialog onOpenChange={() => setCopied(false)}>
    <DialogTrigger asChild><Button variant="outline">{t("auditRemediation.shareCollection", "Share collection")}</Button></DialogTrigger>
    <DialogContent>
      <DialogHeader><DialogTitle>{t("auditRemediation.sharePreview", "Preview shared collection")}</DialogTitle></DialogHeader>
      <p className="text-sm text-muted-foreground">{t("auditRemediation.shareWarning",
        "Anyone with this link can view this snapshot. It includes the name, description and up to 50 titles. Shared links cannot be revoked.")}</p>
      <div className="rounded-lg border p-3">
        <p className="font-semibold">{preview.name}</p><p className="text-sm">{preview.description}</p>
        <p className="text-xs text-muted-foreground">{t("auditRemediation.sharedTitleCount", "{{count}} titles", { count: preview.items.length })}</p>
        <ul className="mt-2 max-h-32 overflow-y-auto text-sm">{titles.slice(0, preview.items.length).map((title, index) => <li key={index}>{title}</li>)}</ul>
      </div>
      <Input readOnly value={url} aria-label={t("auditRemediation.shareLink", "Share link")} onFocus={(event) => event.target.select()} />
      {url.length > 8000 && <p role="alert">{t("auditRemediation.shareTooLong", "This link is too long. Shorten the collection description.")}</p>}
      <Button disabled={url.length > 8000} onClick={async () => {
        try { await navigator.clipboard.writeText(url); setCopied(true); } catch { setCopied(false); }
      }}>{copied ? t("common.copied", "Copied") : t("auditRemediation.copyLink", "Copy link")}</Button>
    </DialogContent>
  </Dialog>;
}
