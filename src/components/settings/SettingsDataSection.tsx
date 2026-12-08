// Settings "Data" section: JSON export, library import, and account deletion.
import type { User } from "@supabase/supabase-js";
import { Link } from "react-router-dom";
import { Database, Download, ShieldAlert, Trash2 } from "lucide-react";
import { LibraryImporterDialog } from "@/components/LibraryImporterDialog";
import { Button } from "@/components/ui/button";
import { Divider, SettingsSection } from "./SettingsPrimitives";

type SettingsDataSectionProps = {
  text: (key: string, fallback: string) => string;
  exportData: () => Promise<void>;
  isExportingData: boolean;
  setDeleteDialog: (open: boolean) => void;
  isDeletingData: boolean;
  user: User | null;
};

export function SettingsDataSection({
  text,
  exportData,
  isExportingData,
  setDeleteDialog,
  isDeletingData,
  user,
}: SettingsDataSectionProps) {
  return (
    <SettingsSection
      id="section-data"
      label={text("settings.dataManagementSection", "Data")}
      icon={Database}
      title={text("settings.dataManagementTitle", "Data management")}
      description={text("settings.dataManagementDesc", "Export a copy of your data or permanently remove your account.")}
    >
      {/* Export */}
      <div className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Download className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <div>
            <p className="text-sm font-medium text-foreground">
              {text("settings.downloadDataTitle", "Export your data")}
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {text("settings.downloadDataDesc", "Download your profile, settings, watchlist, and history as a JSON file.")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <LibraryImporterDialog />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0 gap-2"
            onClick={() => void exportData()}
            disabled={isExportingData}
          >
          <Download className="h-3.5 w-3.5" />
          {isExportingData
            ? text("settings.preparingExport", "Preparing…")
            : text("settings.exportData", "Export data")}
        </Button>
        </div>
      </div>

      <Divider />

      {/* Danger zone */}
      <div className="py-4">
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">
                {text("settings.dangerZone", "Delete account data")}
              </p>
              <p className="mt-1 text-sm text-muted-foreground leading-snug">
                {text("settings.dangerZoneDesc", "Permanently removes your profile, preferences, watchlist, and history. This cannot be undone.")}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {text("settings.dangerZoneHelp", "Full identity-provider account removal may require a separate privacy request.")}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <div className="flex gap-2">
                  <Button asChild size="sm" variant="link" className="h-auto p-0 text-xs text-muted-foreground">
                    <Link to="/privacy">{text("settings.privacyPolicyLink", "Privacy policy")}</Link>
                  </Button>
                  <span className="text-muted-foreground/40">·</span>
                  <Button asChild size="sm" variant="link" className="h-auto p-0 text-xs text-muted-foreground">
                    <Link to="/feedback">{text("settings.feedbackPageLink", "Feedback")}</Link>
                  </Button>
                </div>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="ml-auto gap-2"
                  onClick={() => setDeleteDialog(true)}
                  disabled={isDeletingData}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {user
                    ? text("settings.deleteAccount", "Delete account")
                    : text("settings.clearThisDevice", "Clear this device")}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </SettingsSection>
  );
}
