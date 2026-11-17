# Audio Storage API Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add secure MP3 uploads to the Docker-mounted uploads directory and licensed BUSINESS byte-range streaming for the existing player.

**Architecture:** The audio router registers both endpoints, using existing JWT/role middleware. A small file-store module confines random-named MP3s to the configured audio directory; the controller coordinates track creation and entitlement checks. An isolated range parser handles HTTP byte ranges; no direct static serving or R2 access.

**Tech Stack:** Node.js 20+, Express 4, Multer 1, `pg`, Node `fs` streams, `node:test` + `node:assert/strict` (no test-runner dependency).

## Global Constraints

- Only ARTIST may upload; only BUSINESS with an ACTIVE subscription whose `start_date <= now < end_date` may stream an APPROVED track.
- Upload limit: 50 MiB. Only `.mp3` filenames, audio/mpeg MIME and ID3/MPEG frame header; no transcoding or preview.
- Persist under `./uploads:/app/uploads` in Docker, with a configurable upload root locally. Never expose uploads via Express static middleware.
- Keep existing DB compatible: `file_path` is the canonical relative local filename; required `audio_r2_key` receives a `local/` key, not an R2 object. Existing R2-only tracks do not become locally streamable.
- Existing Next.js player expects `/api/tracks/:id/stream`, forwards Bearer and Range. No player or checkout changes.
- Do not commit without a separate request from the user; the repository is on `main`.

## File responsibility map

- `backend/src/config/upload.js`: keep existing exports; add separate disk-backed MP3 Multer and its upload error handling without changing other uploads.
- `backend/src/modules/audio/audio-file.js` (new): safe local filename/path resolution, signature check and file cleanup.
- `backend/src/modules/audio/range.js` (new): pure single-range parser.
- `backend/src/modules/audio/audio.controller.js`: multipart upload/DB orchestration and entitlement-checked file streaming.
- `backend/src/modules/audio/audio.routes.js`: mount JWT/role protection and upload middleware before handlers.
- `backend/src/models/subscription.model.js`: enforce active dates in entitlement lookup (or add a dedicated `hasActiveTrackLicense` query if changing existing callers would be unsafe).
- `backend/src/docs/openapi.yaml`: document real endpoints and remove obsolete R2 stream-token description.
- `backend/test/audio-range.test.js`, `backend/test/audio-file.test.js`, `backend/test/audio-api.test.js` (new): parser, file safety, and API regression tests.
- `backend/package.json`: add `"test": "node --test test/*.test.js"`.

---

### Task 1: Parse byte ranges safely

**Files:** Create `backend/src/modules/audio/range.js`; create `backend/test/audio-range.test.js`; modify `backend/package.json` scripts.

**Interfaces:** Produce `parseRange(header: string | undefined, size: number): null | { start: number, end: number } | { invalid: true }`. `null` means no Range. A single satisfiable range is inclusive; all malformed/multi-range/unsatisfiable requests return `{ invalid: true }`.

- [ ] **Step 1: Write the failing tests** in `backend/test/audio-range.test.js`:

```js
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { parseRange } = require("../src/modules/audio/range");

test("accepts no range, bounded, open and suffix ranges", () => {
    assert.equal(parseRange(undefined, 100), null);
    assert.deepEqual(parseRange("bytes=10-19", 100), { start: 10, end: 19 });
    assert.deepEqual(parseRange("bytes=90-", 100), { start: 90, end: 99 });
    assert.deepEqual(parseRange("bytes=-10", 100), { start: 90, end: 99 });
    assert.deepEqual(parseRange("bytes=0-999", 100), { start: 0, end: 99 });
});

test("rejects malformed, multiple or unsatisfiable ranges", () => {
    for (const header of ["bytes=", "bytes=100-", "bytes=10-9", "bytes=-0", "bytes=0-1,3-4", "items=0-1", "bytes=1.5-2"]) {
        assert.deepEqual(parseRange(header, 100), { invalid: true });
    }
});
```

