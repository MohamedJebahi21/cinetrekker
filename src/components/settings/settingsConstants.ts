// Constants and animation variants for the Settings page.
import { Accessibility, BellRing, Database, Lock, Shield, UserRound } from "lucide-react";
import type { Variants } from "framer-motion";
import type { SettingsState } from "@/pages/settings.utils";

// ─── Animation Variants ────────────────────────────────────────────────────────

export const pageVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.04 },
  },
};

export const rowVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } },
};

// ─── Constants ─────────────────────────────────────────────────────────────────

export const DEFAULT_SETTINGS: SettingsState = {
  showWatchlist: true,
  showStats: true,
  allowRecommendations: true,
};

export const MIN_FONT_SIZE = 80;
export const MAX_FONT_SIZE = 150;
export const FONT_SIZE_STEP = 10;

// ─── Sidebar nav items ─────────────────────────────────────────────────────────

export const NAV_ITEMS = [
  { id: "section-account",        label: "Account",        icon: UserRound    },
  { id: "section-notifications",  label: "Notifications",  icon: BellRing     },
  { id: "section-accessibility",  label: "Accessibility",  icon: Accessibility },
  { id: "section-privacy",        label: "Privacy",        icon: Lock         },
  { id: "section-content-safety", label: "Content Safety", icon: Shield       },
  { id: "section-data",           label: "Data",           icon: Database     },
] as const;
