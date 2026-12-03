import { test } from "node:test";
import assert from "node:assert/strict";
import { API_URL } from "../lib/api.js";
import { loadPendingTracks, loadLibraryTracks, reviewTrack } from "../lib/track-library.mjs";

test("pending queue uses the admin API and unwraps database metadata for the UI", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, `${API_URL}/api/admin/tracks?status=PENDING`);
    return Response.json({ success: true, data: [{ id: 3, title: "Uploaded song", artist_name: "Artist", status: "PENDING" }] });
  });
  const tracks = await loadPendingTracks();
  assert.equal(tracks.length, 1);
  assert.equal(tracks[0].status, "pending");
  assert.equal(tracks[0].artist, "Artist");
});

test("artist library includes pending uploads and filters status and search locally", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, `${API_URL}/api/artist/tracks`);
    return Response.json({ success: true, data: [
      { id: 3, title: "My song", artist_name: "Artist", status: "PENDING" },
      { id: 4, title: "Approved song", artist_name: "Artist", status: "APPROVED" },
    ] });
  });
  const all = await loadLibraryTracks({ role: "ARTIST" });
  assert.equal(all.length, 2);
  const pending = await loadLibraryTracks({ role: "ARTIST", status: "pending", search: "my" });
  assert.deepEqual(pending.map(track => track.id), [3]);
});

test("PostgreSQL bigint file sizes become numbers before the table formats them", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ success: true, data: [
    { id: 2, title: "Empty size", status: "PENDING", file_size_bytes: "0" },
    { id: 3, title: "Small file", status: "PENDING", file_size_bytes: "100" },
  ] }));
  const tracks = await loadLibraryTracks({ role: "ARTIST" });
  assert.deepEqual(tracks.map(track => track.file_size_bytes), [0, 100]);
});

test("business library uses the public catalogue and surfaces API errors", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, `${API_URL}/api/tracks`);
    return Response.json({ error: "Database unavailable" }, { status: 503 });
  });
  await assert.rejects(loadLibraryTracks({ role: "BUSINESS" }), /Database unavailable/);
});

test("review sends the backend route and APPROVED or REJECTED status", async (t) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push({ url, body: JSON.parse(options.body), method: options.method });
    return Response.json({ success: true, data: { id: 3 } });
  });
  await reviewTrack(3, "published", "", true);
  await reviewTrack(3, "rejected", "Audio is distorted");
  assert.deepEqual(calls, [
    { url: `${API_URL}/api/admin/tracks/3/status`, method: "PATCH", body: { status: "APPROVED", rights_confirmed:true,rejection_reason: null } },
    { url: `${API_URL}/api/admin/tracks/3/status`, method: "PATCH", body: { status: "REJECTED", rejection_reason: "Audio is distorted" } },
  ]);
});

test("malformed responses and invalid review actions do not look like an empty queue", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ success: true, data: null }));
  await assert.rejects(loadPendingTracks(), /Danh sách/);
  await assert.rejects(reviewTrack(3, "draft"), /Trạng thái/);
  await assert.rejects(reviewTrack(3, "rejected", "   "), /Lý do/);
});