- [ ] **Step 2: Run** `cd backend && node --test test/audio-range.test.js`; expect module-not-found failure.
- [ ] **Step 3: Implement** `parseRange` in `range.js`: require `^bytes=(\d*)-(\d*)$` with exactly one nonempty number; reject size zero, non-safe integers, suffix zero, reverse and out-of-bounds starts; clamp bounded end to `size-1`; return inclusive `{start,end}`. Add the test script to `package.json` without changing dependencies.
- [ ] **Step 4: Run** `cd backend && npm test`; expect parser tests PASS.

### Task 2: Confine MP3 files to the mounted volume

**Files:** Modify `backend/src/config/upload.js`; create `backend/src/modules/audio/audio-file.js`; create `backend/test/audio-file.test.js`.

**Interfaces:** `audioUpload: multer.Multer` is disk-backed and uses a cryptographically random `.mp3` basename; existing `upload` export is unchanged. `inspectMp3(path): Promise<boolean>` reads at most the first 10 bytes (ID3 tag or valid MPEG sync), `resolveAudioPath(key): string | null` accepts only a single random `.mp3` basename within `audioUploadDir`, and `removeAudio(path): Promise<void>` removes an abandoned file. Storing the basename rather than a user path keeps DB rows portable.

- [ ] **Step 1: Write failing file-store tests:** set `UPLOAD_DIR` to a new `fs.mkdtempSync(path.join(os.tmpdir(), "audio-test-"))` before loading modules; assert `inspectMp3` accepts bytes `ID3` and `ff fb`, rejects `MZ` and empty files; assert resolver accepts a generated `.mp3` basename but returns null for `../secret.mp3`, absolute paths, nested paths, non-MP3 names, and `local/` keys. Create and remove fixture files in `after` hooks.
- [ ] **Step 2: Run** `cd backend && node --test test/audio-file.test.js`; expect missing module/functions.
- [ ] **Step 3: Implement:** keep the memory-backed `upload` for existing consumers, add a distinct `audioUpload = multer({ storage: multer.diskStorage({ destination: audioUploadDir, filename: (_, __, cb) => cb(null, crypto.randomUUID() + ".mp3") }), limits: { fileSize: 50 * 1024 * 1024, files: 1 } })`; implement file inspection with `fs.promises.open/read/close`, `path.basename` + a strict UUID-style filename regex for resolver and `fs.promises.unlink` for cleanup. Do not trust `originalname` to construct a path; validator checks its `.mp3` suffix separately in Task 3.
- [ ] **Step 4: Run** `cd backend && npm test`; expect parser and file-store tests PASS.

### Task 3: Upload, authorize, and create a pending track

**Files:** Modify `backend/src/modules/audio/audio.routes.js`, `backend/src/modules/audio/audio.controller.js`; create `backend/test/audio-api.test.js`.

**Interfaces:** `POST /api/audio/upload` consumes multipart `audio` plus `title`, `tier_id`, optional existing track metadata; returns `{ success: true, track: { id, title, status } }` with HTTP 201. Controller exports `uploadAudio(req,res)` and `streamAudio(req,res)` (Task 4). Routes import `verifyAccessToken`, `requireRoles`, `audioUpload`, and controller. `req.user.id` owns the new track.

