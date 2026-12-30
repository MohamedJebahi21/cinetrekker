# Home page to-do

Base branch: `fix/browser-tests` (bcb8093). Items are ticked once implemented and tested.

- [x] 1. **Explain the site above the fold.** Add a one-line description (`home.heroValueProp`) and a sign-up button for guests in the hero. This also fixes the failing hero test.
- [x] 2. **Stop repeating weekly trending for guests.** The hero and the "Trending This Week" row use the same query, so start the row after the hero's titles or show new releases instead.
- [x] 3. **Trim the guest pitch.** Removed the Discovery Hub. The "how it works" panel (no saves yet) and the sync banner (has saves) never show together, so both stay.
- [x] 4. **Put returning users first.** For signed-in users with a library, shrink or hide the hero so Continue Watching leads, and move the watchlist row above Fresh Discovery.
- [ ] 5. **Add a "Coming up for you" row** with the next episodes and releases for followed titles.
- [x] 6. **Remove the unreachable recommendations prompt.** The signed-in page already shows a getting-started panel when the library is empty, so a second prompt would duplicate it.
