// Types partagés entre la page Profil et ses sections extraites.

export type ProfileMediaPreview = {
  mediaId: number;
  mediaType: "movie" | "tv";
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  runtimeMinutes: number;
  genreIds: number[];
};

export type PinnedFavoriteRef = {
  mediaId: number;
  mediaType: "movie" | "tv";
};

export type PendingFavoriteRemoval = PinnedFavoriteRef & {
  title: string;
};

// Un favori épinglé accompagné de son aperçu TMDB déjà résolu.
export type ProfileFavoriteEntry = {
  item: PinnedFavoriteRef;
  preview: ProfileMediaPreview;
};

// Aperçu enrichi d'un titre vu (réalisateurs, distribution, année).
export type ProfileWatchedInsight = {
  key: string;
  title: string;
  posterPath: string | null;
  runtimeMinutes: number;
  genreIds: number[];
  directors: string[];
  cast: string[];
  releaseYear: number | null;
};

export type ProfileTextFn = (key: string, fallback: string) => string;
