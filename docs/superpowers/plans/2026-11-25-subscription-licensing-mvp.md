# Subscription & licensing MVP implementation

Source: `../specs/2026-11-25-subscription-licensing-mvp-source.md` and the user's earlier ten-song package requirement.

## Decisions

- Add `subscription_plans` and `license_orders`; keep legacy per-track `subscriptions` and routes. Extend existing transactions/certificates with a nullable order link instead of repurposing their identifiers.
- Plans: Starter <50 m² at 1,500,000 VND/year; Business 50–150 m² at 4,200,000; Enterprise >150 m² or multiple sites at 7,200,000/site/year. Project starts as a quote request, not a made-up fixed commercial quote.
- Preserve the prior ten-song limit as a configurable plan field unless the user chooses catalogue access. Orders snapshot selected tracks, plan, price, legal details, sites, term and accepted terms version.
- Backend calculates all money in integer VND. Idempotency keys are bound to validated intent; confirmation serializes on the order and never creates a second transaction or certificate.
- Calendar-month terms. A renewal begins at the later of confirmation or the previous order's expiry.
- Auto-generate one PDF/QR per paid order using existing owner/admin access. Public verification exposes only the fields needed to verify the licence. Revocation disables the order and playback.
- Valid plays: >30 uninterrupted seconds, unmuted and volume >0; authenticated server-issued session, unique event, server elapsed-time check, daily per-user/per-song cap of 5 (configurable 3–5). Browser audibility remains client evidence, not proof against a modified client.
- Royalty pool uses payments collected during the selected month; largest-remainder integer allocation preserves every VND. Splits must sum to 10,000 basis points. Tax is an explicit reviewed input to settlement, never an invented universal legal rate. Below-threshold payouts are retained as pending; marking paid records a manual reference, not a bank transfer.
- The source's legal effective date needs correction: official decree page states 09/04/2026. Fee caps are applied as configured policy subject to the organisation's actual status/agreements; no claim of blanket legal compliance.

## Slices and checks

1. Additive schema, server-side pricing/area/date rules, order creation/confirmation and concurrency/idempotency tests.
2. Package PDF, certificate retrieval/verification/revocation, licensed stream integration and API tests.
3. Real pricing/checkout/certificate pages, admin order controls, renewal and browser purchase → confirm → PDF → verify → playback.
4. Audible continuous sessions, capping, royalty splits/settlement/payout APIs and tests.
5. Full backend/frontend tests, production build, browser runtime checks and updated operating documentation.

Each slice is committed after its focused checks. Local mock data is kept distinct from real financial settlement; user uploads are never committed or reset.

## Verification (26 November 2026)

- Backend: 50 tests including real PostgreSQL schema isolation; concurrent create/activation, expiry, renewals, daily cap, royalty conservation, tax, payout minimum/carry-over and plan CRUD.
- Frontend: 18 focused tests and production build.
- Chrome: real login and ten uploaded/generated MP3s in an isolated database schema; checkout → mock confirmation → PDF download → signed public verification → >32 seconds audible playback → one play → revoked verification. No page errors. Additional admin plan/settlement checks use the same disposable schema.
- PDF: inspected two pages and extracted required legal details, ten song names and mock payment label.
- Project is quote-only. Payment is mock/manual confirmation; no actual bank gateway or VAT invoice service is claimed. Limits and accounting policy are documented in `docs/subscription-licensing-api.md`.
