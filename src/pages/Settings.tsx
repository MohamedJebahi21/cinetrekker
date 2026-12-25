import { useTranslation } from "react-i18next";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { RealtimeChannel } from "@supabase/supabase-js";
import {
  Settings as SettingsIcon,
  Lock,
  Bookmark,
  TrendingUp,
  Sparkles,
  UserRound,
  Languages,
  Accessibility,
  Eye,
  EyeOff,
  Check,
  Globe,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { logger } from "@/lib/logger";
import { profileService } from "@/services/profile";
import { changeLanguage, languages } from "@/i18n";
import { cn } from "@/lib/utils";
import { StickySaveBar } from "@/components/StickySaveBar";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import SEO from "@/components/SEO";
import { useContentPolicy } from "@/contexts/content-policy-context";
import { humanizeUiText } from "@/lib/humanize-ui-text";
import { SafetyLevel } from "@/lib/contentFilter";
import {
  hasSettingsChanged,
  normalizeSettingsState,
  readStoredProfileData,
  readStoredSettings,
  type SettingsState,
} from "@/pages/settings.utils";
import { useUserLists } from "@/contexts/UserListsContext";
import { STORAGE_KEYS } from "@/contexts/userListsStorageKeys";
import { clearGuestWatchlist, clearGuestWatched } from "@/hooks/useGuestMediaLists";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/contexts/ThemeContext";
import {
  applyAccessibilityPreferencesToRoot,
  readAccessibilityPreferences,
  saveFontSizePreference,
  saveReduceMotionPreference,
} from "@/lib/accessibility-preferences";
import {
  BrowserPushError,
  disableBrowserPush,
  enableBrowserPush,
  getBrowserPushReadiness,
  type BrowserPushReadiness,
} from "@/lib/browserPush";
import {
  loadSyncedNotificationPreferences,
  readNotificationPreferences,
  saveNotificationPreferences,
  syncNotificationPreferences,
  type NotificationPreferences,
} from "@/lib/notificationPreferences";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Divider,
  SettingsSection,
  SettingsSwitchRow,
} from "@/components/settings/SettingsPrimitives";
import {
  DEFAULT_SETTINGS,
  NAV_ITEMS,
  pageVariants,
  rowVariants,
} from "@/components/settings/settingsConstants";
import { SettingsNotificationsSection } from "@/components/settings/SettingsNotificationsSection";
import { SettingsAccessibilitySection } from "@/components/settings/SettingsAccessibilitySection";
import { SettingsContentSafetySection } from "@/components/settings/SettingsContentSafetySection";
import { SettingsDataSection } from "@/components/settings/SettingsDataSection";


