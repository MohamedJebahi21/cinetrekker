import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useCookieConsent } from "@/hooks/useCookieConsent";

export function CookieConsent() {
  const { t } = useTranslation();
  const { choice, acceptAll, rejectNonEssential } = useCookieConsent();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const container = containerRef.current;

    if (!container) {
      return;
    }

    const updateOffset = () => {
      const height = container.getBoundingClientRect().height;
      // Keep a small breathing room so content never touches the banner edge.
      root.style.setProperty("--ct-cookie-consent-offset", `${Math.ceil(height + 12)}px`);
    };

    updateOffset();
    const observer = new ResizeObserver(updateOffset);
    observer.observe(container);

    return () => {
      observer.disconnect();
      root.style.removeProperty("--ct-cookie-consent-offset");
    };
  }, [choice]);

  if (choice) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] z-[80] md:bottom-0"
      aria-live="polite"
      aria-atomic="true"
    >
      <div
        role="region"
        aria-labelledby="cookie-consent-title"
        aria-describedby="cookie-consent-description"
        className="w-full border-t border-border bg-background/95 px-3 py-2 shadow-[0_-8px_24px_rgba(0,0,0,0.2)] backdrop-blur-md md:px-6 md:py-2.5"
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-1.5 md:flex-row md:items-center md:justify-between md:gap-6">
          <div>
            <p id="cookie-consent-title" className="sr-only">
              {t("cookieConsent.title", "Cookie preferences")}
            </p>
            <p id="cookie-consent-description" className="line-clamp-2 text-[11px] leading-4 text-muted-foreground md:line-clamp-none md:text-sm md:leading-5">
              {t(
                "cookieConsent.description",
                "CineTrekker uses cookies to improve your experience. You can accept all cookies or choose only essential ones.",
              )}
            </p>
          </div>

          <div className="grid shrink-0 grid-cols-3 gap-1.5 md:flex md:gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-10 min-h-10 whitespace-nowrap px-2 text-[11px] md:h-auto md:min-h-11 md:whitespace-normal md:px-3 md:text-sm"
              onClick={rejectNonEssential}
            >
              {t(
                "cookieConsent.rejectNonEssential",
                "Reject non-essential",
              )}
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="h-10 min-h-10 whitespace-nowrap px-2 text-[11px] md:h-auto md:min-h-11 md:whitespace-normal md:px-3 md:text-sm"
              onClick={acceptAll}
            >
              {t("cookieConsent.acceptAll", "Accept all")}
            </Button>
            <Button asChild type="button" variant="ghost" className="h-10 min-h-10 whitespace-nowrap px-2 text-[11px] md:h-auto md:min-h-11 md:whitespace-normal md:px-3 md:text-sm">
              <Link to="/cookies">
                {t("cookieConsent.preferences", "Preferences")}
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
