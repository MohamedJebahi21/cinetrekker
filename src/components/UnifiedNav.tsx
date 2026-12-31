import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Settings from "lucide-react/dist/esm/icons/settings";
import SlidersHorizontal from "lucide-react/dist/esm/icons/sliders-horizontal";
import User from "lucide-react/dist/esm/icons/user";
import Bookmark from "lucide-react/dist/esm/icons/bookmark";
import CheckSquare from "lucide-react/dist/esm/icons/check-square";
import Check from "lucide-react/dist/esm/icons/check";
import X from "lucide-react/dist/esm/icons/x";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useMotionIntensityPreference } from "@/hooks/useMotionIntensityPreference";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useUserLists } from "@/contexts/UserListsContext";
import { profileService } from "@/services/profile";
import { UserProfileDropdown } from "@/components/UserProfileDropdown";
import { NotificationBell } from "@/components/NotificationBell";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { changeLanguage, languages } from "@/i18n";
import {
  allRouteDefinitions,
  authenticatedBurgerGroups,
  guestBurgerGroups,
  menuLinks,
  navigationGroups,
  primaryNavigationGroups,
} from "@/navigation/routes";

const SearchDropdown = lazy(() =>
  import("@/components/SearchDropdown").then((mod) => ({
    default: mod.SearchDropdown,
  })),
);

const RemotionAurora = lazy(() =>
  import("@/components/motion/RemotionAurora").then((mod) => ({
    default: mod.RemotionAurora,
  })),
);

function BurgerIcon({ isOpen }: { isOpen: boolean }) {
  return (
    <div className="relative flex h-5 w-5 items-center justify-center">
      <span
        className={cn(
          "absolute left-0 right-0 h-0.5 rounded bg-foreground transition-[top,transform] duration-200",
          isOpen ? "top-[9px] rotate-45" : "top-[4px]",
        )}
      />
      <span
        className={cn(
          "absolute left-0 right-0 top-[9px] h-0.5 rounded bg-foreground transition-[opacity,transform] duration-150",
          isOpen ? "-translate-x-2 opacity-0" : "opacity-100",
        )}
      />
      <span
        className={cn(
          "absolute left-0 right-0 h-0.5 rounded bg-foreground transition-[top,transform] duration-200",
          isOpen ? "top-[9px] -rotate-45" : "top-[14px]",
        )}
      />
    </div>
  );
}

