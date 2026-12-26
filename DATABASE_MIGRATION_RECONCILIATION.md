# CineTrekker — Database & Migration Reconciliation

**Date:** 2026-11-25  
**Target:** Supabase project `cinetrekker` (`nvssyuxghwlubxklvgrn`, `eu-west-1`, Postgres `17.6.1.063`)  
**Mode:** Strictly Read-Only Inspection (`list_migrations`, `pg_indexes`, `pg_proc`, `pg_policies`)

---

## 1. Exact Discrepancies: Local Files vs Remote History vs Live Schema

| Artifact / Claim | Local `supabase/migrations/` | Remote `schema_migrations` (`list_migrations`) | Actual Live Database State | Discrepancy Explanation |
|---|---|---|---|---|
| **Total migration count** | **36** `.sql` files | **13** recorded versions | Schema reflects all features + recent hardening | 24 migrations from `20260312090000`–`20261110120000` (except `20260812120000`) were applied outside `supabase db push` (e.g., SQL Editor), so `schema_migrations` never recorded them. |
| **`20261125120000_add_profile_search_trgm_index.sql`** | Filename version `20261125120000` | Recorded as **`20261125222204`** (`add_profile_search_trgm_index`) | **Applied:** `pg_indexes` confirms `idx_profiles_public_display_name_trgm` exists on `public.profiles`. | Applied via Supabase MCP `apply_migration`, which stamps its own UTC execution timestamp (`20261125222204`) rather than the local file prefix. |
| **`20261125233000_harden_functions_and_rls.sql`** | Filename version `20261125233000` | Recorded as **`20261125222529`** (`harden_functions_search_path_and_exec`) | **Applied:** `pg_proc.proconfig` confirms `search_path=public, pg_catalog` on all 4 functions, and `REVOKE EXECUTE` is active. | Same MCP timestamping behavior (`20261125222529` vs local `20261125233000`). |
| **`public.notifications` RLS** | Cleaned in production | `20260812120000` (`fix_forgeable_notifications_rls`) | **Clean:** Only 4 `PERMISSIVE` `authenticated` policies exist (`notifications_{select,insert,update,delete}_own`), all using `(( SELECT auth.uid() AS uid) = user_id)`. | Legacy `"Allow users to insert notifications"` (`WITH CHECK (true)`) and duplicates were dropped via SQL Editor on 2026-11-25. |

---

## 2. Exact Current RLS Policy Inventory (5 Remaining Tables)

All policies below are **`PERMISSIVE`** (`pg_policies.permissive = 'PERMISSIVE'`).

### 2.1 `public.comment_likes` (6 Policies — 3 Redundant Pairs)
| Policy Name | Cmd | Role | `USING` | `WITH CHECK` | Consolidation Action |
|---|---|---|---|---|---|
| `Allow authenticated read access` | `SELECT` | `{public}` | `(auth.uid() IS NOT NULL)` | `null` | Keep 1 `SELECT` for `authenticated` with `((SELECT auth.uid()) IS NOT NULL)` |
| `Allow authenticated read access on comment_likes` | `SELECT` | `{public}` | `(auth.uid() IS NOT NULL)` | `null` | **Drop** (exact duplicate) |
| `Allow users to create their own likes` | `INSERT` | `{public}` | `null` | `(auth.uid() = user_id)` | Keep 1 `INSERT` for `authenticated` with `((SELECT auth.uid()) = user_id)` |
| `Allow users to create their own likes on comment_likes` | `INSERT` | `{public}` | `null` | `(auth.uid() = user_id)` | **Drop** (exact duplicate) |
| `Allow users to delete their own likes` | `DELETE` | `{public}` | `(auth.uid() = user_id)` | `null` | Keep 1 `DELETE` for `authenticated` with `((SELECT auth.uid()) = user_id)` |
| `Allow users to delete their own likes on comment_likes` | `DELETE` | `{public}` | `(auth.uid() = user_id)` | `null` | **Drop** (exact duplicate) |

**Effective Behavior Before vs After:** Identical access for authenticated users; eliminates 3 duplicate policy evaluations per query and wraps `auth.uid()` in `(SELECT auth.uid())` (`initplan`).

