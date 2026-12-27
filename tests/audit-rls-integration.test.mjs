import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const migration = name => readFile(new URL(`../supabase/migrations/${name}`, import.meta.url), "utf8");
const userA = "11111111-1111-4111-8111-111111111111";
const userB = "22222222-2222-4222-8222-222222222222";

test("diary policies isolate two users and cursor helper remains trigger-only", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      CREATE ROLE anon;
      CREATE ROLE authenticated;
      CREATE SCHEMA auth;
      CREATE TABLE auth.users (id uuid PRIMARY KEY);
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
        $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      GRANT USAGE ON SCHEMA auth, public TO anon, authenticated;
      GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated;
      CREATE FUNCTION public.sync_followed_show_episode_cursor(uuid, integer)
        RETURNS integer LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$ SELECT $2 $$;
      CREATE TABLE public.cursor_test (value integer);
      CREATE FUNCTION public.cursor_test_trigger() RETURNS trigger
        LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
        BEGIN
          NEW.value := public.sync_followed_show_episode_cursor('${userA}'::uuid, NEW.value);
          RETURN NEW;
        END $$;
      CREATE TRIGGER cursor_test_before BEFORE INSERT ON public.cursor_test
        FOR EACH ROW EXECUTE FUNCTION public.cursor_test_trigger();
      GRANT INSERT ON public.cursor_test TO authenticated;
    `);
    await db.exec(await migration("20261227135500_harden_episode_cursor_execution.sql"));
    await db.exec(await migration("20261227135712_add_viewing_diary.sql"));
    await db.exec(`INSERT INTO auth.users VALUES ('${userA}'), ('${userB}')`);
    const privileges = await db.query(`SELECT
      has_function_privilege('anon', 'public.sync_followed_show_episode_cursor(uuid,integer)', 'EXECUTE') AS anon,
      has_function_privilege('authenticated', 'public.sync_followed_show_episode_cursor(uuid,integer)', 'EXECUTE') AS authenticated`);
    assert.deepEqual(privileges.rows[0], { anon: false, authenticated: false });
    await db.exec("SET ROLE authenticated");
    await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [userA]);
    await db.exec("INSERT INTO public.cursor_test VALUES (7)");
    await db.query("INSERT INTO public.user_viewing_diary (user_id, media_id, media_type, title, watched_on) VALUES ($1, 1, 'movie', 'A', '2025-01-01')", [userA]);
    await assert.rejects(db.query("INSERT INTO public.user_viewing_diary (user_id, media_id, media_type, title, watched_on) VALUES ($1, 2, 'movie', 'B', '2025-01-01')", [userB]), /row-level security/);
    await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [userB]);
    assert.equal((await db.query("SELECT * FROM public.user_viewing_diary")).rows.length, 0);
    assert.equal((await db.query("UPDATE public.user_viewing_diary SET title = 'changed' WHERE user_id = $1 RETURNING id", [userA])).rows.length, 0);
    assert.equal((await db.query("DELETE FROM public.user_viewing_diary WHERE user_id = $1 RETURNING id", [userA])).rows.length, 0);
    await db.query("INSERT INTO public.user_viewing_diary (user_id, media_id, media_type, title, watched_on) VALUES ($1, 2, 'tv', 'B', '2025-01-02')", [userB]);
    assert.equal((await db.query("SELECT * FROM public.user_viewing_diary")).rows.length, 1);
    await db.exec("RESET ROLE; SET ROLE anon");
    await assert.rejects(db.query("SELECT * FROM public.user_viewing_diary"), /permission denied/);
    await assert.rejects(db.query("SELECT public.sync_followed_show_episode_cursor($1, 1)", [userA]), /permission denied/);
  } finally {
    await db.close();
  }
});
