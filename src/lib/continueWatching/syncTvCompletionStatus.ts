import { supabase } from "@/integrations/supabase/client";

export async function syncTvCompletionStatuses(params: {
  userId: string;
  toComplete: number[];
  toReopen: number[];
  /** Date réelle du dernier épisode vu, par série. */
  lastWatchedAt: Record<number, string>;
}): Promise<void> {
  const { userId, toComplete, toReopen, lastWatchedAt } = params;

  if (toComplete.length > 0) {
    const rows = toComplete.map((mediaId) => ({
      user_id: userId,
      media_id: mediaId,
      media_type: "tv" as const,
      status: "completed" as const,
      watched_at: lastWatchedAt[mediaId] ?? new Date().toISOString(),
    }));
    const { error } = await supabase
      .from("user_watched")
      .upsert(rows, { onConflict: "user_id,media_id,media_type" });
    if (error) throw error;
  }

  if (toReopen.length > 0) {
    // Seul le statut change : la date de visionnage d'origine est conservée.
    const { error } = await supabase
      .from("user_watched")
      .update({ status: "watching" })
      .eq("user_id", userId)
      .eq("media_type", "tv")
      .in("media_id", toReopen);
    if (error) throw error;
  }
}
