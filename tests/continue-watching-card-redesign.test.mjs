import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(
  new URL("../src/components/ContinueWatching.tsx", import.meta.url),
  "utf8",
);

test("Continue Watching cards use a wide image without duplicated status cues", () => {
  assert.match(source, /aspect-video/);
  assert.match(source, /display\.backdropPath \?\? display\.posterPath/);
  assert.doesNotMatch(source, /t\("home\.continueWatchingEyebrow", "In progress"\)/);
  assert.doesNotMatch(source, /\{display\.progressPercent\}%/);
});

test("Continue Watching cards retain progress and one explicitly labelled action", () => {
  assert.match(source, /home\.seriesProgress/);
  assert.match(source, /h-1\.5 flex-1 bg-muted\/70/);
  assert.match(source, /t\("episodes\.markWatched", "Mark Watched"\)/);
  assert.doesNotMatch(source, /t\("common\.details", "Details"\)/);
  assert.match(source, /onMarkEpisode\(\{/);
});
