# A7-2 — ESLint `no-unused-vars` Analysis

**ESLint Configuration (`eslint.config.js` lines 32–46):**
```js
files: ["api/**/*.js"],
rules: {
  "no-unused-vars": [
    "warn",
    { argsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
  ],
}
```

**Observed Output (`npx eslint api/edge-meta.js api/recommend.js api/feedback.js api/_lib/http.js`):**
`4 problems (0 errors, 4 warnings)`

---

## Warning-by-Warning Analysis

### 1. `api/edge-meta.js:366:9` — `'year' is assigned a value but never used`
- **Code (`buildMovieMeta`):**
  ```js
  const releaseDate = data.release_date || "";
  const year = releaseDate ? new Date(releaseDate).getFullYear() : "";
  ```
- **Root Cause:** Local `year` is computed from `releaseDate`, but lines 369–455 only use `releaseDate` directly (for `description`, `datePublished`, and return `releaseDate`).
- **Dynamic/Runtime Reference:** None.
- **Safe Remediation:** Remove line 366. **100% behavior-preserving.**

### 2. `api/edge-meta.js:476:9` — `'year' is assigned a value but never used`
- **Code (`buildTVMeta`):**
  ```js
  const releaseDate = data.first_air_date || "";
  const year = releaseDate ? new Date(releaseDate).getFullYear() : "";
  ```
- **Root Cause:** Same pattern as `buildMovieMeta`; lines 479–559 only use `releaseDate`.
- **Dynamic/Runtime Reference:** None.
- **Safe Remediation:** Remove line 476. **100% behavior-preserving.**

### 3. `api/edge-meta.js:696:26` — `'slug' is assigned a value but never used`
- **Code (`handler`):**
  ```js
  const parsed = parseContentPath(pathname);
  ...
  const { mediaType, id, slug } = parsed;
  ```
- **Root Cause:** `parseContentPath(pathname)` returns `{ mediaType, id, slug, legacyId, legacySlug }`, but `handler` computes canonical slug from `slugify(meta.title)` at line 716 and never reads `slug`.
- **Dynamic/Runtime Reference:** None (plain object property destructuring with no getters/side effects in `parseContentPath`, lines 94–131).
- **Safe Remediation:** Change line 696 to `const { mediaType, id } = parsed;`. **100% behavior-preserving.**

### 4. `api/recommend.js:75:16` — `'err' is defined but never used. Allowed unused caught errors must match /^_/u`
- **Code (`mapConcurrently` -> `worker`):**
  ```js
  try {
    const res = await fn(items[currentIndex], currentIndex);
    results[currentIndex] = res;
  } catch (err) {
    results[currentIndex] = null;
  }
  ```
- **Root Cause:** Catch binding `err` is ignored when a per-item TMDB lookup fails (intentionally returning `null` so one failed title doesn't fail the batch), and its name does not start with `_` as required by `caughtErrorsIgnorePattern: "^_"` in `eslint.config.js:43`.
- **Dynamic/Runtime Reference:** None.
- **Safe Remediation:** Rename `catch (err)` to `catch (_err)`. **100% behavior-preserving.**
