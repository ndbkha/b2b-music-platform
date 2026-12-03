# Align artist upload page with local audio API

## Goal

Make the existing artist upload page call the real MP3 upload API. Do not alter backend audio storage, database content, or unrelated workspace pages.

## Existing contract

`GET /api/pricing-tiers` returns `{ success: true, data: [{ id, tier_name, base_price, ... }] }` for active tiers. `POST /api/audio/upload` requires a Bearer JWT belonging to an `ARTIST`, and `multipart/form-data` fields `audio` (.mp3, `audio/mpeg`, <=50 MiB), `title`, and `tier_id`. Artist identity is derived server-side from the JWT. A successful upload returns `{ success: true, track: { id, title, status: 'PENDING' } }`. The backend stores MP3 in the mounted `./uploads/audio` directory, not Cloudinary.

## UI and behavior

Keep the existing upload page's visual layout and `api` helper. On load, fetch active tiers, show a labeled select using `tier.id` as its value and `tier_name` as its label; display a clear loading state and an empty state if no tiers exist. Do not submit when no tier is selected. Current local DB has zero tiers: do not run the destructive `seed.sql` or modify any database records. Remove the editable artist field; use the signed-in artist identity already enforced on the backend. Replace the old `/api/tracks` destination with `/api/audio/upload`, sending only `title`, `tier_id`, and `audio` in FormData. Accept only `.mp3` with `audio/mpeg` type up to 50 MiB on the client (backend remains authoritative), and clear any previously accepted file when a later file selection fails validation. Preserve the success state but do not automatically redirect to `/app/library`: pending tracks are absent from the approved-only library. Replace copy claiming every member can listen with accurate approval/licensing copy.

## Authorization, failures, and testing

The backend remains the authorization boundary. On the page, show upload only to a signed-in artist using the existing `useAuth`/`normalizeRole` helpers; no alternate endpoint or admin upload. Surface tier fetch errors and upload errors as actionable text. Add focused tests for the FormData endpoint/fields, MP3-only/50 MiB validation, empty tiers, role gating, and success/no-redirect. Run frontend lint/build and backend tests. Validate the live pricing tiers endpoint and protected upload route without seeding/deleting existing records; an end-to-end successful upload requires an artist account and at least one active tier, so it may remain unverified on the current empty local DB.
