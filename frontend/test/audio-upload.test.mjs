import { test } from "node:test";
import assert from "node:assert/strict";
import { validateAudioFile, createAudioForm, activeTiers } from "../lib/audio-upload.mjs";

const file = (name, type, size) => ({ name, type, size });

test("rejects non-MP3 and oversized files", () => {
  assert.match(validateAudioFile(file("music.wav", "audio/mpeg", 4)), /MP3/);
  assert.match(validateAudioFile(file("music.mp3", "audio/wav", 4)), /MP3/);
  assert.match(validateAudioFile(file("music.mp3", "audio/mpeg", 50 * 1024 * 1024 + 1)), /50/);
  assert.equal(validateAudioFile(file("music.mp3", "audio/mpeg", 50 * 1024 * 1024)), null);
});

test("multipart uses audio/title/tier_id, never artist", () => {
  const audio = new File(["ID3"], "music.mp3", { type: "audio/mpeg" });
  const form = createAudioForm({ file: audio, title: "  Mùa thu  ", tierId: "12" });
  assert.deepEqual([...form.keys()], ["title", "tier_id", "audio"]);
  assert.equal(form.get("title"), "Mùa thu");
  assert.equal(form.get("tier_id"), "12");
  assert.equal(form.get("audio").name, "music.mp3");
});

test("rejects empty title or invalid tier before creating upload data", () => {
  const audio = new File(["ID3"], "music.mp3", { type: "audio/mpeg" });
  for (const title of ["", "   "]) {
    assert.throws(() => createAudioForm({ file: audio, title, tierId: "1" }), /tiêu đề/i);
  }
  for (const tierId of ["", "0", "-1", "not-an-id", "1.5", "9007199254740992"]) {
    assert.throws(() => createAudioForm({ file: audio, title: "Music", tierId }), /hạng giá/i);
  }
});

test("reads active tiers and tolerates an empty list", () => {
  assert.deepEqual(activeTiers({ data: [] }), []);
  assert.deepEqual(activeTiers({ data: [{ id: 1, is_active: true }, { id: 2, is_active: false }] }), [{ id: 1, is_active: true }]);
});