export default function Settings() {
  const { t, i18n } = useTranslation();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { maturityRating, setMaturityRating, isAgeKnown } = useContentPolicy();
  const { toast } = useToast();
  const { watchlist, watched, hiddenRecommendations } = useUserLists();
  const { theme, setTheme } = useTheme();

  const profileKey = useMemo(
    () => `cinetrekker_profile_${user?.id || "guest"}`,
    [user?.id],
  );

  const [settings, setSettings]               = useState<SettingsState>(DEFAULT_SETTINGS);
  const [isSaving, setIsSaving]               = useState(false);
  const [hasUnsavedChanges, setHasUnsaved]    = useState(false);
  const [isLoadingSettings, setIsLoading]     = useState(true);
  const [pulseRowId, setPulseRowId]           = useState<string | null>(null);
  const [isExportingData, setIsExporting]     = useState(false);
  const [isDeletingData, setIsDeleting]       = useState(false);
  const [isDeleteDialogOpen, setDeleteDialog] = useState(false);
  const [confirmResetOpen, setConfirmReset]   = useState(false);
  const [activeSection, setActiveSection]     = useState("section-account");
  const resetBtnRef = useRef<HTMLButtonElement | null>(null);

  const [fontSize, setFontSize] = useState<number>(
    () => readAccessibilityPreferences().fontSize,
  );
  const [reduceMotion, setReduceMotion] = useState<boolean>(
    () => readAccessibilityPreferences().reduceMotion,
  );
  const [notificationPreferences, setNotificationPreferences] = useState<NotificationPreferences>(
    () => readNotificationPreferences(user?.id),
  );
  const [browserPushReadiness, setBrowserPushReadiness] = useState<BrowserPushReadiness>(
    () => getBrowserPushReadiness(),
  );
  const [isUpdatingBrowserPush, setIsUpdatingBrowserPush] = useState(false);
  const [isPublicProfile, setIsPublicProfile] = useState(false);
  const [isUpdatingProfilePrivacy, setIsUpdatingProfilePrivacy] = useState(false);

  const text = useCallback(
    (key: string, fallback: string) => humanizeUiText(String(t(key, fallback))),
    [t],
  );

  const initialStateRef = useRef<SettingsState>(DEFAULT_SETTINGS);
  // Mirrors `hasUnsavedChanges` synchronously so async loads (getProfile /
  // realtime) can tell whether the user has in-progress edits before stomping them.
  const hasUnsavedRef = useRef(false);

  const hasSettingsChangedMemo = useCallback(
    () => hasSettingsChanged(initialStateRef.current, settings),
    [settings],
  );

  // Scroll-spy
  useEffect(() => {
    if (isLoadingSettings) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        }
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    NAV_ITEMS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [isLoadingSettings]);

  // Load settings
  useEffect(() => {
    let subscription: RealtimeChannel | null = null;
    let isMounted = true;

    const loadSettings = async () => {
      if (!isMounted) return;
      if (!user?.id) { setIsLoading(false); return; }

      setIsLoading(true);
      try {
        const apply = (loaded: SettingsState, opts?: { force?: boolean }) => {
          // A late server refresh (getProfile resolving, or a realtime push)
          // must not overwrite edits the user has already made but not saved.
          // `force` is used only for the initial load that seeds the baseline.
          if (!opts?.force && hasUnsavedRef.current) return;
          const normalized = normalizeSettingsState(loaded, DEFAULT_SETTINGS);
          setSettings(normalized);
          initialStateRef.current = normalized;
          hasUnsavedRef.current = false;
          setHasUnsaved(false);
        };

        apply(
          readStoredSettings(localStorage.getItem(profileKey), DEFAULT_SETTINGS) ?? DEFAULT_SETTINGS,
          { force: true },
        );

        void profileService.getProfile(user.id)
          .then((profile) => {
            if (!isMounted || !profile) return;
            setIsPublicProfile(profile.is_public ?? false);
            apply({ showWatchlist: profile.show_watchlist, showStats: profile.show_stats, allowRecommendations: profile.allow_recommendations });
          })
          .catch((e) => { if (isMounted) logger.error("Error loading settings", e); });

        if (isMounted) {
          const nextSubscription = await profileService.subscribeToProfile(user.id, (p) => {
            if (!isMounted) return;
            setIsPublicProfile(p.is_public ?? false);
            apply({ showWatchlist: p.show_watchlist, showStats: p.show_stats, allowRecommendations: p.allow_recommendations });
          });
          // Si la page a été quittée pendant l'abonnement, on le ferme aussitôt
          // pour éviter un canal temps réel orphelin (fuite mémoire et réseau).
          if (isMounted) {
            subscription = nextSubscription;
          } else {
            void nextSubscription.unsubscribe();
          }
        }
      } catch (e) {
        logger.error("Error loading settings", e);
        toast({ title: text("settings.loadErrorTitle", "Error loading settings"), description: text("settings.loadErrorDesc", "Using default settings."), variant: "destructive" });
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    void loadSettings();
    return () => { isMounted = false; subscription?.unsubscribe(); };
  }, [profileKey, text, toast, user?.id]);

  useEffect(() => {
    if (isLoadingSettings) return;
    const dirty = hasSettingsChangedMemo();
    hasUnsavedRef.current = dirty;
    setHasUnsaved(dirty);
  }, [isLoadingSettings, hasSettingsChangedMemo]);

  // Hash scroll
  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.replace("#", "");
    const el = document.getElementById(id);
    if (el) window.setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 40);
  }, [location.hash]);

  useEffect(() => {
    let cancelled = false;
    setNotificationPreferences(readNotificationPreferences(user?.id));

    if (!user?.id) return () => { cancelled = true; };

    void loadSyncedNotificationPreferences(user.id)
      .then((preferences) => {
        if (!cancelled) setNotificationPreferences(preferences);
      })
      .catch((error) => {
        logger.warn("Notification preferences could not sync", error);
      });

    return () => { cancelled = true; };
  }, [user?.id]);

  // Font size
  useEffect(() => {
    const clamped = saveFontSizePreference(fontSize);
    if (clamped !== fontSize) { setFontSize(clamped); return; }
    applyAccessibilityPreferencesToRoot();
  }, [fontSize]);

  // Reduce motion
  useEffect(() => {
    saveReduceMotionPreference(reduceMotion);
    applyAccessibilityPreferencesToRoot();
  }, [reduceMotion]);

  // ── Handlers ────────────────────────────────────────────────────────────────

  const triggerPulse = (rowId: string) => {
    setPulseRowId(rowId);
    window.setTimeout(() => setPulseRowId((a) => (a === rowId ? null : a)), 520);
  };

  const updateProfileSetting = (key: keyof typeof DEFAULT_SETTINGS, checked: boolean) => {
    setSettings((prev) => ({ ...prev, [key]: checked }));
    triggerPulse(key);
    toast({
      title: text("settings.changeSaved", "Preference updated"),
      description: text("settings.changeSavedDesc", "Your change will be included when you tap Save Changes."),
    });
  };

  const handleProfilePrivacyToggle = async () => {
    if (!user?.id) {
      toast({
        title: text("settings.profilePrivacySignIn", "Sign in to change profile privacy"),
        description: text(
          "settings.profilePrivacySignInDesc",
          "Profile visibility is connected to your CineTrekker account.",
        ),
      });
      return;
    }

    const previousIsPublic = isPublicProfile;
    const nextIsPublic = !previousIsPublic;
    setIsPublicProfile(nextIsPublic);
    setIsUpdatingProfilePrivacy(true);

    try {
      await profileService.updateProfile(user.id, { is_public: nextIsPublic });
      window.dispatchEvent(new CustomEvent("profileUpdated"));
      toast({
        title: nextIsPublic
          ? text("profile.publicModeEnabled", "Public profile enabled")
          : text("profile.privateModeEnabled", "Private profile enabled"),
        description: nextIsPublic
          ? text(
              "profile.publicModeEnabledDesc",
              "Other members can now view your public profile details.",
            )
          : text(
              "profile.privateModeEnabledDesc",
              "Your profile details are now hidden from other members.",
            ),
      });
    } catch (error) {
      logger.error("Profile privacy update failed", error);
      setIsPublicProfile(previousIsPublic);
      toast({
        title: text("profile.privacyUpdateFailed", "Privacy update failed"),
        description: text(
          "profile.privacyUpdateFailedDesc",
          "Your profile visibility could not be changed. Please try again.",
        ),
        variant: "destructive",
      });
    } finally {
      setIsUpdatingProfilePrivacy(false);
    }
  };

  const updateNotificationPreference = (
    key: keyof NotificationPreferences,
    checked: boolean,
  ) => {
    const next = saveNotificationPreferences(user?.id, {
      ...notificationPreferences,
      [key]: checked,
    });
    setNotificationPreferences(next);
    triggerPulse(`notification-${key}`);
    void syncNotificationPreferences(user?.id, next).catch((error) => {
      logger.warn("Notification preference sync failed", error);
    });
    toast({
      title: text("settings.notificationsUpdated", "Notification preference updated"),
      description: text("settings.notificationsUpdatedDesc", "This choice is active now and will sync to your account when available."),
    });
  };

  const handleBrowserPushChange = async () => {
    if (!user?.id) {
      toast({
        title: text("settings.browserAlertsSignInTitle", "Sign in to enable browser alerts"),
        description: text("settings.browserAlertsSignInDesc", "Browser alerts are connected to your CineTrekker account."),
      });
      return;
    }

    setIsUpdatingBrowserPush(true);
    try {
      const nextReadiness = notificationPreferences.browserPushEnabled
        ? await disableBrowserPush(user.id)
        : await enableBrowserPush(user.id);
      setBrowserPushReadiness(nextReadiness);
      setNotificationPreferences((current) => ({
        ...current,
        browserPushEnabled: !current.browserPushEnabled,
      }));
      toast({
        title: notificationPreferences.browserPushEnabled
          ? text("settings.browserAlertsDisabled", "Browser alerts disabled")
          : text("settings.browserAlertsEnabled", "Browser alerts enabled"),
        description: notificationPreferences.browserPushEnabled
          ? text("settings.browserAlertsDisabledDesc", "This device will no longer receive CineTrekker browser alerts.")
          : text("settings.browserAlertsEnabledDesc", "This device can now receive the updates you choose."),
      });
    } catch (error) {
      const description = error instanceof BrowserPushError
        ? error.message
        : text("settings.browserAlertsErrorDesc", "CineTrekker could not update browser alerts on this device.");
      setBrowserPushReadiness(getBrowserPushReadiness());
      toast({
        title: text("settings.browserAlertsError", "Browser alerts were not changed"),
        description,
        variant: "destructive",
      });
    } finally {
      setIsUpdatingBrowserPush(false);
    }
  };

  const handleSaveSettings = async () => {
    setIsSaving(true);
    try {
      const parsed = readStoredProfileData(localStorage.getItem(profileKey));
      localStorage.setItem(profileKey, JSON.stringify({ ...parsed, settings }));
      if (user?.id) {
        await profileService.updateProfile(user.id, {
          show_watchlist: settings.showWatchlist,
          show_stats: settings.showStats,
          allow_recommendations: settings.allowRecommendations,
        });
      }
      initialStateRef.current = { ...settings };
      hasUnsavedRef.current = false;
      setHasUnsaved(false);
      toast({ title: text("settings.settingsSaved", "Settings saved"), description: text("settings.settingsSavedDesc", "Your preferences have been updated.") });
    } catch (e) {
      logger.error("Error saving settings", e);
      toast({ title: text("settings.saveErrorTitle", "Error saving settings"), description: text("settings.saveErrorDesc", "Settings saved locally, but syncing to server failed."), variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelChanges = () => {
    setSettings({ ...initialStateRef.current });
    hasUnsavedRef.current = false;
    setHasUnsaved(false);
  };

  const handleLanguageChange = (langCode: string) => {
    void changeLanguage(langCode);
    toast({
      title: text("settings.languageUpdated", "Language updated"),
      description: `${text("settings.languageChangedTo", "Language changed to")} ${languages.find((l) => l.code === langCode)?.name}`,
    });
  };

  const updateSafetyMode = async (nextLevel: SafetyLevel) => {
    if (maturityRating === nextLevel) return;
    triggerPulse("content-safety");
    const { syncedRemotely } = await setMaturityRating(nextLevel);
    toast({
      title: syncedRemotely ? text("contentPolicy.savedTitle", "Safety settings updated") : text("contentPolicy.savedLocallyTitle", "Saved on this device"),
      description: text(
        syncedRemotely ? "contentPolicy.savedDescription" : "contentPolicy.savedLocallyDescription",
        syncedRemotely ? "Your content visibility preferences were saved right away." : "Your safety preference is active now.",
      ),
    });
  };

  const exportData = async () => {
    setIsExporting(true);
    try {
      const storedProfile = readStoredProfileData(localStorage.getItem(profileKey));
      const remoteProfile = user?.id ? await profileService.getProfile(user.id) : null;
      const payload = {
        exportedAt: new Date().toISOString(),
        app: "CineTrekker",
        version: "settings-export-v1",
        account: user ? { userId: user.id, email: user.email ?? null } : { userId: "guest", email: null },
        profile: remoteProfile ?? storedProfile,
        settings,
        contentSafety: { maturityRating, isAgeKnown },
        watchlist, watched, hiddenRecommendations,
      };
      const blob   = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url    = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href  = url;
      anchor.download = `cinetrekker-export-${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      toast({ title: text("settings.exportReadyTitle", "Export ready"), description: text("settings.exportReadyDesc", "Your profile, settings, and list data were downloaded as JSON.") });
    } catch (e) {
      logger.error("Error exporting data", e);
      toast({ title: text("settings.exportFailedTitle", "Export failed"), description: text("settings.exportFailedDesc", "Could not generate your data export. Please try again."), variant: "destructive" });
    } finally {
      setIsExporting(false);
    }
  };

  const clearLocalAccountData = useCallback(() => {
    localStorage.removeItem(profileKey);
    localStorage.removeItem(`cinetrekker_profile_favorites_${user?.id || "guest"}`);
    localStorage.removeItem(user?.id ? `${STORAGE_KEYS.hidden}_${user.id}` : STORAGE_KEYS.hidden);
    clearGuestWatchlist();
    clearGuestWatched();
    localStorage.setItem(user?.id ? `${STORAGE_KEYS.hidden}_${user.id}` : STORAGE_KEYS.hidden, JSON.stringify([]));
  }, [profileKey, user?.id]);

  // Ancien flux, conservé en secours tant que la migration
  // `delete_my_account` n'est pas appliquée sur la base de production.
  const delete_account_rows_from_client = async (userId: string) => {
    const results = await Promise.all([
      supabase.from("user_watchlist").delete().eq("user_id", userId),
      supabase.from("user_watched").delete().eq("user_id", userId),
      supabase.from("followed_shows").delete().eq("user_id", userId),
      supabase.from("watched_episodes").delete().eq("user_id", userId),
      supabase.from("movie_followers").delete().eq("user_id", userId),
      supabase.from("notifications").delete().eq("user_id", userId),
      supabase.from("collections").delete().eq("user_id", userId),
      supabase.from("push_subscriptions").delete().eq("user_id", userId),
      supabase.from("profiles").delete().eq("user_id", userId),
    ]);
    const err = results.find((r) => r.error)?.error;
    if (err) throw err;
  };

  const deleteAccountData = async () => {
    setIsDeleting(true);
    try {
      clearLocalAccountData();
      if (user?.id) {
        // L'avatar passe par l'API Storage, avant la suppression du compte
        // (après, la session ne serait plus valide).
        await supabase.storage.from("avatars").remove([`${user.id}/avatar.jpg`]);

        // Suppression complète et atomique côté serveur : données sociales,
        // données personnelles et compte d'authentification.
        const { error: rpcError } = await supabase.rpc("delete_my_account");
        if (rpcError) {
          // PGRST202 : la fonction n'existe pas encore (migration non appliquée).
          if (rpcError.code !== "PGRST202") throw rpcError;
          await delete_account_rows_from_client(user.id);
        }

        // Le compte peut déjà être supprimé : la déconnexion distante peut
        // échouer, mais la session locale est effacée dans tous les cas.
        try {
          await signOut();
        } catch (signOutError) {
          logger.warn("Sign-out after account deletion failed", signOutError);
        }
      }
      toast({
        title: text("settings.accountDeletedTitle", "Account data deleted"),
        description: user?.id
          ? text("settings.accountDeletedSignedInDesc", "Your CineTrekker profile data was removed and you were signed out.")
          : text("settings.accountDeletedGuestDesc", "This device's CineTrekker data was cleared."),
      });
      navigate(user?.id ? "/auth" : "/");
    } catch (e) {
      logger.error("Error deleting account data", e);
      toast({ title: text("settings.deletionFailedTitle", "Deletion failed"), description: text("settings.deletionFailedDesc", "We could not remove all account data. Please try again."), variant: "destructive" });
    } finally {
      setIsDeleting(false);
      setDeleteDialog(false);
    }
  };

  const resetAccessibility = () => {
    setFontSize(100);
    setReduceMotion(false);
    setTheme("dark");
    toast({ title: text("settings.accessibilityResetTitle", "Accessibility reset"), description: text("settings.accessibilityResetDesc", "Theme, text size, and motion preferences are back to defaults.") });
  };

  // ── Computed ─────────────────────────────────────────────────────────────────

  const currentLanguage       = languages.find((l) => l.code === i18n.language) || languages[0];
  const ageLabel              = isAgeKnown ? text("contentPolicy.verified", "Verified") : text("contentPolicy.notSet", "Not set");
  const familyFriendlyEnabled = maturityRating === SafetyLevel.STRICT;
  const teenSafeEnabled       = maturityRating === SafetyLevel.STRICT || maturityRating === SafetyLevel.MODERATE;

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <>
      <SEO
        title={text("settings.seoTitle", "Settings - CineTrekker")}
        description={text("settings.seoDescription", "Manage your account settings and preferences")}
        canonical="https://cinetrekker.pages.dev/settings"
      />

      <div className="page-container ct-page-shell max-w-5xl pt-20 pb-28 md:pb-12">

        {/* ── Mobile Sticky Category Rail ──────────────────────────────── */}
        <div className="sticky top-14 z-20 -mx-4 mb-6 flex items-center gap-1.5 overflow-x-auto border-b border-border/60 bg-background/95 px-4 py-2.5 backdrop-blur-md scrollbar-none lg:hidden">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => scrollTo(id)}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="h-3 w-3" />
                {label}
              </button>
            );
          })}
        </div>

        {/* ── Page heading ──────────────────────────────────────────────── */}
        <motion.div
          variants={rowVariants}
          initial="hidden"
          animate="visible"
          className="mb-6 flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 text-primary shadow-xs">
              <SettingsIcon className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                {text("nav.settings", "Settings")}
              </h1>
              <p className="text-sm text-muted-foreground">
                {text("settings.heroDescription", "Manage your account, privacy, and content preferences.")}
              </p>
            </div>
          </div>

          <AnimatePresence>
            {!hasUnsavedChanges && !isLoadingSettings && (
              <motion.div
                key="saved"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="hidden items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-400 sm:flex"
              >
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                All changes saved
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* ── Prominent Segmented Category Rail (tablet/mobile only — sidebar handles desktop) ─ */}
        <div className="mb-8 hidden w-full items-center gap-2 overflow-x-auto rounded-2xl border border-border/80 bg-card/90 p-2 shadow-lg backdrop-blur-xl ring-1 ring-white/10 scrollbar-none md:flex lg:hidden">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => scrollTo(id)}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all duration-150",
                  active
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "text-muted-foreground hover:bg-accent/80 hover:text-foreground",
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </div>

        {/* ── Layout ─────────────────────────────────────────────────────── */}
        <div className="flex gap-10 lg:items-start">

          {/* Sidebar navigation */}
          <motion.aside
            variants={rowVariants}
            initial="hidden"
            animate="visible"
            className="hidden w-44 shrink-0 lg:block"
          >
            <nav className="sticky top-24 space-y-0.5" aria-label="Settings sections">
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                const active = activeSection === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => scrollTo(id)}
                    className={cn(
                      "group flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150 relative",
                      active
                        ? "bg-primary/10 text-primary font-semibold shadow-xs"
                        : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                    )}
                  >
                    {active && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-4 rounded-r-full bg-primary" />
                    )}
                    <Icon className={cn("h-4 w-4 shrink-0 transition-colors", active ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
                    {label}
                  </button>
                );
              })}
            </nav>
          </motion.aside>

          {/* Main content */}
          {isLoadingSettings ? (
            <div className="min-w-0 flex-1 space-y-8" aria-busy="true" aria-label="Loading settings">
              {Array.from({ length: 4 }).map((_, index) => (
                <section
                  key={index}
                  className="rounded-2xl border border-border/80 bg-card/95 p-6 shadow-xl backdrop-blur-md ring-1 ring-white/5 transition-all duration-200 hover:border-primary/30"
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 h-5 w-5 shrink-0 animate-pulse rounded-md bg-muted" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="h-5 w-40 animate-pulse rounded-full bg-muted" />
                      <div className="h-4 w-72 max-w-full animate-pulse rounded-full bg-muted/75" />
                    </div>
                  </div>
                  <div className="mt-6 divide-y divide-border/50">
                    {Array.from({ length: index === 0 ? 2 : 3 }).map((__, row) => (
                      <div key={row} className="flex min-h-20 items-center justify-between gap-4 py-4">
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="h-4 w-32 animate-pulse rounded-full bg-muted" />
                          <div className="h-3 w-56 max-w-full animate-pulse rounded-full bg-muted/70" />
                        </div>
                        <span className="h-9 w-16 shrink-0 animate-pulse rounded-full bg-muted/80" />
                      </div>
                    ))}
                  </div>
                </section>
              ))}
              <p className="sr-only" role="status">Loading settings…</p>
            </div>
          ) : (
            <motion.div
              className="min-w-0 flex-1 space-y-8"
              variants={pageVariants}
              initial="hidden"
              animate="visible"
            >

              {/* ══ 1. ACCOUNT ══════════════════════════════════════════════ */}
              <motion.div variants={rowVariants}>
                <SettingsSection
                  id="section-account"
                  label={text("settings.accountSection", "Account")}
                  icon={UserRound}
                  title={text("settings.accountPanelTitle", "Account preferences")}
                  description={text("settings.accountPanelDesc", "Manage language and personalized features.")}
                >
                  {/* Language */}
                  <div className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <Label htmlFor="language" className="flex items-center gap-2 text-sm font-medium text-foreground">
                        <Globe className="h-4 w-4 text-muted-foreground" />
                        {text("settings.language", "Language")}
                      </Label>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {text("settings.languageOptionDesc", "Pick the language used for buttons, labels, and menus.")}
                      </p>
                    </div>
                    <Select value={currentLanguage.code} onValueChange={handleLanguageChange}>
                      <SelectTrigger id="language" className="w-full sm:w-48">
                        <Languages className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {languages.map((lang) => (
                          <SelectItem key={lang.code} value={lang.code}>
                            {lang.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <Divider />

                  <SettingsSwitchRow
                    id="allowRecommendations"
                    icon={Sparkles}
                    title={text("settings.allowRecommendations", "Smart recommendations")}
                    description={text("settings.allowRecommendationsDesc", "Show personalized picks based on what you watch and rate.")}
                    checked={settings.allowRecommendations}
                    onCheckedChange={(v) => updateProfileSetting("allowRecommendations", v)}
                    isPulsing={pulseRowId === "allowRecommendations"}
                  />
                </SettingsSection>
              </motion.div>

              {/* ══ 2. NOTIFICATIONS ════════════════════════════════════════ */}
              <motion.div id="section-notifications" variants={rowVariants}>
                <SettingsNotificationsSection
                  text={text}
                  notificationPreferences={notificationPreferences}
                  updateNotificationPreference={updateNotificationPreference}
                  pulseRowId={pulseRowId}
                  browserPushReadiness={browserPushReadiness}
                  isUpdatingBrowserPush={isUpdatingBrowserPush}
                  handleBrowserPushChange={handleBrowserPushChange}
                />
              </motion.div>

              {/* ══ 3. ACCESSIBILITY ════════════════════════════════════════ */}
              <motion.div id="section-accessibility" variants={rowVariants}>
                <SettingsAccessibilitySection
                  text={text}
                  fontSize={fontSize}
                  setFontSize={setFontSize}
                  theme={theme}
                  setTheme={setTheme}
                  reduceMotion={reduceMotion}
                  setReduceMotion={setReduceMotion}
                  resetBtnRef={resetBtnRef}
                  setConfirmReset={setConfirmReset}
                />
              </motion.div>

              {/* ══ 3. PRIVACY ══════════════════════════════════════════════ */}
              <motion.div variants={rowVariants}>
                <SettingsSection
                  id="section-privacy"
                  label={text("settings.privacySection", "Privacy")}
                  icon={Lock}
                  title={text("profile.privacySettings", "Privacy settings")}
                  description={text("settings.privacyDesc", "Control what others can see on your profile.")}
                >
                  <div className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Lock className="h-4 w-4 text-primary" />
                        <p className="text-sm font-medium text-foreground">
                          {text("profile.privateProfile", "Private profile")}
                        </p>
                        <span className="rounded-full border border-border/70 bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                          {isPublicProfile
                            ? text("profile.currentlyPublic", "Currently public")
                            : text("profile.currentlyPrivate", "Currently private")}
                        </span>
                      </div>
                      <p className="mt-1 max-w-2xl text-xs leading-5 text-muted-foreground">
                        {isPublicProfile
                          ? text(
                              "profile.privateProfilePublicHint",
                              "Your public profile can show your bio, favorites, and public activity. Your age, private lists, and settings stay protected.",
                            )
                          : text(
                              "profile.privateProfilePrivateHint",
                              "People can find your name, but your profile details, favorites, activity, counts, and avatar stay hidden.",
                            )}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant={isPublicProfile ? "outline" : "default"}
                      onClick={() => void handleProfilePrivacyToggle()}
                      disabled={!user?.id || isUpdatingProfilePrivacy}
                      className="shrink-0 gap-2"
                    >
                      {isUpdatingProfilePrivacy ? (
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      ) : isPublicProfile ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                      {isPublicProfile
                        ? text("profile.enablePrivateProfile", "Enable private profile")
                        : text("profile.disablePrivateProfile", "Disable private profile")}
                    </Button>
                  </div>
                  <Divider />
                  <SettingsSwitchRow
                    id="showWatchlist"
                    icon={Bookmark}
                    title={text("profile.showWatchlist", "Show watchlist")}
                    description={text("profile.showWatchlistDesc", "Allow others to see the titles in your watchlist.")}
                    checked={settings.showWatchlist}
                    onCheckedChange={(v) => updateProfileSetting("showWatchlist", v)}
                    isPulsing={pulseRowId === "showWatchlist"}
                  />
                  <Divider />
                  <SettingsSwitchRow
                    id="showStats"
                    icon={TrendingUp}
                    title={text("profile.showStats", "Show statistics")}
                    description={text("profile.showStatsDesc", "Show your viewing activity and progress stats on your profile.")}
                    checked={settings.showStats}
                    onCheckedChange={(v) => updateProfileSetting("showStats", v)}
                    isPulsing={pulseRowId === "showStats"}
                  />
                </SettingsSection>
              </motion.div>

              {/* ══ 4. CONTENT SAFETY ═══════════════════════════════════════ */}
              <motion.div variants={rowVariants}>
                <SettingsContentSafetySection
                  text={text}
                  maturityRating={maturityRating}
                  updateSafetyMode={updateSafetyMode}
                  isAgeKnown={isAgeKnown}
                  ageLabel={ageLabel}
                />
              </motion.div>

              {/* ══ 5. DATA MANAGEMENT ══════════════════════════════════════ */}
              <motion.div variants={rowVariants}>
                <SettingsDataSection
                  text={text}
                  exportData={exportData}
                  isExportingData={isExportingData}
                  setDeleteDialog={setDeleteDialog}
                  isDeletingData={isDeletingData}
                  user={user}
                />
              </motion.div>

            </motion.div>
          )}
        </div>
      </div>

      {/* ── Sticky Save Bar ──────────────────────────────────────────────── */}
      <StickySaveBar
        isVisible={hasUnsavedChanges}
        isSaving={isSaving}
        onSave={handleSaveSettings}
        onCancel={handleCancelChanges}
        saveLabel={text("settings.saveChanges", "Save changes")}
        cancelLabel={text("common.cancel", "Cancel")}
        className="border-t-red-500/10"
      >
        {text("settings.savePendingHint", "You have unsaved changes.")}
      </StickySaveBar>

      {/* ── Confirm Reset Accessibility ──────────────────────────────────── */}
      <AlertDialog open={confirmResetOpen} onOpenChange={setConfirmReset}>
        <AlertDialogContent
          className="border-border bg-background"
          onCloseAutoFocus={(e) => { e.preventDefault(); resetBtnRef.current?.focus(); }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Reset accessibility settings?</AlertDialogTitle>
            <AlertDialogDescription>
              This will restore theme, text size, and motion preferences to their defaults.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-primary text-primary-foreground hover:bg-primary/90" onClick={resetAccessibility}>
              Reset defaults
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Confirm Delete Account ───────────────────────────────────────── */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setDeleteDialog}>
        <AlertDialogContent className="border-border bg-background">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete account data?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes your CineTrekker profile, saved settings, watch history, watchlist, and local backups.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingData}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); void deleteAccountData(); }}
              disabled={isDeletingData}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeletingData ? "Deleting…" : "Delete account"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
