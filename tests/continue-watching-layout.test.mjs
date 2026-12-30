import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(
  new URL("../src/components/ContinueWatching.tsx", import.meta.url),
  "utf8",
);

const freshDiscoveryWidthContract = "w-[78vw] shrink-0 snap-start";
const responsiveRailWidths = "sm:w-[260px]";

test("Continue Watching keeps a fixed card width that fits the dashboard column", () => {
  assert.match(source, new RegExp(freshDiscoveryWidthContract.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(source, new RegExp(responsiveRailWidths.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.doesNotMatch(source, /sm:w-\[390px\]|lg:w-\[420px\]|lg:w-\[460px\]/);
});

test("Continue Watching keeps the card link and the Mark Watched action", () => {
  assert.match(source, /to=\{display\.href\}/);
  assert.match(source, /t\("episodes\.markWatched", "Mark Watched"\)/);
  assert.match(source, /onMarkEpisode\(\{/);
});

test("Continue Watching renders every eligible show in its scrollable rail", async () => {
  const viewModel = await readFile(
    new URL("../src/hooks/useContinueWatchingViewModel.ts", import.meta.url),
    "utf8",
  );
  assert.match(source, /\{data\.map\(\(item\) => \(/);
  assert.doesNotMatch(source, /data\.slice\(0,\s*3\)/);
  assert.match(source, /overflow-x-auto/);
  assert.match(viewModel, /rankShows\(progress, \{ limit: progress\.length \}\)/);
});

test("Continue Watching zero state remains compact and retains its discovery path", () => {
  assert.match(source, /min-h-\[280px\].*md:min-h-\[320px\]/);
  assert.match(source, /h-\[220px\]/);
  assert.match(source, /t\("home\.findShowToStart", "Find a show to start"\)/);
  assert.doesNotMatch(source, /md:min-h-\[460px\]/);
});
