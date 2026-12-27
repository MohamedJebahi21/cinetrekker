-- This helper is invoked by the SECURITY DEFINER episode trigger only.
-- Direct API execution would let callers recalculate another user's cursor.
REVOKE ALL ON FUNCTION public.sync_followed_show_episode_cursor(uuid, integer)
  FROM PUBLIC, anon, authenticated;
