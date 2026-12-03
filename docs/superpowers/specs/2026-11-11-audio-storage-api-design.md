# Audio Storage API — MVP design

## Goal and boundaries

Deliver two backend APIs: an artist uploads an MP3 to a persistent host-mounted Docker directory and creates a pending track; a licensed business streams an approved track using byte-range responses. Reuse existing JWT and role middleware. No preview, player UI, payments, admin workflow, R2 upload, Cloudinary thumbnail upload, or public static audio route. `CLIENT` in product wording means the database role `BUSINESS`.

## Existing integration

`POST /api/audio/upload` belongs to the already-mounted audio router. `GET /api/tracks/:id/stream` matches the current Next.js player proxy's default upstream path; either the audio router or tracks router may register it, but it must be mounted only once. The player proxy forwards the Bearer JWT and Range header. `./uploads:/app/uploads` is already a host bind mount in `docker-compose.yml`; set/resolve the backend upload root consistently so files stay under `/app/uploads/audio` in Docker and a configurable local upload directory outside Docker. No URL to the uploads directory is exposed.

The existing `tracks` table requires both `file_path` and legacy `audio_r2_key`. `file_path` is the canonical local file reference; populate the required legacy column with a local relative key for compatibility with existing databases rather than uploading to R2 or changing the schema in this MVP. Do not expose filesystem paths or legacy storage keys in API responses. Existing tracks whose `file_path` does not point to a local MP3 cannot be streamed by this endpoint.

## Upload flow

Apply `verifyAccessToken` and `requireRoles('ARTIST')` before multipart parsing. Accept one `audio` MP3 (maximum 50 MiB) plus required `title` and `tier_id`; optional textual metadata may use existing `TrackModel.create` defaults and validated numeric constraints. Use authenticated `req.user.id` and artist name, never a client-supplied owner. Reject missing/extra audio files, invalid `.mp3` extension or claimed audio/mpeg MIME type, and content without an ID3 header or MPEG audio frame sync; this is a lightweight format check, not full audio decoding. Store the file under the audio directory with a random server-generated `.mp3` filename, never the original filename, and avoid buffering an entire file in memory where practical. Verify the tier exists and is active. Create a `PENDING` track using the existing pricing calculations; return `201` with its ID/status and safe metadata. If validation or DB insertion fails after a file is created, remove that file. Do not delete unrelated existing files.

## Streaming flow

Apply `verifyAccessToken` and `requireRoles('BUSINESS')`; validate track ID and fetch an `APPROVED` track and a matching `ACTIVE` subscription with `start_date <= now < end_date` for the authenticated user. Reject unlicensed requests before opening the file. Resolve the stored local filename under the configured audio root (reject paths outside it, symlinks or non-local keys), stat the file, then use `fs.createReadStream` with backpressure and client-disconnect cleanup. For a valid single `Range: bytes=...`, return `206` with `Content-Type: audio/mpeg`, `Accept-Ranges: bytes`, `Content-Length`, and `Content-Range`; support normal prefix, open-ended and suffix ranges. Return `416` with `Content-Range: bytes */<size>` for unsatisfiable/malformed ranges. Without Range, stream the file in bounded chunks with `200` and `Content-Length`. Do not expose storage paths in errors. Return `401` for missing/invalid JWT, `403` for wrong role or missing entitlement, `404` for missing/unavailable track/file and `400` for invalid track ID.

## Tests and documentation

Add focused automated backend tests for role separation (artist upload; business only stream; admin denied), upload validation/cleanup, local path safety, active/expired/wrong-user subscriptions, valid and invalid Range responses, and chunked streaming. Keep fixtures temporary and avoid real uploads/database changes in unit tests. Update OpenAPI's existing audio section to accurately document the local MP3 upload and the player-compatible stream route, JWT and possible responses. Verify Docker's existing bind mount keeps files after container restart; do not use `docker compose down -v` in verification.
