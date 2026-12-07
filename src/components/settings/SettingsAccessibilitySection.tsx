// Settings "Accessibility & display" section: text size, theme, reduced motion.
import type { Dispatch, RefObject, SetStateAction } from "react";
import { Accessibility, Check, Eye, Moon, RotateCcw, Sun, Type, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import type { Theme } from "@/contexts/ThemeContext";
import { cn } from "@/lib/utils";
import { Divider, SettingsSection, SettingsSwitchRow } from "./SettingsPrimitives";
import { FONT_SIZE_STEP, MAX_FONT_SIZE, MIN_FONT_SIZE } from "./settingsConstants";

type SettingsAccessibilitySectionProps = {
  text: (key: string, fallback: string) => string;
  fontSize: number;
  setFontSize: Dispatch<SetStateAction<number>>;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  reduceMotion: boolean;
  setReduceMotion: (value: boolean) => void;
  resetBtnRef: RefObject<HTMLButtonElement | null>;
  setConfirmReset: (open: boolean) => void;
};

export function SettingsAccessibilitySection({
  text,
  fontSize,
  setFontSize,
  theme,
  setTheme,
  reduceMotion,
  setReduceMotion,
  resetBtnRef,
  setConfirmReset,
}: SettingsAccessibilitySectionProps) {
  return (
    <SettingsSection
      id="section-accessibility-panel"
      label={text("settings.accessibilitySection", "Accessibility")}
      icon={Accessibility}
      title={text("settings.accessibilityDisplay", "Accessibility & display")}
      description={text("settings.accessibilityDisplayDesc", "Adjust readability, theme, and motion preferences.")}
    >
      {/* Text size */}
      <div className="py-4">
        <div className="flex items-start gap-3">
          <Type className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground">
              {text("settings.textSize", "Text size")}
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {text("settings.textSizeDesc", "Adjust the base font size across the app.")}
            </p>

            {/* Slider */}
            <div className="mt-4 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setFontSize((c) => Math.max(MIN_FONT_SIZE, c - FONT_SIZE_STEP))}
                disabled={fontSize <= MIN_FONT_SIZE}
                aria-label={text("settings.decreaseFontSize", "Decrease font size")}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border bg-card text-base font-semibold text-foreground hover:bg-accent disabled:opacity-40 transition-colors"
              >
                −
              </button>
              <Slider
                value={[fontSize]}
                onValueChange={([v]) => setFontSize(v)}
                min={MIN_FONT_SIZE}
                max={MAX_FONT_SIZE}
                step={FONT_SIZE_STEP}
                className="flex-1"
                aria-label={text("settings.textSize", "Font size")}
                aria-valuemin={MIN_FONT_SIZE}
                aria-valuemax={MAX_FONT_SIZE}
                aria-valuenow={fontSize}
                aria-valuetext={`${fontSize}%`}
              />
              <button
                type="button"
                onClick={() => setFontSize((c) => Math.min(MAX_FONT_SIZE, c + FONT_SIZE_STEP))}
                disabled={fontSize >= MAX_FONT_SIZE}
                aria-label={text("settings.increaseFontSize", "Increase font size")}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border bg-card text-base font-semibold text-foreground hover:bg-accent disabled:opacity-40 transition-colors"
              >
                +
              </button>
              <span className="w-12 shrink-0 text-right text-sm font-semibold tabular-nums text-foreground">
                {fontSize}%
              </span>
            </div>

            {/* Preview */}
            <div className="mt-3 rounded-md border border-border bg-muted/40 px-3 py-2.5">
              <p
                className="text-muted-foreground transition-[font-size] duration-200"
                style={{ fontSize: `${fontSize / 100}em` }}
              >
                The quick brown fox jumps over the lazy dog.
              </p>
            </div>
          </div>
        </div>
      </div>

      <Divider />

      {/* Theme */}
      <div className="py-4">
        <div className="flex items-start gap-3">
          <Sun className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground">
              {text("settings.appTheme", "App theme")}
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {text("settings.appThemeDesc", "Choose Dark, Light, or OLED mode.")}
            </p>

            {/* Theme options */}
            <div className="mt-3 grid grid-cols-3 gap-2">
              {(
                [
                  { value: "dark"  as const, label: "Dark",  icon: Moon, swatch: "bg-neutral-900 border-neutral-700" },
                  { value: "light" as const, label: "Light", icon: Sun,  swatch: "bg-neutral-100 border-neutral-300" },
                  { value: "oled"  as const, label: "OLED",  icon: Zap,  swatch: "bg-black border-neutral-800"       },
                ]
              ).map(({ value, label, icon: ThemeIcon, swatch }) => {
                const active = theme === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setTheme(value)}
                    className={cn(
                      "group relative flex flex-col items-center gap-1.5 rounded-lg border p-3 text-center transition-colors",
                      active
                        ? "border-primary bg-primary/5 text-foreground"
                        : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground",
                    )}
                  >
                    <div className={cn("flex h-8 w-full items-center justify-center rounded border", swatch)}>
                      <ThemeIcon className={cn("h-3.5 w-3.5", value === "light" ? "text-neutral-700" : "text-neutral-300")} />
                    </div>
                    <span className="text-xs font-medium">{label}</span>
                    {active && (
                      <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary">
                        <Check className="h-2.5 w-2.5 text-primary-foreground" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <Divider />

      {/* Reduce motion */}
      <SettingsSwitchRow
        id="reduceMotion"
        icon={Eye}
        title={text("settings.reduceMotion", "Reduce motion")}
        description={text("settings.reduceMotionDesc", "Minimize animations and transitions across the app.")}
        checked={reduceMotion}
        onCheckedChange={setReduceMotion}
      />

      <Divider />

      {/* Reset */}
      <div className="py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-foreground">Reset to defaults</p>
            <p className="text-sm text-muted-foreground">Restore theme, text size, and motion preferences.</p>
          </div>
          <Button
            ref={resetBtnRef}
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setConfirmReset(true)}
            className="shrink-0 gap-2"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {text("settings.resetAccessibilityDefaults", "Reset defaults")}
          </Button>
        </div>
      </div>
    </SettingsSection>
  );
}
