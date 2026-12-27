import { createClient } from "@supabase/supabase-js";

// Read-only. Use two synthetic accounts with fixtures in each listed table.
const { AUDIT_STAGING_URL: url, AUDIT_STAGING_ANON_KEY: key,
  AUDIT_STAGING_TOKEN_A: tokenA, AUDIT_STAGING_TOKEN_B: tokenB,
  AUDIT_STAGING_ACK: acknowledgement } = process.env;
if (acknowledgement !== "synthetic-staging-accounts" || !url || !key || !tokenA || !tokenB) {
  console.error("Set the documented staging variables and acknowledgement before running.");
  process.exit(1);
}
const clientFor = (token) => createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
  global: { headers: { Authorization: `Bearer ${token}` } },
});
try {
  const clients = [clientFor(tokenA), clientFor(tokenB)];
  const users = await Promise.all(clients.map(async (client, index) => {
    const { data, error } = await client.auth.getUser(index === 0 ? tokenA : tokenB);
    if (error || !data.user) throw new Error("Staging authentication failed");
    return data.user.id;
  }));
  if (users[0] === users[1]) throw new Error("Two distinct staging accounts are required");
  for (const table of ["user_watchlist", "user_watched", "followed_shows", "watched_episodes", "collections", "user_viewing_diary"]) {
    for (let index = 0; index < 2; index++) {
      const own = await clients[index].from(table).select("user_id").eq("user_id", users[index]).limit(1);
      const other = await clients[index].from(table).select("user_id").eq("user_id", users[1 - index]).limit(1);
      if (own.error || !own.data?.length) throw new Error(`Missing own fixture or read permission: ${table}`);
      if (other.error || other.data?.length) throw new Error(`Isolation check failed: ${table}`);
    }
    console.log(`${table}: owner reads and cross-account isolation passed`);
  }
  for (let index = 0; index < 2; index++) {
    const { data: collection, error } = await clients[1 - index].from("collections").select("id").eq("user_id", users[1 - index]).limit(1).single();
    if (error || !collection) throw new Error("Missing collection fixture");
    const own = await clients[1 - index].from("collection_items").select("id").eq("collection_id", collection.id).limit(1);
    const other = await clients[index].from("collection_items").select("id").eq("collection_id", collection.id).limit(1);
    if (own.error || !own.data?.length || other.error || other.data?.length) throw new Error("Collection item isolation check failed");
  }
  console.log("collection_items: owner reads and cross-account isolation passed");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
