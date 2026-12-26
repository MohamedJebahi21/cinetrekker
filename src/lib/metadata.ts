export const siteMetadata = {
  siteName: "CineTrekker",
  title: "CineTrekker",
  description:
    "Track movies and TV shows, build a watchlist you will actually use, log progress, and discover what to watch next with CineTrekker.",
  canonical: "https://cinetrekker.pages.dev",
  keywords:
    "movie tracker, TV show tracker, watchlist app, track movies, track TV shows, movie watchlist, TV show watchlist, what to watch next",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://cinetrekker.pages.dev",
    title: "CineTrekker",
    description:
      "Track movies and TV shows, organize a watchlist, log your progress, and find your next great watch with CineTrekker.",
    images: ["https://cinetrekker.pages.dev/og-image.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "CineTrekker",
    description:
      "Track movies and TV shows, build a watchlist, log your progress, and discover your next favorite with CineTrekker.",
    image: "https://cinetrekker.pages.dev/og-image.png",
    imageAlt: "CineTrekker movie and TV show tracker preview image",
  },
} as const;

export type SiteMetadata = typeof siteMetadata;
