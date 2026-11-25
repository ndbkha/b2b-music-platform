# Artist Upload Page API Alignment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the artist upload page send MP3s and a selected pricing tier to the existing local-storage audio API.

**Architecture:** Keep `api.get`/`api.upload` and the existing page layout. A pure ESM helper validates the file and constructs the exact multipart contract; the page loads active pricing tiers and handles UI state. Backend remains the authorization and storage boundary.

**Tech Stack:** Next.js 14, React 18, native FormData/Blob, Node.js built-in `node:test` and `node:assert/strict`; no new dependency.

## Global Constraints

- The backend accepts only `.mp3`, `audio/mpeg`, <=50 MiB at `POST /api/audio/upload`, with `audio`, `title`, `tier_id`; artist identity is server-side from the JWT.
- Load tiers from `GET /api/pricing-tiers` (`{ success, data: [{id, tier_name, base_price}] }`); do not invent a fixed tier ID.
- Current local database has **zero tiers** and one user: do not seed/truncate/change any database records.
- Preserve page layout and only display upload controls for ARTIST; server authorization remains mandatory.
- Pending tracks are not in `/app/library`; show a success message without redirecting there.
- No commit or push without user request. Branch before changing tracked source on `main`.

---

### Task 1: Enforce multipart contract in a pure helper

**Files:** Create `frontend/lib/audio-upload.mjs`; create `frontend/test/audio-upload.test.mjs`.

**Interfaces:** `validateAudioFile(file) -> string | null` (null means valid); `createAudioForm({file,title,tierId}) -> FormData`; `activeTiers(payload) -> Array<{id,tier_name,base_price}>` filters active tier objects from the API payload. Import named functions in the page in Task 2.

- [ ] **Step 1: Write failing tests** using `node:test`/`node:assert/strict`:

```js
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
});

test("reads active tiers and tolerates an empty list", () => {
  assert.deepEqual(activeTiers({ data: [] }), []);
  assert.deepEqual(activeTiers({ data: [{ id: 1, is_active: true }, { id: 2, is_active: false }] }), [{ id: 1, is_active: true }]);
});
```

- [ ] **Step 2: Run** `node --test frontend/test/audio-upload.test.mjs`; expect module-not-found failure for the helper.
- [ ] **Step 3: Implement** `frontend/lib/audio-upload.mjs` with `const MAX_SIZE = 50 * 1024 * 1024`, rejection when file is missing, filename fails `/\.mp3$/i`, `type !== 'audio/mpeg'`, or size exceeds MAX_SIZE. `createAudioForm` appends only trimmed `title`, string `tier_id`, and `audio`, returning FormData. `activeTiers` returns `Array.isArray(payload?.data) ? payload.data.filter(t => t.is_active !== false) : []`.
- [ ] **Step 4: Run** `node --test frontend/test/audio-upload.test.mjs`; expect all helper tests PASS.

### Task 2: Connect artist page, show tier/role/empty states

**Files:** Modify `frontend/app/app/(workspace)/uploads/page.js`; modify `frontend/test/audio-upload.test.mjs` if contract grows; no backend edits.

**Interfaces:** Consume `validateAudioFile`, `createAudioForm`, `activeTiers`, `useAuth`, `normalizeRole`, and `api.get`/`api.upload`. Calls must be `api.get('/api/pricing-tiers')`, `api.upload('/api/audio/upload', form)`. Selected tier ID is a string, not a price. Never send `artist`.

- [ ] **Step 1: Capture existing broken behavior:** `curl -i -X POST http://localhost:8080/api/tracks` yields 404; `curl -i -X POST http://localhost:8080/api/audio/upload` yields 401 without token; `curl http://localhost:8080/api/pricing-tiers` yields `{ "success":true,"data":[] }`. These are boundary checks, not changes to DB.
- [ ] **Step 2: Add a failing regression test** to `audio-upload.test.mjs` that `createAudioForm` throws on empty/invalid tier or title, then run `node --test frontend/test/audio-upload.test.mjs` and observe FAIL. Extend the helper to reject empty title and nonpositive/non-safe tier IDs; rerun and expect PASS.
- [ ] **Step 3: In the page,** remove state/input for artist, add `const { user, loading } = useAuth()`, `const isArtist = normalizeRole(user?.role) === 'artist'`, `tiers`, `tierId`, `tiersLoading`, and `tiersError` states. In `useEffect`, when `!loading && isArtist`, call `api.get('/api/pricing-tiers')`, use `activeTiers(result)` and set the first tier ID if available; provide cleanup guard against setState after unmount. Show a role/empty/loading/error message rather than upload form when unavailable. Preserve the existing card layout. Add `Field` containing `<select id="tier-id" className="select" value={tierId} onChange={e => setTierId(e.target.value)}>` with options from `tier.id`, `tier.tier_name` and optional formatted `base_price`. Keep the title and file fields.
- [ ] **Step 4: In `onSubmit`,** revalidate `validateAudioFile(file)` and `title`/`tierId`; call `api.upload('/api/audio/upload', createAudioForm({ file, title, tierId }))`, set `done` on 201; remove the timer and `/app/library` redirect. `pickFile` must setFile(null) on invalid selection. Replace file picker text/accept with `.mp3,audio/mpeg` and 50 MB. Update approval/licensing copy; do not claim all users may stream.
- [ ] **Step 5: Run** `node --test frontend/test/audio-upload.test.mjs`, `npm run lint --prefix frontend` and `npm run build --prefix frontend`; expect PASS/zero errors. Run `npm test --prefix backend`; expect all backend tests PASS. Verify `git diff --check` and `git status --short`; do not commit/push.
- [ ] **Step 6: Browser smoke:** with Docker running, load `http://localhost:3000/app/uploads` as ARTIST and verify that zero tiers produces a clear disabled/empty state; verify upload UI once an authorized instance has tiers, without seeding or altering the user's current DB. Report the latter as unverified if no tier/account exists.

## Boundaries

Do not run `npm run seed`, `docker compose down -v`, or delete named volumes. Docker backend startup was repaired separately in the running environment by rebuilding the Linux nodemon shim; this plan changes only the upload page and its pure helper/test. Report constraints on real upload verification if tier list remains empty.
