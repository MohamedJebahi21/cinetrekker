import test from "node:test";
import assert from "node:assert/strict";

import { getNextEpisode } from "../src/lib/continueWatching/nextEpisode.ts";
import { getReleasedProgressPercent } from "../src/lib/continueWatching/progressDisplay.ts";
import {
  getPublishedEpisodeTotal,
  isDefinitelyCompleted,
  isShowDefinitelyCompleted,
  getShowsToMarkCompleted,
  getShowsToReopen,
} from "../src/lib/continueWatching/progress.ts";

const PAST = new Date("2020-01-01").getTime();
const FUTURE = new Date("2099-01-01").getTime();

test("getNextEpisode finds first unwatched episode in current season", () => {
  const result = getNextEpisode({
    lastWatched: { season: 1, episode: 1 },
    watchedSet: new Set(["1-1"]),
    seasons: [{ season_number: 1, episode_count: 3, air_date: "2019-01-01" }],
    episodesBySeason: {
      1: [
        { season_number: 1, episode_number: 1, air_date: "2019-01-01", name: "Pilot" },
        { season_number: 1, episode_number: 2, air_date: "2019-01-08", name: "Two" },
      ],
    },
    details: {},
    now: PAST,
  });

  assert.equal(result?.episode.episode_number, 2);
  assert.equal(result?.isUpcoming, false);
});

test("getNextEpisode transitions to next season when current season is complete", () => {
  const result = getNextEpisode({
    lastWatched: { season: 1, episode: 2 },
    watchedSet: new Set(["1-1", "1-2"]),
    seasons: [
      { season_number: 1, episode_count: 2, air_date: "2019-01-01" },
      { season_number: 2, episode_count: 2, air_date: "2019-06-01" },
    ],
    episodesBySeason: {
      1: [
        { season_number: 1, episode_number: 1, air_date: "2019-01-01" },
        { season_number: 1, episode_number: 2, air_date: "2019-01-08" },
      ],
      2: [
        { season_number: 2, episode_number: 1, air_date: "2019-06-01", name: "S2E1" },
      ],
    },
    details: {},
    now: PAST,
  });

  assert.equal(result?.episode.season_number, 2);
  assert.equal(result?.episode.episode_number, 1);
  assert.equal(result?.episode.name, "S2E1");
});

test("getNextEpisode revient à un trou d'une saison antérieure quand rien ne suit", () => {
  const result = getNextEpisode({
    lastWatched: { season: 2, episode: 1 },
    watchedSet: new Set(["1-1", "2-1"]),
    seasons: [
      { season_number: 1, episode_count: 2, air_date: "2019-01-01" },
      { season_number: 2, episode_count: 1, air_date: "2019-06-01" },
    ],
    episodesBySeason: {
      1: [{ season_number: 1, episode_number: 2, air_date: "2019-01-08" }],
      2: [{ season_number: 2, episode_number: 1, air_date: "2019-06-01" }],
    },
    details: {},
    now: PAST,
  });

  assert.equal(result?.episode.season_number, 1);
  assert.equal(result?.episode.episode_number, 2);
});

test("getPublishedEpisodeTotal respects last_episode_to_air for airing seasons", () => {
  const total = getPublishedEpisodeTotal({
    number_of_episodes: 20,
    seasons: [
      { season_number: 1, episode_count: 10, air_date: "2019-01-01" },
      { season_number: 2, episode_count: 10, air_date: "2020-01-01" },
    ],
    last_episode_to_air: {
      season_number: 2,
      episode_number: 3,
      air_date: "2020-03-01",
    },
  }, new Date("2020-06-01").getTime());

  assert.equal(total, 13);
});

test("isDefinitelyCompleted returns false when total is unknown", () => {
  assert.equal(
    isDefinitelyCompleted({ watchedEpisodesCount: 10, totalEpisodes: null }),
    false,
  );
});

test("isShowDefinitelyCompleted returns true when counts match", () => {
  assert.equal(
    isShowDefinitelyCompleted({
      showId: 1,
      showName: "Test",
      posterPath: null,
      status: "watching",
      watchedEpisodes: new Set(),
      lastWatchedEpisode: null,
      lastActivityAt: "2020-01-01",
      isFollowed: true,
      watchedEpisodeCount: 10,
      totalEpisodes: 10,
      totalSeasons: 1,
    }),
    true,
  );
});

