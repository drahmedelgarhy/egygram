# EGYGRAM ADS MANAGER — FINAL PRE-LAUNCH VERIFICATION REPORT

**Verification Timestamp:** `2026-12-31T03:41:00Z` (`05:41+02:00 Cairo`)  
**Workspace:** `D:\ايجي جرام` (`main` branch — no `git push`, no web deploy, no DNS edits, no real payments executed)  
**Production Backend:** Supabase Project `sfuqwgaholbywnbhfggv` (PostgreSQL 17, `eu-central-1`)

---

## 1. Edge Functions Production Status (`ACTIVE` vs. `Deployed`)

- **Distinction:**
  - **`ACTIVE` (Control-Plane Lifecycle Status):** Reported by the Supabase Management API (`list_edge_functions`); confirms the function record exists in the project registry and is enabled (not paused, throttled, or deleted).
  - **`Deployed` (Data-Plane Live Runtime):** Verified by sending live HTTPS requests to `https://sfuqwgaholbywnbhfggv.supabase.co/functions/v1/<slug>` and confirming the compiled ESZIP bundle (`ezbr_sha256`) executes on the Deno Edge Runtime and returns HTTP `200` with a live `sb-request-id`.

| Function Slug | Function ID | Version | Control-Plane Status | Live HTTPS Deployed Probe | First Deployed (`UTC`) | Last Deployed (`UTC`) | Bundle `ezbr_sha256` (Prefix) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **`ads-billing`** | `feaf4d2f-c9eb-40e3-9243-b3c4fde09bd0` | `v2` | `ACTIVE` | **Deployed** (`GET ?action=config` → `200`, `reqId: 01a2ca2c-5bda-...`) | `2026-12-31T02:15:58Z` | `2026-12-31T02:55:28Z` | `a274bb574fbc...` |
| **`ad-event-ingest`** | `0aac29b0-fb05-4e24-a2aa-b1938ac5b8df` | `v1` | `ACTIVE` | **Deployed** (`OPTIONS` & `POST` → `200`, `reqId: 01a2ca2c-5dd9-...`) | `2026-12-31T02:15:59Z` | `2026-12-31T02:15:59Z` | `b38a457f8775...` |
| **`pixel-ingest`** | `86cf1390-d025-4f0c-9386-3eb9448c0508` | `v1` | `ACTIVE` | **Deployed** (`OPTIONS` & `POST` → `200`, `reqId: 01a2ca2c-5ee5-...`) | `2026-12-31T02:16:01Z` | `2026-12-31T02:16:01Z` | `ee0a74938680...` |
| **`firebase-auth-bridge`** | `25eba218-747a-42d1-9d07-54c3eab66796` | `v3` | `ACTIVE` | **Deployed** (`OPTIONS` & `POST` → `200`, `reqId: 01a2ca2c-5ff3-...`) | `2026-12-16T05:36:07Z` | `2026-12-27T14:37:26Z` | `fdbf7ecf2448...` |
| **`payment-checkout`** | `ad7d178d-7902-44c4-9b5d-f4b60bc27193` | `v6` | `ACTIVE` | **Deployed** (`OPTIONS` → `200`, `reqId: 01a2ca2c-60f6-...`) | `2026-12-15T06:41:17Z` | `2026-12-27T15:09:21Z` | `ad4130caff45...` |
| **`payment-webhook`** | `be88ca62-1fee-4f43-a61a-4ceabfcda412` | `v4` | `ACTIVE` | **Deployed** (`OPTIONS` → `200`, `reqId: 01a2ca2c-65a7-...`) | `2026-12-15T06:41:54Z` | `2026-12-27T15:29:56Z` | `c63e37ca960e...` |

---

## 2. Integrated Delivery Test: Targeted vs. Non-Targeted Users & Auto-Stop on Budget Exhaustion

Executed live via `tests/ads-platform/run-prelaunch-verification.mjs` on approved campaign `514a7bc2-a385-48bf-90cc-82cbacc199ae` (`budget_cents = 1212` piasters = `12.12 EGP` / `242,400 micro_usd`, targeting `EG + Cairo + Male + Age 25..40 + Feed`):

1. **Targeted User Served (`PASS`):**
   - Authenticated user `preTarget1` (`country_code: 'EG'`, `city: 'Cairo'`, `gender: 'male'`, `age: 30`, `personalized_ads_consent: true`) called `serve_targeted_ads('feed')` and received the approved ad with cryptographic token `b5723daf-4ea8-4b10-834d-540226e43ed7`.