export function UnifiedNav() {
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const { watched } = useUserLists();
  const motionIntensity = useMotionIntensityPreference();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);
  const [isDesktopMenuOpen, setIsDesktopMenuOpen] = useState(false);
  const desktopMenuTriggerRef = useRef<HTMLButtonElement>(null);
  const activeLanguageCode = i18n.resolvedLanguage ?? i18n.language;
  const activeLanguageLabel =
    languages.find((language) => language.code === activeLanguageCode)?.name ?? "English";
  const activeThemeLabel =
    theme === "dark"
      ? t("nav.themeDark", "Dark")
      : theme === "light"
        ? t("nav.themeLight", "Light")
        : t("nav.themeOled", "OLED");

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: () => profileService.getProfile(user!.id),
    enabled: !!user?.id,
    staleTime: 1000 * 60 * 5,
  });

  const profileImageUrl = useMemo(() => {
    if (profile?.avatar_url) return profile.avatar_url;
    if (profile?.profile_photo) return profile.profile_photo;
    const metadata = user?.user_metadata as Record<string, unknown> | undefined;
    const candidates = [metadata?.avatar_url, metadata?.picture, metadata?.photo_url];
    return (
      candidates.find(
        (value): value is string => typeof value === "string" && value.trim().length > 0,
      ) ?? null
    );
  }, [profile, user]);

  const moviesWatchedCount = useMemo(() => {
    return watched.filter((item) => item.mediaType === "movie").length;
  }, [watched]);

  const levelInfo = useMemo(() => {
    let name = "Casual Viewer";
    let nextMilestone = 50;
    let prevMilestone = 0;

    if (moviesWatchedCount < 50) {
      name = t("profile.levelCasualViewer", "Casual Viewer");
      nextMilestone = 50;
      prevMilestone = 0;
    } else if (moviesWatchedCount < 150) {
      name = t("profile.levelMovieBuff", "Movie Buff");
      nextMilestone = 150;
      prevMilestone = 50;
    } else if (moviesWatchedCount < 300) {
      name = t("profile.levelCinephile", "Cinephile");
      nextMilestone = 300;
      prevMilestone = 150;
    } else {
      name = t("profile.levelFilmHistorian", "Film Historian");
      nextMilestone = 600;
      prevMilestone = 300;
    }

    const progress = Math.min(
      100,
      Math.max(
        0,
        ((moviesWatchedCount - prevMilestone) / (nextMilestone - prevMilestone)) * 100
      )
    );

    return { name, nextMilestone, progress };
  }, [moviesWatchedCount, t]);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const next = window.scrollY > 20;
      setIsScrolled((current) => (current === next ? current : next));
    };

    const handleScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(update);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      if (frame) {
        window.cancelAnimationFrame(frame);
      }
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  useEffect(() => {
    setIsDesktopMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isDesktopMenuOpen) return;

    const getMenuLinks = () => Array.from(
      document.querySelectorAll<HTMLAnchorElement>("#desktop-menu-overlay .desktop-menu-grid a[href]"),
    );
    getMenuLinks()[0]?.focus();

    const handleMenuKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsDesktopMenuOpen(false);
        desktopMenuTriggerRef.current?.focus();
        return;
      }

      if (event.key !== "Tab") return;
      const links = getMenuLinks();
      if (links.length === 0) return;
      const first = links[0];
      const last = links[links.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleMenuKeyDown, true);
    return () => document.removeEventListener("keydown", handleMenuKeyDown, true);
  }, [isDesktopMenuOpen]);

  useEffect(() => {
    const handleOpen = () => {
      if (window.innerWidth >= 768) {
        setIsMobileSheetOpen(false);
        setIsDesktopMenuOpen(true);
        return;
      }
      setIsDesktopMenuOpen(false);
      setIsMobileSheetOpen(true);
    };

    window.addEventListener("cinetrekker:open-mobile-menu", handleOpen);
    return () => window.removeEventListener("cinetrekker:open-mobile-menu", handleOpen);
  }, []);

  const searchFallback = (
    <div aria-hidden="true" className="h-11 w-full rounded-xl border border-border/50 bg-card/40" />
  );

  const currentPageLabel = (() => {
    if (pathname === "/") return t("nav.home", "Home");

    const routeLabels: Array<{ path: string; label: string }> = [
      { path: "/settings", label: t("nav.settings", "Settings") },
      { path: "/login", label: t("nav.signIn", "Sign In") },
      { path: "/signup", label: t("nav.signUp", "Sign Up") },
      { path: "/accessibility", label: t("accessibility.title", "Accessibility Settings") },
      ...menuLinks.map(item => ({ path: item.path, label: t(item.labelKey, item.defaultLabel) })),
    ];

    const matched = routeLabels
      .filter((item) => pathname === item.path || pathname.startsWith(`${item.path}/`))
      .sort((a, b) => b.path.length - a.path.length)[0];

    if (matched) return matched.label;

    const segment = pathname.split("/").filter(Boolean)[0];
    if (!segment) return t("nav.home", "Home");
    return segment.charAt(0).toUpperCase() + segment.slice(1);
  })();

  const mobileNavigationGroups = useMemo(() => {
    if (user) return authenticatedBurgerGroups;
    // On phones the bottom bar already has Discover and Search.
    return guestBurgerGroups.map((group) => ({
      ...group,
      links: group.links.filter((link) => link.path !== "/discover" && link.path !== "/search"),
    }));
  }, [user]);

  const activeBurgerGroups = user ? authenticatedBurgerGroups : guestBurgerGroups;
  // Desktop: the avatar menu covers the account links, and the top bar covers Discover.
  const desktopGroups = user
    ? activeBurgerGroups.filter((group) => group.id !== "account")
    : activeBurgerGroups.map((group) => ({
        ...group,
        links: ["/calendar", "/search"].flatMap((path) => group.links.filter((link) => link.path === path)),
      }));

  return (
    <Sheet open={isMobileSheetOpen} onOpenChange={setIsMobileSheetOpen}>
      <header
      role="banner"
      className={cn(
        "sticky top-0 left-0 right-0 z-[90] border-b border-border bg-background pt-[env(safe-area-inset-top,0px)] transition-[background-color,box-shadow,border-color] duration-200",
        isScrolled && "border-border bg-background shadow-sm",
      )}
    >
      <div className="topbar-inner container mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 md:px-8 lg:px-10">
        <Link to="/" className="topbar-brand group flex shrink-0 items-center gap-2.5">
          <img
            src="/apple-touch-icon.png"
            alt="CineTrekker logo"
            className="h-9 w-9 rounded-xl object-cover shadow-sm ring-1 ring-white/10 sm:h-10 sm:w-10"
          />
          <span className="hidden text-[0.95rem] font-semibold tracking-[-0.02em] text-foreground sm:block lg:text-base">
            {t("common.appName", "CineTrekker")}
          </span>
        </Link>

        <div className="topbar-context hidden items-center md:flex lg:hidden">
          <span className="max-w-[9rem] truncate border-l border-primary/35 pl-3 text-xs font-medium text-muted-foreground sm:max-w-none sm:text-sm">
            {currentPageLabel}
          </span>
        </div>

        <nav aria-label={t("nav.primary", "Primary navigation")} className="hidden shrink-0 items-center gap-1 md:flex">
          {[
            { path: "/discover", labelKey: "nav.discover", defaultLabel: "Discover" },
            { path: "/watchlist", labelKey: "nav.watchlist", defaultLabel: "Watchlist" },
            { path: "/watched", labelKey: "nav.watched", defaultLabel: "Watched" },
          ].map((item) => {
            const isActive = pathname === item.path || pathname.startsWith(`${item.path}/`);
            return (
              <Link
                key={item.path}
                to={item.path}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "ct-primary-nav-link",
                  isActive && "ct-primary-nav-link-active",
                )}
              >
                {t(item.labelKey, item.defaultLabel)}
              </Link>
            );
          })}
        </nav>

        <div className={cn("topbar-search min-w-0 flex-1", pathname === "/search" && "hidden md:block")}>
          <Suspense fallback={searchFallback}>
            <SearchDropdown />
          </Suspense>
        </div>

        <div className="topbar-actions ml-auto hidden items-center md:flex">
          {user ? (
            <div className="topbar-action-group">
              <div className="topbar-notification-slot">
                <NotificationBell />
              </div>
              <UserProfileDropdown
                profilePhoto={profileImageUrl}
                displayName={profile?.display_name ?? undefined}
              />
            </div>
          ) : (
            <div className="topbar-action-group">
              <Button
                asChild
                variant="ghost"
                className="h-9.5 shrink-0 gap-1.5 rounded-[0.625rem] px-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-primary/10"
              >
                <Link to="/login">
                  <User className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">{t("nav.signIn", "Sign In")}</span>
                </Link>
              </Button>
            </div>
          )}

          <div className="topbar-divider" aria-hidden="true" />
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                className="h-10 gap-2 rounded-xl border-border/70 bg-card/65 px-3 text-xs font-semibold text-foreground shadow-sm transition-[background-color,border-color,box-shadow] hover:border-primary/30 hover:bg-primary/5 hover:shadow-md"
                aria-label={t("nav.preferences", "Preferences")}
              >
                <SlidersHorizontal className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <span className="hidden lg:inline">{t("nav.preferences", "Preferences")}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={10}
              className="w-[17.5rem] overflow-hidden rounded-2xl border-border/60 bg-popover p-1.5 shadow-[0_22px_56px_hsl(var(--background)/0.45)]"
            >
              <div className="px-2.5 pb-2 pt-1.5">
                <p className="text-sm font-bold tracking-tight text-foreground">{t("preferences.quickControls", "Quick controls")}</p>
                <p className="mt-0.5 text-balance text-xs leading-5 text-muted-foreground">
                  {t("preferences.quickControlsDescription", "Tune your viewing space without leaving this page.")}
                </p>
              </div>
              {user && (
              <>
              <DropdownMenuItem asChild className="min-h-[3.25rem] cursor-pointer rounded-xl px-2.5 py-2 font-medium focus:bg-accent">
                <Link to="/settings" className="flex w-full items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-background text-primary">
                    <Settings className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{t("nav.settings", "Settings")}</span>
                    <span className="block truncate text-[11px] font-normal text-muted-foreground">{t("preferences.settingsDescription", "Account, privacy, and notifications")}</span>
                  </span>
                </Link>
              </DropdownMenuItem>
              <div className="my-1.5 border-t border-border/70" />
              </>
              )}
              <p className="px-2.5 pb-1 pt-0.5 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                {t("preferences.appearanceAndLanguage", "Appearance and language")}
              </p>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger className="min-h-11 rounded-xl px-2.5 py-2 focus:bg-accent data-[state=open]:bg-accent">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-sm font-semibold">{t("nav.changeLanguage", "Language")}</span>
                    <span className="mt-0.5 text-[11px] font-normal text-muted-foreground">{activeLanguageLabel}</span>
                  </span>
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="min-w-[14rem] rounded-2xl border-border/60 bg-popover p-1.5 shadow-[0_18px_48px_hsl(var(--background)/0.42)]">
                  <p className="px-2.5 pb-1 pt-0.5 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                    {t("nav.changeLanguage", "Language")}
                  </p>
                  <DropdownMenuRadioGroup value={activeLanguageCode} onValueChange={(code) => void changeLanguage(code)}>
                    {languages.map((language) => (
                      <DropdownMenuRadioItem key={language.code} value={language.code} className="min-h-10 rounded-xl py-2 text-sm font-medium focus:bg-accent">
                        {language.name}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger className="min-h-11 rounded-xl px-2.5 py-2 focus:bg-accent data-[state=open]:bg-accent">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-sm font-semibold">{t("nav.changeTheme", "Theme")}</span>
                    <span className="mt-0.5 text-[11px] font-normal text-muted-foreground">{activeThemeLabel}</span>
                  </span>
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="min-w-[15rem] rounded-2xl border-border/60 bg-popover p-1.5 shadow-[0_18px_48px_hsl(var(--background)/0.42)]">
                  <p className="px-2.5 pb-1 pt-0.5 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                    {t("nav.changeTheme", "Theme")}
                  </p>
                  <DropdownMenuRadioGroup value={theme} onValueChange={(value) => setTheme(value as "dark" | "light" | "oled")}>
                    {(["dark", "light", "oled"] as const).map((option) => {
                      const label =
                        option === "dark"
                          ? t("nav.themeDark", "Dark")
                          : option === "light"
                            ? t("nav.themeLight", "Light")
                            : t("nav.themeOled", "OLED");
                      const description =
                        option === "dark"
                          ? t("preferences.themeDarkDescription", "Balanced for low-light viewing")
                          : option === "light"
                            ? t("preferences.themeLightDescription", "Bright, high-clarity interface")
                            : t("preferences.themeOledDescription", "Pure black for OLED displays");
                      const isSelected = theme === option;

                      return (
                        <DropdownMenuRadioItem
                          key={option}
                          value={option}
                          className={cn(
                            "min-h-[3.5rem] cursor-pointer rounded-xl px-3 py-2 pl-8 focus:bg-accent",
                            isSelected && "bg-primary/10 text-foreground focus:bg-primary/12",
                          )}
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold">{label}</span>
                            <span className="mt-0.5 block text-[11px] font-normal leading-4 text-muted-foreground">{description}</span>
                          </span>
                          {isSelected && (
                            <span className="ml-3 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-primary">
                              <Check className="h-3.5 w-3.5" />
                              {t("preferences.currentTheme", "Current")}
                            </span>
                          )}
                        </DropdownMenuRadioItem>
                      );
                    })}
                  </DropdownMenuRadioGroup>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            ref={desktopMenuTriggerRef}
            variant="outline"
            size="icon"
            className="topbar-menu-button relative"
            onClick={() => setIsDesktopMenuOpen((current) => !current)}
            aria-label={isDesktopMenuOpen ? t("common.close", "Close") : t("nav.menu", "Menu")}
            aria-expanded={isDesktopMenuOpen}
            aria-controls="desktop-menu-overlay"
          >
            <BurgerIcon isOpen={isDesktopMenuOpen} />
          </Button>
        </div>

        <div className="ml-auto flex items-center gap-1 md:hidden">
          {user && <NotificationBell />}
          <SheetTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="h-11 w-11"
              aria-label={isMobileSheetOpen ? t("common.close", "Close") : t("nav.menu", "Menu")}
            >
              <BurgerIcon isOpen={isMobileSheetOpen} />
            </Button>
          </SheetTrigger>
        </div>
      </div>

      {typeof document !== "undefined" && isDesktopMenuOpen
        ? createPortal(
            <div
              id="desktop-menu-overlay"
              className="fixed bottom-0 left-0 right-0 top-[calc(4rem+env(safe-area-inset-top,0px))] z-40 hidden md:block"
              role="dialog"
              aria-label={t("nav.menu", "Menu")}
              aria-modal="true"
            >
              <button
                type="button"
                className="absolute inset-0 z-10 bg-black/50"
                aria-label={t("common.close", "Close")}
                onClick={() => setIsDesktopMenuOpen(false)}
              />

              <div className={cn(
                "absolute end-8 top-2 z-20 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-2xl border border-border bg-card p-3 shadow-2xl motion-safe:animate-fade-in lg:end-[max(2.5rem,calc((100%-80rem)/2+2.5rem))]",
                user ? "w-[35rem]" : "w-80",
              )}>
                <div className="desktop-menu-shell">
                  <nav aria-label={t("nav.main", "Main navigation")} className={cn(
                    "desktop-menu-grid grid w-full gap-3",
                    user ? "grid-cols-2" : "grid-cols-1"
                  )}>
                    {desktopGroups.map((group) => (
                      <section key={group.titleKey} className="desktop-menu-group min-w-0">
                        {user && (
                          <h3 className="px-3 pb-2 pt-1 text-sm font-semibold text-muted-foreground">{t(group.titleKey, group.defaultTitle)}</h3>
                        )}
                        <div className="flex flex-col gap-1">
                          {group.links.map((item) => {
                            const Icon = item.icon;
                            const isActive = pathname === item.path;
                            return (
                              <Link
                                key={item.path}
                                to={item.path}
                                onClick={() => setIsDesktopMenuOpen(false)}
                                aria-current={isActive ? "page" : undefined}
                                className={cn(
                                  "flex items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                                  user ? "min-h-12" : "min-h-14",
                                  isActive && "bg-primary/15 hover:bg-primary/20"
                                )}
                              >
                                <Icon className={cn("h-5 w-5 shrink-0", isActive ? "text-primary" : "text-muted-foreground")} aria-hidden="true" />
                                <span className="min-w-0">
                                  <span className="block text-sm font-semibold text-foreground">{t(item.labelKey, item.defaultLabel)}</span>
                                  {!user && (
                                    <span className="block text-xs leading-5 text-muted-foreground">{t(item.descKey, item.defaultDesc)}</span>
                                  )}
                                </span>
                              </Link>
                            );
                          })}
                        </div>
                      </section>
                    ))}
                    {!user && (
                      <section className="desktop-menu-group min-w-0 border-t border-border px-3 pb-1 pt-4">
                        <p className="text-sm leading-6 text-muted-foreground">
                          {t("nav.guestSyncDesc", "Your list is saved on this device. Create a free account to sync it everywhere.")}
                        </p>
                        <Button asChild className="mt-3 h-11 w-full rounded-xl font-semibold">
                          <Link to="/signup" onClick={() => setIsDesktopMenuOpen(false)}>{t("home.createFreeAccount", "Register")}</Link>
                        </Button>
                        <Link
                          to="/login"
                          onClick={() => setIsDesktopMenuOpen(false)}
                          className="mt-1 flex min-h-11 items-center justify-center rounded-xl text-sm font-semibold text-foreground underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          {t("nav.signIn", "Sign In")}
                        </Link>
                      </section>
                    )}
                  </nav>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}

      <SheetContent
          id="mobile-menu-panel"
          side="right"
          showCloseButton={false}
          overlayClassName="z-[100]"
          className="safe-area-insets z-[100] h-[100dvh] w-full max-w-none overflow-y-auto border-l-0 bg-background px-0 pb-[max(1rem,env(safe-area-inset-bottom,0px))] pt-[max(1rem,env(safe-area-inset-top,0px))] sm:w-[24rem] sm:border-l"
        >
          <div className="relative z-10 px-4 pb-8 motion-safe:animate-fade-in sm:px-5">
            <SheetHeader className="border-b border-border/60 px-1 pb-4 text-left">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src="/apple-touch-icon.png"
                    alt="CineTrekker"
                    className="h-8 w-8 rounded-xl object-cover shadow-sm ring-1 ring-white/10 shrink-0"
                  />
                  <div className="min-w-0">
                    <SheetTitle className="text-lg font-bold tracking-tight">{t("nav.menu", "Menu")}</SheetTitle>
                  </div>
                </div>
                <SheetClose asChild>
                  <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0" aria-label={t("common.close", "Close")}>
                    <X className="h-5 w-5" aria-hidden="true" />
                  </Button>
                </SheetClose>
              </div>
            </SheetHeader>

            <nav aria-label={t("nav.main", "Main navigation")}>
              <div className="mt-5 space-y-5">
              {/* User Profile Progress Card inside Mobile Menu */}
              {user && (
                <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-gradient-to-br from-card via-card/90 to-primary/[0.04] p-4 shadow-sm backdrop-blur-md motion-safe:animate-slide-up">
                  <div className="flex items-center gap-3 relative z-10">
                    <div className="relative shrink-0">
                      {profileImageUrl ? (
                        <img
                          src={profileImageUrl}
                          alt="Avatar"
                          className="h-11 w-11 rounded-full object-cover ring-2 ring-primary/20 shadow-sm"
                        />
                      ) : (
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-muted/80 ring-2 ring-border text-muted-foreground">
                          <User className="h-5 w-5" />
                        </div>
                      )}
                      <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-background" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] text-primary font-bold uppercase tracking-wider">{t("profile.cinephileMilestones", "Trek Progress")}</p>
                      <h4 className="text-sm font-bold text-foreground truncate">{profile?.display_name || user.email}</h4>
                    </div>
                    <span className="rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-[9px] font-bold uppercase text-primary tracking-wider shrink-0">
                      {levelInfo.name}
                    </span>
                  </div>
                  <div className="mt-3 relative z-10">
                    <div className="flex justify-between text-[11px] text-muted-foreground mb-1.5 font-medium">
                      <span>{moviesWatchedCount} {moviesWatchedCount === 1 ? "movie" : "movies"}</span>
                      <span>Next milestone: {levelInfo.nextMilestone}</span>
                    </div>
                    <div className="h-2 w-full bg-muted/80 rounded-full overflow-hidden border border-border/40 p-[1px]">
                      <div
                        className="h-full bg-gradient-to-r from-primary to-primary/80 rounded-full transition-all duration-300"
                        style={{ width: `${levelInfo.progress}%` }}
                      />
                    </div>
                  </div>

                </div>
              )}

              {/* Guest CTA card */}
              {!user && (
                <div className="rounded-2xl border border-primary/25 bg-primary/[0.07] p-4">
                  <h4 className="text-sm font-bold text-foreground">{t("home.makeEveryVisitPersonal", "Make every visit personal")}</h4>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t("nav.guestSyncDesc", "Your list is saved on this device. Create a free account to sync it everywhere.")}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button asChild className="h-11 rounded-xl text-xs font-semibold">
                      <Link to="/signup" onClick={() => setIsMobileSheetOpen(false)}>{t("home.createFreeAccount", "Register")}</Link>
                    </Button>
                    <Button asChild variant="outline" className="h-11 rounded-xl text-xs font-semibold">
                      <Link to="/login" onClick={() => setIsMobileSheetOpen(false)}>{t("nav.signIn", "Sign In")}</Link>
                    </Button>
                  </div>
                </div>
              )}

              {/* Guest visitors see discovery essentials first; signed-in users retain their full personal workspace. */}
              {mobileNavigationGroups.map((group) => (
                <div key={group.titleKey} className="space-y-2 border-t border-border/60 pt-4">
                  <h3 className="px-1 text-sm font-bold text-foreground">{t(group.titleKey, group.defaultTitle)}</h3>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {group.links.map((item) => {
                      const Icon = item.icon;
                      const isActive = pathname === item.path;
                      return (
                        <div key={item.path} className="min-w-0 sm:odd:last:col-span-2">
                          <Link
                            to={item.path}
                            onClick={() => setIsMobileSheetOpen(false)}
                            aria-current={isActive ? "page" : undefined}
                            className={cn(
                              "group flex h-full min-h-[3.5rem] items-center gap-2.5 rounded-xl border px-3 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                              isActive
                                ? "border-primary/40 bg-primary/10 text-primary"
                                : "border-border/60 bg-card text-foreground hover:bg-muted",
                            )}
                          >
                            <div
                              className={cn(
                                "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                                isActive
                                  ? "bg-primary text-primary-foreground shadow-sm"
                                  : "bg-muted/80 text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary",
                              )}
                            >
                              <Icon className="h-4 w-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className={cn("text-sm font-semibold leading-tight", isActive ? "text-primary" : "text-foreground")}>
                                {t(item.labelKey, item.defaultLabel)}
                              </p>
                            </div>
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}


              {/* Quick Controls, Theme, Language & Settings Section */}
              <div className="space-y-3 border-t border-border/60 pt-4">
                <h3 className="px-1 text-sm font-bold text-foreground">
                  {t("preferences.quickControls", "Quick controls")}
                </h3>

                {/* Mobile Theme Switcher */}
                <div className="rounded-xl border border-border/60 bg-muted/30 p-2.5">
                  <div className="flex items-center justify-between mb-2 px-1">
                    <span className="text-xs font-semibold text-foreground">{t("nav.changeTheme", "Theme")}</span>
                    <span className="text-[10px] text-muted-foreground font-medium">{activeThemeLabel}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["dark", "light", "oled"] as const).map((option) => {
                      const isSelected = theme === option;
                      const label =
                        option === "dark"
                          ? t("nav.themeDark", "Dark")
                          : option === "light"
                            ? t("nav.themeLight", "Light")
                            : t("nav.themeOled", "OLED");
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setTheme(option)}
                          aria-pressed={isSelected}
                          className={cn(
                            "flex min-h-11 items-center justify-center gap-1.5 rounded-lg py-1.5 px-2 text-xs font-semibold transition-all",
                            isSelected
                              ? "border border-primary/30 bg-primary/15 text-primary shadow-sm"
                              : "border border-transparent bg-background/60 text-muted-foreground hover:bg-background hover:text-foreground",
                          )}
                        >
                          {isSelected && <Check className="h-3 w-3 text-primary shrink-0" />}
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-border/60 bg-muted/30 p-2.5">
                  <p className="mb-2 px-1 text-xs font-semibold text-foreground">{t("nav.changeLanguage", "Language")}</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {languages.map((language) => {
                      const isSelected = language.code === activeLanguageCode;
                      return (
                        <button
                          key={language.code}
                          type="button"
                          lang={language.code}
                          aria-pressed={isSelected}
                          onClick={() => void changeLanguage(language.code)}
                          className={cn(
                            "min-h-11 rounded-lg border px-2 text-xs font-semibold transition-colors",
                            isSelected
                              ? "border-primary/30 bg-primary/15 text-primary"
                              : "border-transparent bg-background/60 text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {language.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {user && (
                  <div className="motion-safe:animate-slide-up pt-1">
                    <button
                      type="button"
                      onClick={async () => {
                        setIsMobileSheetOpen(false);
                        await signOut();
                        navigate("/", { replace: true });
                      }}
                      className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-2.5 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/15"
                    >
                      <User className="h-4 w-4 shrink-0" />
                      {t("nav.signOut", "Sign Out")}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </nav>
          </div>
        </SheetContent>
      </header>
    </Sheet>
  );
}