### 2.2 `public.comments` (8 Policies — 4 Redundant Pairs)
| Policy Name | Cmd | Role | `USING` | `WITH CHECK` | Consolidation Action |
|---|---|---|---|---|---|
| `Allow public read access` / `Enable read access for all users` | `SELECT` | `{public}` | `true` | `null` | Keep 1 `SELECT` (`true`) |
| `Allow authenticated users to create comments` / `Enable insert for authenticated users only` | `INSERT` | `{public}` | `null` | `(auth.uid() = user_id)` | Keep 1 `INSERT` for `authenticated` with `((SELECT auth.uid()) = user_id)` |
| `Allow users to update their own comments` / `Enable update for users based on user_id` | `UPDATE` | `{public}` | `(auth.uid() = user_id)` | `null` | Keep 1 `UPDATE` for `authenticated` with `((SELECT auth.uid()) = user_id)` |
| `Allow users to delete their own comments` / `Enable delete for users based on user_id` | `DELETE` | `{public}` | `(auth.uid() = user_id)` | `null` | Keep 1 `DELETE` for `authenticated` with `((SELECT auth.uid()) = user_id)` |

**Effective Behavior Before vs After:** Identical access; cuts policy count from 8 → 4.

### 2.3 `public.user_preferences` (2 Overlapping Policies)
| Policy Name | Cmd | Role | `USING` | `WITH CHECK` | Consolidation Action |
|---|---|---|---|---|---|
| `user_preferences_upsert_own` | `ALL` | `{public}` | `(auth.uid() = user_id)` | `(auth.uid() = user_id)` | Keep `ALL` for `authenticated` with `((SELECT auth.uid()) = user_id)` |
| `user_preferences_select_own` | `SELECT` | `{public}` | `(auth.uid() = user_id)` | `null` | **Drop** (`ALL` already covers `SELECT`) |

**Effective Behavior Before vs After:** Identical owner-only access; removes `SELECT` overlap.

### 2.4 `public.profiles` (7 Policies — **Do NOT Merge Blindly**)
| Policy Name | Cmd | Role | `USING` | `WITH CHECK` | Note |
|---|---|---|---|---|---|
| `Profiles: insert own` | `INSERT` | `{public}` | `null` | `(auth.uid() = user_id)` | Uses `user_id` |
| `Profiles: select own` | `SELECT` | `{public}` | `(auth.uid() = user_id)` | `null` | Exact duplicate of `profiles_select_own` |
| `profiles_select_own` | `SELECT` | `{public}` | `(auth.uid() = user_id)` | `null` | Exact duplicate of `Profiles: select own` |
| `Users can view own profile` | `SELECT` | `{authenticated}` | `(auth.uid() = id)` | `null` | **Uses `id`, NOT `user_id`!** |
| `Profiles: update own` | `UPDATE` | `{public}` | `(auth.uid() = user_id)` | `null` | Uses `user_id` |
| `Users can only update their own profile` | `UPDATE` | `{authenticated}` | `(auth.uid() = id)` | `(auth.uid() = id)` | **Uses `id`!** |
| `Users can update own profile` | `UPDATE` | `{authenticated}` | `(auth.uid() = id)` | `null` | Subset of `Users can only update their own profile` |

**Critical Finding:** `profiles` has **two distinct column checks** (`auth.uid() = user_id` vs `auth.uid() = id`). `Profiles: select own` and `profiles_select_own` are exact duplicates (one can be dropped), and `Users can update own profile` is a strict subset of `Users can only update their own profile`. However, **`id` vs `user_id` policies MUST remain separate** (or be verified to have `id = user_id` on every row) before merging.

### 2.5 `public.new_episodes_cache` (3 Policies — **Investigate Before Changing**)
| Policy Name | Cmd | Role | `USING` | `WITH CHECK` | Note |
|---|---|---|---|---|---|
| `Service role can manage cache` | `ALL` | `{public}` | `(auth.role() = 'service_role'::text)` | `null` | Redundant if using `service_role` (bypasses RLS) |
| `Cache is viewable by all users` | `SELECT` | `{authenticated}` | `true` | `null` | Grants any signed-in user read access to all rows |
| `Users can read own episode cache` | `SELECT` | `{public}` | `(auth.uid() = user_id)` | `null` | Overridden by `Cache is viewable by all users` |

**Critical Finding:** Because both `SELECT` policies are `PERMISSIVE`, `Cache is viewable by all users` (`true`) currently overrides `Users can read own episode cache` (`auth.uid() = user_id`). Verify whether `new_episodes_cache` is shared show cache or per-user data before dropping either policy.
