import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { getMovieVideos, getTVVideos, VideoResult } from "@/services/tmdb";

type Props = {
  id: number;
  mediaType: "movie" | "tv";
  open: boolean;
  onClose: () => void;
  videoKey?: string;
};

export default function TrailerModal({ id, mediaType, open, onClose, videoKey }: Props) {
  const { t } = useTranslation();
  const opener = useRef<HTMLElement | null>(null);
  const { data, isLoading } = useQuery<{ results: VideoResult[] } | undefined>({
    queryKey: ["videos", mediaType, id],
    queryFn: () => mediaType === "movie" ? getMovieVideos(id) : getTVVideos(id),
    enabled: open && !!id,
    staleTime: 1000 * 60 * 10,
  });

  const videos = data?.results ?? [];
  const selected = videos.find((video) => video.key === videoKey && video.site === "YouTube")
    ?? videos.find((video) => video.type === "Trailer" && video.site === "YouTube")
    ?? videos.find((video) => video.site === "YouTube");

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent
        className="max-w-4xl gap-0 overflow-hidden bg-black p-2 pt-4 text-white sm:p-3 sm:pt-4"
        aria-describedby={undefined}
        onOpenAutoFocus={() => { opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (opener.current?.isConnected) opener.current.focus();
        }}
      >
        <DialogTitle className="mb-3 px-1 pr-8 text-base">{t("details.playTrailer", "Play trailer")}</DialogTitle>
        {isLoading ? (
          <p role="status" className="flex aspect-video items-center justify-center text-sm">{t("common.loading", "Loading")}</p>
        ) : selected ? (
          <iframe
            title={selected.name || t("details.playTrailer", "Play trailer")}
            src={`https://www.youtube.com/embed/${encodeURIComponent(selected.key)}?rel=0`}
            className="aspect-video w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <p className="flex aspect-video items-center justify-center text-sm">{t("modal.trailerNotAvailable", "Trailer not available")}</p>
        )}
      </DialogContent>
    </Dialog>
  );
}