test("getNextEpisode skips unreleased episodes", () => {
  const result = getNextEpisode({
    lastWatched: null,
    watchedSet: new Set(),
    seasons: [{ season_number: 1, episode_count: 2, air_date: "2019-01-01" }],
    episodesBySeason: {
      1: [
        { season_number: 1, episode_number: 1, air_date: "2099-01-01" },
        { season_number: 1, episode_number: 2, air_date: "2019-01-08", name: "Released" },
      ],
    },
    details: {},
    now: PAST,
  });

  assert.equal(result?.episode.episode_number, 2);
});

test("getShowsToMarkCompleted finds shows ready to complete", () => {
  const completed = getShowsToMarkCompleted(
    [
      {
        showId: 1,
        showName: "Test",
        posterPath: null,
        status: "watching",
        watchedEpisodes: new Set(),
        lastWatchedEpisode: null,
        lastActivityAt: "2020-01-01",
        isFollowed: true,
        watchedEpisodeCount: 10,
        totalEpisodes: 10,
        totalSeasons: 1,
      },
    ],
    new Set(),
  );

  assert.deepEqual(completed, [1]);
});

test("Continue Watching does not invent progress before a release-aware total is available", () => {
  assert.equal(getReleasedProgressPercent(5, null), null);
});

test("Continue Watching percentage uses the verified released total", () => {
  assert.equal(getReleasedProgressPercent(5, 11), 45);
});

test("getShowsToReopen finds completed shows with new episodes", () => {
  const reopen = getShowsToReopen(
    [
      {
        showId: 2,
        showName: "Test",
        posterPath: null,
        status: "completed",
        watchedEpisodes: new Set(),
        lastWatchedEpisode: null,
        lastActivityAt: "2020-01-01",
        isFollowed: true,
        watchedEpisodeCount: 10,
        totalEpisodes: 12,
        totalSeasons: 2,
      },
    ],
    new Set([2]),
  );

  assert.deepEqual(reopen, [2]);
});

test("getShowsToReopen ne modifie rien sans total connu ou sans nouvel épisode", () => {
  const show = {
    showId: 2,
    showName: "Test",
    posterPath: null,
    status: "completed",
    watchedEpisodes: new Set(),
    lastWatchedEpisode: null,
    lastActivityAt: "2020-01-01",
    isFollowed: true,
    watchedEpisodeCount: 10,
    totalEpisodes: 12,
    totalSeasons: 2,
    lastAiredDate: "2024-03-01",
  };
  const ids = new Set([2]);
  const reopen = (override, completedOn) =>
    getShowsToReopen([{ ...show, ...override }], ids, new Map([[2, completedOn]]));

  assert.deepEqual(reopen({ totalEpisodes: null }, "2024-01-01"), []);
  assert.deepEqual(reopen({}, "2024-05-01T10:00:00Z"), []);
  assert.deepEqual(reopen({}, "2024-01-01T10:00:00Z"), [2]);
});

test("getPublishedEpisodeTotal excludes special season 0 and unreleased future seasons", () => {
  const now = new Date("2024-01-01").getTime();
  const total = getPublishedEpisodeTotal(
    {
      number_of_episodes: 25,
      seasons: [
        { season_number: 0, episode_count: 5, air_date: "2020-01-01" }, // specials (ignored)
        { season_number: 1, episode_count: 10, air_date: "2021-01-01" }, // aired season 1
        { season_number: 2, episode_count: 10, air_date: "2025-01-01" }, // future season 2 (ignored)
      ],
    },
    now,
  );

  assert.equal(total, 10);
});

test("getPublishedEpisodeTotal falls back to number_of_episodes if seasons array is empty", () => {
  const total = getPublishedEpisodeTotal({
    number_of_episodes: 8,
    seasons: [],
  });

  assert.equal(total, 8);
});

test("isDefinitelyCompleted handles non-positive and zero totals correctly", () => {
  assert.equal(isDefinitelyCompleted({ watchedEpisodesCount: 5, totalEpisodes: 0 }), false);
  assert.equal(isDefinitelyCompleted({ watchedEpisodesCount: 5, totalEpisodes: -1 }), false);
  assert.equal(isDefinitelyCompleted({ watchedEpisodesCount: 5, totalEpisodes: null }), false);
  assert.equal(isDefinitelyCompleted({ watchedEpisodesCount: 10, totalEpisodes: 10 }), true);
  assert.equal(isDefinitelyCompleted({ watchedEpisodesCount: 12, totalEpisodes: 10 }), true);
});