- [ ] **Step 1: Write failing HTTP tests:** serve an ephemeral Express app mounting the real audio router; stub `UserModel.findById`, `TrackModel.findPricingTierById`, `TrackModel.create` to avoid a live DB; send multipart requests with `fetch`/`FormData` and signed JWT from existing secret. Assert anonymous `401`, BUSINESS and ADMIN `403` even with malformed multipart, ARTIST valid MP3 `201` and `PENDING` owned by token user, wrong extension/MIME/header and missing title/tier/file `400`, inactive tier `400`, >50 MiB `413`, and no leftover file after failed DB insert. Reset monkey patches and remove temp upload directory after suite. Use an ephemeral server to avoid importing `server.js` (which starts listening).
- [ ] **Step 2: Run** `cd backend && node --test test/audio-api.test.js`; expect 404 or missing controller.
- [ ] **Step 3: Register** `router.post('/audio/upload', verifyAccessToken, requireRoles('ARTIST'), (req,res,next) => audioUpload.single('audio')(req,res,err => err ? handleUploadError(err,res) : next()), controller.uploadAudio)`. `handleUploadError` maps Multer `LIMIT_FILE_SIZE` to 413, unexpected file/field to 400; scrub any partial file if disk storage left one.
- [ ] **Step 4: In `uploadAudio`,** validate trimmed title and numeric tier/discount/preview constraints before DB write; enforce original filename `.mp3`, allowed `audio/mpeg` MIME and `inspectMp3(req.file.path)`; look up active tier; call `TrackModel.create({ artistId: req.user.id, artistName: req.user.artist_name || req.user.full_name, tierId, title, genre, discountPercent, previewStartSeconds, previewDurationSeconds, audioR2Key: 'local/' + req.file.filename, filePath: req.file.filename })`; on every rejected request or DB error after Multer writes the file, call `removeAudio`; return safe track fields only. Server-side unexpected errors return 500 with generic text (log details server-side).
- [ ] **Step 5: Run** `cd backend && npm test`; expect upload cases PASS, with parser/file-store tests still green.

### Task 4: Entitlement-gated streaming and API contract

**Files:** Modify `backend/src/models/subscription.model.js`, `backend/src/modules/audio/audio.controller.js`, `backend/src/modules/audio/audio.routes.js`, `backend/src/docs/openapi.yaml`; expand `backend/test/audio-api.test.js`.

**Interfaces:** `GET /api/tracks/:id/stream` enforces `verifyAccessToken`, `requireRoles('BUSINESS')`. `SubscriptionModel.findActiveSubscription(userId,trackId)` must reject future/expired subscriptions even if DB status remains ACTIVE. `TrackModel.findById(trackId)` must report APPROVED and `file_path` resolves locally.

- [ ] **Step 1: Write failing HTTP tests:** mock `TrackModel.findById`/`SubscriptionModel.findActiveSubscription` and use a temp MP3; assert absent JWT 401, ARTIST/ADMIN 403, missing/wrong-user/expired/future subscription 403, PENDING track 404, missing or unsafe file 404, invalid ID 400, valid `Range: bytes=2-5` yields 206 with body slice, `Content-Range: bytes 2-5/<size>`, exact `Content-Length`, `Accept-Ranges: bytes`, `Content-Type: audio/mpeg`; no Range yields 200 full streamed response; invalid range yields 416 with `bytes */<size>` and no audio body. Restore stubs after tests.
- [ ] **Step 2: Run** `cd backend && node --test test/audio-api.test.js`; expect failed assertions for missing streaming route.
- [ ] **Step 3: Tighten** `findActiveSubscription` SQL to `AND start_date <= CURRENT_TIMESTAMP AND end_date > CURRENT_TIMESTAMP`, retaining lifecycle sync. Authorize before filesystem lookup; validate ID as positive safe integer and use existing model calls. Reject missing/unapproved track and non-local path safely; check `lstat` for regular file (not symlink), use `fs.createReadStream(filePath, range ? { start, end } : {})` and `stream.pipeline` or equivalent teardown-safe pipe; set 200/206/416 headers exactly per tests. Never call `readFile` for the response. Register route in the existing mounted audio router only once.
- [ ] **Step 4: Update OpenAPI:** replace R2-only `/api/audio/upload` description and old `/api/audio/stream-token/{trackId}` / `/api/audio/stream/{trackId}` entries with actual upload and `/api/tracks/{id}/stream` endpoints; document bearer JWT, ARTIST/BUSINESS restrictions, required multipart fields, range examples and 400/401/403/404/413/416 responses.
- [ ] **Step 5: Run** `cd backend && npm test`; expect all tests PASS. Run `node -e "require('yamljs').load('src/docs/openapi.yaml')"` in `backend`; expect exit 0. Run `docker compose config` at repo root; expect bind mount `./uploads` -> `/app/uploads`. If Docker and the DB are available, manually check a file survives `docker compose restart backend`; do not remove volumes.

## Execution boundary

Do not make git commits or push; if the user later asks for a commit, branch from `main` first and follow repository attribution requirements. Report automated test results and clearly note if the Docker restart check was not run.