2. **Non-Targeted Users Excluded (`PASS`):**
   - **Country mismatch (`SA / Riyadh`):** `saudiMatched = false` (`0` ads).
   - **Gender mismatch (`EG / Cairo / female`):** `femaleMatched = false` (`0` ads).
   - **Privacy consent opt-out (`EG / Cairo / male / personalized_ads_consent = false`):** `nonConsentMatched = false` (`0` ads).
   - **Anonymous excluded country (`US / New York`):** `usAnonMatched = false` (`0` ads).
3. **Automatic Stop on Budget Exhaustion (`PASS`):**
   - After `preTarget1` consumed `605` piasters (`121,000 micro_usd`: 1 impression + 1 click), second targeted viewer `preTarget2` consumed 1 impression (`+5` piasters) and 1 click (`+600` piasters) bringing total spend to `1,210` piasters (`242,000 micro_usd` out of `242,400 micro_usd` ceiling).
   - Because remaining budget (`400 micro_usd`) was below the minimum next impression cost (`1,000 micro_usd`), `settle_ad_delivery_event_service` returned `"campaign_exhausted": true` and **automatically transitioned `ad_campaigns`, `ad_sets`, and `ad_creatives` to `status = 'exhausted'`** with zero overspend (`1,210 <= 1,212`).
   - Immediate follow-up `serve_targeted_ads('feed')` calls by both `preTarget1` and `preTarget2` returned **`0` ads** (`servedToT1AfterExhaust = false`, `servedToT2AfterExhaust = false`).
   - *(Also verified in run #1 on a `1,000`-piaster campaign: an event exceeding remaining escrow is rejected with `{"ok": false, "reason": "BUDGET_EXHAUSTED"}` and flips status to `'exhausted'` without charging).*

---

## 3. Single-Charge Impression/Click Deduplication & Wallet Ledger Integrity

1. **Single-Charge Enforcement (`PASS`):**
   - **3 parallel `impression` requests (`Promise.all`)** on token `b5723daf-...`: **1 billed** (`1,000 micro_usd` = `5` piasters), **2 deduplicated** (`IMPRESSION_ALREADY_RECORDED`).
   - **3 parallel `click` requests (`Promise.all`)** on token `b5723daf-...`: **1 billed** (`120,000 micro_usd` = `600` piasters), **2 deduplicated** (`CLICK_ALREADY_RECORDED`).
   - **Same-day repeat click on a newly issued token** by the same user: **not billed** (`{"ok": true, "deduplicated": true, "reason": "DUPLICATE_DAILY_CLICK_NOT_BILLED"}`), leaving campaign metrics at `human_views_count = 1`, `clicks_count = 1`, `spent_cents = 605`.
2. **Wallet Transaction Ledger Conservation (`PASS`):**
   - `ad_wallet_transactions` recorded all 4 lifecycle entries cleanly for the `10,000`-piaster (`100.00 EGP`) test account:
     1. `credit`: `+10,000` → `balance_after = 10,000`, `escrow_after = 0`
     2. `reservation`: `1,212` → `balance_after = 8,788`, `escrow_after = 1,212`
     3. `debit`: `1,210` → `balance_after = 8,788`, `escrow_after = 2`
     4. `release`: `+2` → `balance_after = 8,790`, `escrow_after = 0`
   - Exact conservation check: **`8,790 (wallet) + 1,210 (spent) = 10,000 piasters`** (`0` variance, `0` locked escrow).
   - All synthetic test rows (`qa_*`) were soft-archived/deactivated immediately after verification (`0` active test campaigns, `0` non-founder moderators).

---

## 4. Founder Account & `50` Stars Balance Audit

Queried directly from `public.profiles`, `public.wallet_accounts`, `public.ledger_entries`, `public.ad_accounts`, and `public.ad_wallet_transactions` and matched against `db_snapshot_before.json`:

- **Account Identity:** `@ahmed.elgarhy10` (`id = f8bd25f3-a51a-448a-a332-cfabfc5cb2b9`, `platform_role = super_admin`, `verified = true`, `is_deleted = false`).
- **Balance Value & Type:** **`50` Stars** (`wallet_accounts.stars_balance = 50`, `bucket = 'stars'`) — **Social Collectible Gift Stars** (in-app virtual gifting balance, completely separate from the Advertising Wallet).
- **Exact Source & Provenance:** Ledger entry `d8202b5e-fadd-4ea8-9270-1aa4ffa6b5c8`, `reference_type = 'welcome_bonus'`, `idempotency_key = 'welcome_bonus:f8bd25f3-a51a-448a-a332-cfabfc5cb2b9'`, created on `2026-12-16T08:16:56.430534+00:00` by trigger `on_auth_user_created → public.handle_new_user()` upon initial signup.
- **Zero Impact from Ad Tests:** `wallet_accounts.updated_at` remains `2026-12-16T08:16:56.430534+00:00`, `founder_ledger_entries` count = `1`, founder Ad Account `EGY-AD-59095804` has `ad_balance_cents = 0`, `escrow_reserved_cents = 0`, `0` ad campaigns, and `0` ad wallet transactions.

---

## 5. Git Diff & Production Secret / Test-Data Hygiene

- **Git Working Tree (`D:\ايجي جرام`):** `21` tracked files modified (`+8,138 / -3,689` lines) plus new untracked migrations (`027`..`036`), Edge Functions (`ads-billing`, `ad-event-ingest`, `pixel-ingest`), `public/pixel.js`, `AdsLandingView.tsx`, `TargetedPlacementAdSlot.tsx`, `adDeliveryService.ts`, docs, and `tests/`.
- **Secret & Test-Data Scan (`PASS`):**
  - Scanned `src/`, `public/`, `supabase/`, `index.html`, `vite.config.ts`, and compiled `dist/` bundle: **`0` private secrets** (`service_role`, `sbp_`, `PAYMOB_SECRET_KEY`, `PAYMOB_HMAC_SECRET`, `KASHIER_API_KEY`, `PAYPAL_CLIENT_SECRET`) and **`0` synthetic test accounts/emails** (`qa_*`, `egygram-qa`, `egygram-prelaunch`) exist in production source or `dist/`.
  - `.gitignore` excludes `.env`, `*.local`, `dist`, and `.egygram-studio/` (where local backups and QA artifacts reside).

---

## 6. `/ads`, `/ads/manager`, and `adsmanager.egygram.com` Verification

- **Routes & Pre-Rendered Output (`PASS`):**
  - `egygram.com/ads` (`dist/ads/index.html`): Indexable (`index, follow`) bilingual marketing gateway (`AdsLandingView.tsx`) with canonical `https://egygram.com/ads`.
  - `egygram.com/ads/manager` (`dist/ads/manager/index.html`): Authenticated advertiser workspace (`AdsManagerView.tsx`) with `noindex, nofollow` and canonical `https://adsmanager.egygram.com/`.
  - Subdomain detection (`isAdsManagerDedicatedHost` in `src/lib/seo.ts` lines 203–226 & `src/App.tsx` line 3710) automatically mounts `AdsManagerView` at `/` when accessed via `adsmanager.egygram.com`, and `ads-billing` whitelists `https://adsmanager.egygram.com` in `sanitizeReturnUrl`.
- **Live DNS Check (`Expected Pre-Launch State`):**
  - `egygram.com` resolves live via Cloudflare (`172.67.193.170`, `104.21.12.48`).
  - `adsmanager.egygram.com` currently returns `NXDOMAIN` (`DNS name does not exist`) because live DNS changes were intentionally not executed without owner approval.

---

## 7. Live Payment Lock Without Real Paymob Credentials

- **`GET /functions/v1/ads-billing?action=config` (`PASS`):** Live response returns `"paymobConfigured": false`, `visa_mastercard.liveReady = false`, `fawry.liveReady = false`, `sandbox.liveReady = true`.
- **`POST /functions/v1/ads-billing?action=create_intent` (`PASS`):** Attempting `paymentMethod: "visa_mastercard"` or `paymentMethod: "fawry"` (`allowSandboxFallback: false`) returns **HTTP `503`** with `"code": "PAYMOB_CREDENTIALS_MISSING"` and persists **`0`** rows in `ad_payment_intents`.
- **`POST /functions/v1/ads-billing?action=webhook` (`PASS`):** Rejects all webhook calls with **HTTP `503`** until `PAYMOB_HMAC_SECRET` is configured.

---

## 8. Remaining Blockers Before Public Production Launch

No code or database defects remain. Only external owner-controlled actions remain before public advertiser launch:

1. **Paymob Live Secrets (`External Credentials`):** Set `PAYMOB_SECRET_KEY`, `PAYMOB_PUBLIC_KEY`, `PAYMOB_HMAC_SECRET`, `PAYMOB_INTEGRATION_ID_CARD`, and `PAYMOB_INTEGRATION_ID_FAWRY` in Supabase Edge Functions Secrets, and register `https://sfuqwgaholbywnbhfggv.supabase.co/functions/v1/ads-billing?action=webhook` in Paymob Dashboard.
2. **Subdomain DNS & OAuth Whitelists (`External Infrastructure`):** Add Cloudflare proxied `CNAME` for `adsmanager.egygram.com` and whitelist it in Firebase Auth Authorized Domains and Supabase Auth Redirect URLs (per `docs/ADSMANAGER_DNS_SSL_SETUP.md`).
3. **Web Release Push & Deploy (`Owner Approval`):** Commit, `git push`, and deploy the verified `dist/` build from `D:\ايجي جرام` so `/ads`, `/ads/manager`, and `/pixel.js` go live on `egygram.com` and `adsmanager.egygram.com`.
