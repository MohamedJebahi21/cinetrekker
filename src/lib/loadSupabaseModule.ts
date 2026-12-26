export async function loadSupabaseModule() {
  return import("@/integrations/supabase/client");
}
