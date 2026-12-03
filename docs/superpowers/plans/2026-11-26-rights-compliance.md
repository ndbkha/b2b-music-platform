# Revision: rights, streaming and payment audit

Source: `/Users/kkkha/b2b-finaltmdt/b2b-music-platform/danh_s_ch_h_ng_m_c_c_n_s_a_i_b_sung_tu_n_th_ph_p_l.md`.

Apply to the current working repository. Preserve existing purchases and uploaded audio. Existing approved songs without evidence remain in storage but are excluded from commercial catalogue/stream until the artist submits evidence and admin reviews it.

1. Additive migration: private PDF evidence, attestation, two-layer split declarations and review audit; region/concurrency snapshots; immutable transaction fee rate; actual payout dates/references. Keep existing `tracks`/`subscription_plans` names and legacy data. Old untyped splits remain explicitly unclassified, not falsely certified.
2. Upload evidence endpoint (owner/admin access only), artist declaration, mandatory admin review; both rights types must exist and combined revenue shares total 100%. No invented automatic 50/50 legal allocation. Public catalogue contains reviewed approved song names and rights owners only.
3. One active device per entitlement, PostgreSQL leases and atomic reservation, heartbeat every 15s, expiry after 45s, release on stop/end. Paused playback retains its lease until expiry; resuming must revalidate before playing buffered media. A stream request cannot bypass the lease check. Multiple purchased sites snapshot allowed capacity from the plan × sites. No claim that IP/device IDs prove a physical address or provide DRM.
4. Certificate PDF and public verification show the scope (only MusicB2B Web Player at registered sites; external sources excluded) and `/catalog`. Public catalogue/verify need no login. Pricing shows tier-1 scope without automatically applying unverified regional discounts.
5. Payouts require actual `paid_at` and `payment_ref`; retain legacy `payment_reference` alias and recording actor/time. Show due dates (period end + six calendar months), overdue flags and pending small balances without fabricating a bank transfer.
6. Update init for fresh installations, OpenAPI/Postman/docs; tests and isolated Chrome E2E (evidence → review → package → PDF → public catalogue/verify → playback; second device blocked).

Legal statements are source-checked rather than treating the checklist as a legal opinion. No representation of blanket legal compliance. Official decree 134/2026 effective date is 09/04/2026, not an assumed 01/07/2026. Region metadata is expansion-ready; actual provincial rates require a reviewed pricing configuration.

## Verification

- Isolated PostgreSQL checks cover concurrency/capacity race, lease expiry/release, two right types for one owner without duplicated play counts, immutable transaction fee, actual payout dates and operator audit.
- Chrome: nine API fixture uploads plus one upload through Artist UI including a real generated PDF; admin cannot approve before checking the PDF; public catalogue and verification opened without a session; second browser context using the same BUSINESS account is blocked while the first keeps playing beyond 32 seconds and counts exactly once.
- PDF v3 inspected on all three pages, including Web Player/site scope and public catalogue URL.
- Browser test uses a dedicated build with `NEXT_PUBLIC_API_URL=http://127.0.0.1:8089 NEXT_DIST_DIR=.next-preview/rights-browser npm run build`, isolated API port 8089 and frontend 3319. No multipart interception; Chrome profile and DB schema are disposable.

Final checks: 53 backend tests and 20 frontend tests passed; normal and dedicated browser production builds passed. Existing-schema migration preserved old song rows and a historical 30% fee without marking the songs cleared. OpenAPI/Postman parsed successfully.
