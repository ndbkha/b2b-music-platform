import { test } from "node:test";
import assert from "node:assert/strict";
import { createListenSession } from "../lib/listen-session.mjs";

const media = () => ({ paused: false, seeking: false, ended: false, readyState: 4, currentTime: 0, playbackRate: 1 });

test("artist/admin preview can play past 30 seconds without recording a commercial play", () => {
  const session = createListenSession("preview", { countPlays: false });
  const audio = media();
  session.sample(audio, 0);
  audio.currentTime = 31;
  assert.equal(session.sample(audio, 31000), 31);
  assert.equal(session.claim(), false);
});

test("licensed listening needs 30 seconds and is claimed once after success", () => {
  const session = createListenSession("full", { countPlays: true });
  const audio = media();
  session.sample(audio, 0);
  audio.currentTime = 29;
  session.sample(audio, 29000);
  assert.equal(session.claim(), false);
  audio.currentTime = 31;
  session.sample(audio, 31000);
  assert.equal(session.claim(), true);
  assert.equal(session.claim(), false);
  session.finish(true);
  assert.equal(session.claim(), false);
});

test('only continuous audible listening longer than 30 seconds qualifies', () => {
 const session=createListenSession('audible'),audio=media();
 session.sample(audio,0);audio.currentTime=30;session.sample(audio,30000);
 assert.equal(session.claim(),false);
 audio.volume=0;session.sample(audio,31000);assert.equal(session.seconds,0);
 audio.volume=1;session.sample(audio,32000);audio.currentTime=61;session.sample(audio,63000);
 assert.equal(session.claim(),true);
 session.finish(false);session.resetAnchor();assert.equal(session.claim(),false);
});
