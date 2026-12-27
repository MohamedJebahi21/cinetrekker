import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { readAllLibraryRows } from "@/lib/readAllLibraryRows";
import { GUEST_DIARY_KEY, isDiaryDate, parseGuestDiary, type DiaryEntry } from "@/lib/viewingDiary";

function readGuestStrict() {
  const raw = localStorage.getItem(GUEST_DIARY_KEY);
  if (raw) {
    const parsed: unknown = JSON.parse(raw);
    const entries = parseGuestDiary(raw);
    if (!Array.isArray(parsed) || entries.length !== parsed.length) throw new Error("Invalid local diary");
    return entries;
  }
  return [];
}

export function useViewingDiary(load = true) {
  const { user } = useAuth();
  const client = useQueryClient();
  const key = ["viewing-diary", user?.id ?? "guest"];
  const query = useQuery({
    queryKey: key, retry: false, enabled: load,
    queryFn: async (): Promise<DiaryEntry[]> => {
      if (!user) return readGuestStrict().sort((a, b) => b.watched_on.localeCompare(a.watched_on));
      const rows = await readAllLibraryRows(async (after) => {
        let request = supabase.from("user_viewing_diary").select("id,media_id,media_type,title,watched_on")
          .eq("user_id", user.id).order("id").limit(500);
        if (after) request = request.gt("id", after);
        const { data, error } = await request;
        if (error) throw error;
        return data ?? [];
      });
      return parseGuestDiary(JSON.stringify(rows)).sort((a, b) => b.watched_on.localeCompare(a.watched_on));
    },
  });
  const add = useMutation({
    mutationFn: async (entry: Omit<DiaryEntry, "id">) => {
      if (!isDiaryDate(entry.watched_on) || !Number.isSafeInteger(entry.media_id) || entry.media_id <= 0 ||
        !["movie", "tv"].includes(entry.media_type) || !entry.title.trim() || entry.title.length > 200) {
        throw new Error("Invalid diary entry");
      }
      const row = { ...entry, id: crypto.randomUUID(), title: entry.title.trim() };
      if (user) {
        const { error } = await supabase.from("user_viewing_diary").insert({ ...row, user_id: user.id });
        if (error) throw error;
      } else {
        localStorage.setItem(GUEST_DIARY_KEY, JSON.stringify([row, ...readGuestStrict()]));
      }
    },
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      if (user) {
        const { error } = await supabase.from("user_viewing_diary").delete().eq("user_id", user.id).eq("id", id);
        if (error) throw error;
      } else {
        localStorage.setItem(GUEST_DIARY_KEY, JSON.stringify(readGuestStrict().filter((entry) => entry.id !== id)));
      }
    },
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
  const importGuest = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sign in to import");
      const entries = readGuestStrict();
      for (let index = 0; index < entries.length; index += 100) {
        const batch = entries.slice(index, index + 100);
        const { error } = await supabase.from("user_viewing_diary")
          .upsert(batch.map((entry) => ({ ...entry, user_id: user.id })), { onConflict: "id", ignoreDuplicates: true });
        if (error) throw error;
        const { data, error: verifyError } = await supabase.from("user_viewing_diary").select("id")
          .eq("user_id", user.id).in("id", batch.map((entry) => entry.id));
        if (verifyError) throw verifyError;
        const confirmed = new Set((data ?? []).map((row) => row.id));
        localStorage.setItem(GUEST_DIARY_KEY, JSON.stringify(readGuestStrict().filter((entry) => !confirmed.has(entry.id))));
        if (confirmed.size !== batch.length) throw new Error("Some entries could not be imported");
      }
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey: key });
      void client.invalidateQueries({ queryKey: ["viewing-diary", "guest"] });
    },
  });
  return { ...query, add, remove, importGuest };
}
