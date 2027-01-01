# EGYGRAM ADS MANAGER — BILLING RECONCILIATION AUDIT REPORT

**Audit Date:** `2026-12-31T03:56:00Z` (`05:56+02:00 Cairo`)  
**Workspace:** `D:\ايجي جرام` (`main` branch — no production financial records modified, no migrations deployed, no `git push`, no real payments enabled)  
**Database Audited:** Supabase PostgreSQL 17 (`sfuqwgaholbywnbhfggv`)

---

## Executive Verdict: Why `debit` Was `1,210` Piasters Instead of `605` Piasters

1. **No event was double-charged (`605 × 2 = 1,210` across TWO distinct viewers on the same campaign):**
   - A full row-level trace of campaign `514a7bc2-a385-48bf-90cc-82cbacc199ae` (`ad_account_id = d55b146b-bd20-488b-8803-c73b9947ec60`, `EGY-AD-21422933`) proved that the campaign served and billed **2 unique impressions (`2 × 5 = 10` piasters) + 2 unique clicks (`2 × 600 = 1,200` piasters) = `1,210` EGP piasters (`242,000 micro_usd`)** across **two distinct targeted users** (`@qa_pret1_0jb10` on mobile and `@qa_pret2_0jb10` on desktop).
   - **Source of the apparent discrepancy in `EGYGRAM_ADS_MANAGER_PRELAUNCH_REPORT.md`:** Section 3.1 of the prelaunch summary quoted the single-charge deduplication subtotal after **Viewer #1 alone** (`1 impression [5] + 1 click [600] = 605 piasters`), while Section 2.3 subsequently used **Viewer #2 on that same campaign** (`+1 impression [5] + 1 click [600] = +605 piasters`) to drive the `1,212`-piaster escrow to `status = 'exhausted'`. Section 3.2 then printed the campaign's final settlement ledger (`debit = 1,210`, `release = 2`) without re-stating that Viewer #2's `605` piasters were included in that total.
2. **Real Secondary Accounting Defects Uncovered During Deep Code Audit (Fixed Locally Only):**
   - While advertiser wallet/escrow debits (`605` for 1 viewer, `1,210` for 2 viewers) are mathematically exact to the piaster, our audit of Tasks 3 & 4 uncovered **five real accounting/ledger precision issues** in internal treasury and secondary ledger tables (detailed in Section 3 & fixed locally in `supabase/migrations/037_ads_billing_reconciliation_ledger_and_treasury_fix.sql` and `src/services/adsManagerService.ts` without deploying).

---

## 1. Complete Event-to-Ledger Trace of Campaign `514a7bc2-a385-48bf-90cc-82cbacc199ae`

**Configured Platform Pricing (`platform_pricing_config` & `platform_settings`):**
- `base_cpm_micro_usd = 1,000,000` (`$1.00` CPM → **`1,000 micro_usd` = `$0.001` per impression**).
- `cpc_micro_usd = 120,000` (**`120,000 micro_usd` = `$0.12` per click**).
- `usd_to_egp_rate = 50` (`1 USD = 50 EGP = 5,000 EGP piasters`, so `1 EGP piaster = 200 micro_usd`):
  - **1 Impression** = `ceil(1,000 × 50 / 10,000)` = **`5` EGP piasters**.
  - **1 Click** = `ceil(120,000 × 50 / 10,000)` = **`600` EGP piasters** (`6.00 EGP`).

### Chronological Database Trace (`ad_account_id = d55b146b-bd20-488b-8803-c73b9947ec60`)

| Step / Timestamp (`UTC`) | Table & Row ID | Originating DB Operation | Viewer / Actor | `micro_usd` | `EGP` Piasters | Post-Op Account State (`bal` / `escrow`) |
| :--- | :--- | :--- | :--- | ---: | ---: | :--- |
| **1.** `03:40:06.990467Z` | `ad_wallet_transactions` `3a6922fa-...` (`credit`) + `ledger_entries` `95579b26-...` | `settle_ad_payment_intent_service` (`intent: 44c44269-...`) | `@qa_preadv_0jb10` | `+2,000,000` | **`+10,000`** | `bal = 10,000` / `esc = 0` |
| **2.** `03:40:07.390485Z` | `ad_wallet_transactions` `6b88135f-...` (`reservation`) + `ledger_entries` `f61ef9c8-...` | `upsert_ad_campaign_hierarchy` (`submitForReview: true`) | `@qa_preadv_0jb10` | `242,400` | **`1,212`** | `bal = 8,788` / `esc = 1,212` |
| **3.** `03:40:08.238197Z` | `ad_delivery_tokens` `b5723daf-4ea8-...` | `serve_targeted_ads('feed', 'mobile')` | **Viewer #1** `@qa_pret1_0jb10` | `0` *(token issued)* | `0` | `camp.spent = 0` |
| **4.** `03:40:10.068615Z` | `ad_impression_log` `0b9a1459-4a62-...` (`dwell_ms = 1830`) + `ledger_entries` `6c75b44f-...` (`viewer_usd: +50`) | `settle_ad_delivery_event_service` (`impression`, 2 parallel replays deduplicated) | **Viewer #1** `@qa_pret1_0jb10` | **`1,000`** | **`5`** | `camp.spent = 5` (`views = 1`) |
| **5.** `03:40:10.373171Z` | `ad_click_log` `ddc63b77-514b-...` (`window = 2026-12-31`) + `ledger_entries` `b8c86ffc-...` (`viewer_usd: +6000`) | `settle_ad_delivery_event_service` (`click`, 2 parallel replays deduplicated) | **Viewer #1** `@qa_pret1_0jb10` | **`120,000`** | **`600`** | `camp.spent = 605` (`clicks = 1`) |
| **6.** `03:40:11.161261Z` | `ad_delivery_tokens` `eec77a7c-58b9-...` (`DUPLICATE_DAILY_CLICK`) | `settle_ad_delivery_event_service` (`click` on 2nd token by Viewer #1 — **not billed**) | **Viewer #1** `@qa_pret1_0jb10` | **`0`** | **`0`** | `camp.spent = 605` *(unchanged)* |
| **7.** `03:40:11.409606Z` | `ad_delivery_tokens` `50be83f4-f91a-...` | `serve_targeted_ads('feed', 'desktop')` | **Viewer #2** `@qa_pret2_0jb10` | `0` *(token issued)* | `0` | `camp.spent = 605` |
| **8.** `03:40:12.985283Z` | `ad_impression_log` `326288ad-580c-...` (`dwell_ms = 1575`) + `ledger_entries` `1fa339c6-...` (`viewer_usd: +50`) | `settle_ad_delivery_event_service` (`impression`) | **Viewer #2** `@qa_pret2_0jb10` | **`1,000`** | **`5`** | `camp.spent = 610` (`views = 2`) |
| **9.** `03:40:13.175660Z` | `ad_click_log` `98afca45-b014-...` (`window = 2026-12-31`) + `ledger_entries` `2f51e0a7-...` (`viewer_usd: +6000`) | `settle_ad_delivery_event_service` (`click` → triggers `status = 'exhausted'`) | **Viewer #2** `@qa_pret2_0jb10` | **`120,000`** | **`600`** | **`camp.spent = 1,210`** (`clicks = 2`) |
| **10a.** `03:40:14.036225Z` | `ad_wallet_transactions` `8c651671-...` (`debit`) | `stop_campaign_and_refund_escrow` (aggregates consumed escrow) | `@qa_preadv_0jb10` | `242,000` | **`-1,210` *(from escrow)*** | `bal = 8,788` / `esc = 2` |
| **10b.** `03:40:14.036225Z` | `ad_wallet_transactions` `51e5e357-...` (`release`) + `ledger_entries` `bd5243e8-...` | `stop_campaign_and_refund_escrow` (refunds unspent escrow) | `@qa_preadv_0jb10` | `400` | **`+2` *(to balance)*** | **`bal = 8,790` / `esc = 0`** |

**Reconciliation Proof on `514a7bc2-a385-48bf-90cc-82cbacc199ae`:**
- `ad_campaigns` row: `human_views_count = 2`, `reach_count = 2`, `clicks_count = 2`, `spent_micro_usd = 242,000`, `spent_cents = 1,210`.
- `ad_daily_metrics`: 2 segmented rows (`mobile`: `1 imp, 1 click, 121,000 micro_usd` + `desktop`: `1 imp, 1 click, 121,000 micro_usd`) = `242,000 micro_usd` (`1,210` piasters).
- `ad_accounts`: `10,000 (initial) - 1,212 (reserved) + 2 (released) = 8,790` piasters (`8,790 + 1,210 = 10,000`).

---

## 2. Deep Audit of Pricing, FX Conversion, Aggregation & Revenue Accounting (Tasks 3 & 4)

Every internal calculation path was audited for hidden defects:

| Check Area | Audit Result | Detailed Technical Finding |
| :--- | :---: | :--- |
| **Duplicate Internal Event Settlement** | **Clean (`0` duplicates)** | `SELECT ... FOR UPDATE` on `ad_delivery_tokens` checks `impression_at IS NOT NULL` / `click_at IS NOT NULL` + `UNIQUE(token_id)` on `ad_impression_log` and `ad_click_log` + `click_window_key` daily per-viewer click cap. |
| **FX Conversion (`micro_usd` ↔ `EGP` piasters)** | **Clean** | `1 USD = 1,000,000 micro_usd`. At `FX = 50 EGP/USD`, `native_piasters = ceil(spent_micro_usd × 50 / 10,000) = ceil(spent_micro_usd / 200)`. `1,000 micro_usd → 5 piasters`; `120,000 micro_usd → 600 piasters`; `242,000 micro_usd → 1,210 piasters`. |
| **Transaction Aggregation on Stop** | **Clean Amount, Tie-Order Issue Found** | `stop_campaign_and_refund_escrow` aggregates all event charges into a single terminal `debit` row (`v_spent_from_escrow`) and `release` row (`v_refund_cents`). However, both rows shared `created_at = now()`, causing non-deterministic display order between `debit` and `release` when sorted by `created_at` alone (**Defect #1**). |
| **Pricing Multiplication / `cpm_cents` Coupling** | **Latent Risk Found** | `serve_targeted_ads` computed `coalesce(nullif(c.cpm_cents, 0) * 10000, v_cfg.base_cpm_micro_usd) / 1000.0`, while `upsert_ad_campaign_hierarchy` set `cpm_cents = greatest(100, base_cpm_micro_usd / 10000)` (`100` USD cents = `$1.00`). At default `$1.00` CPM it produces the exact `1,000 micro_usd`, **but** if `base_cpm_micro_usd` were ever lowered below `$1.00` (clamped to `100`) or if `cpm_cents` were ever set in EGP piasters, impression price would multiply (**Defect #2**). |
| **Platform Treasury Sub-Cent Truncation** | **Real Bug Found** | `settle_ad_delivery_event_service` updated `platform_treasury.platform_revenue_cents = platform_revenue_cents + floor(v_platform_micro / 10000.0)::bigint` per event without a `platform_revenue_micro_usd` column. Every impression's `950 micro_usd` platform share truncated to `floor(0.095) = 0` (`100%` loss in treasury counter), and every click's `114,000 micro_usd` truncated to `11` USD cents instead of `11.4` USD cents (`4,000 micro_usd` / `3.51%` lost per click) (**Defect #3**). |
| **Global `public.ledger_entries` Mirroring** | **Incomplete Mirroring Found** | While `ad_wallet_transactions` recorded all 4 stages (`credit`, `reservation`, `debit`, `release`), `public.ledger_entries` recorded `+credit` (`advertiser_credit`), `+hold` (`ad_escrow`), and `-release` (`ad_escrow`), omitting `-hold`/`+release` on `advertiser_credit` and `-debit` on `ad_escrow` (**Defect #4**). |
| **Terminal Stop Status & Resubmission Guard** | **Hardening Needed** | `stop_campaign_and_refund_escrow` accepted `'paused'` (allowing a `0`-escrow refunded campaign to sit in `'paused'`), and `upsert_ad_campaign_hierarchy` lacked an explicit guard rejecting edits on terminal `completed`/`archived`/`exhausted` campaigns (**Defect #5**). |
| **Viewer & Creator Revenue Share** | **Verified** | Non-self viewers accurately accumulate `viewer_micro_usd` (`5%` = `50 micro_usd` per impression, `6,000 micro_usd` per click) in `wallet_accounts` + `ledger_entries` (`bucket = 'viewer_usd'`). General feed/explore placements have no single host creator (`v_creator_micro = 0`, `95%` platform + `5%` viewer). |

---

## 3. Isolated Synthetic Verification Test Results (`runUid = 3ad439`, Tasks 5, 6 & 7)

Executed via `tests/ads-platform/run-billing-reconciliation-audit.mjs` against the unmodified live system using brand-new isolated IDs (`ad_account_id = 3d6cf9cb-...`, `@qa_rcadv_3ad439`, `@qa_rcv1_3ad439`, `@qa_rcv2_3ad439`):

1. **4-Way Concurrent Top-Up Settlement (`PASS`):**
   - 4 simultaneous `sandbox_settle` requests on `10,000` piasters (`100.00 EGP`) credited `ad_balance_cents = 10,000` **once only**.
2. **Campaign A (`c07a1dd0-8a59-4cb4-aa0e-d33face46ac5`) — Single Unique Viewer (`PASS`):**
   - Escrowed `1,000` piasters (`10.00 EGP` → `ad_balance_cents = 9,000`, `escrow_reserved_cents = 1,000`).
   - **5 concurrent `impression` requests** by `@qa_rcv1_3ad439` → **1 billed (`1,000 micro_usd` = `5` piasters)**, **4 deduplicated** (`0` piasters).
   - **5 concurrent `click` requests** by `@qa_rcv1_3ad439` → **1 billed (`120,000 micro_usd` = `600` piasters)**, **4 deduplicated** (`0` piasters).
   - **3 concurrent `stop_campaign_and_refund_escrow` calls** → **1 `debit` row of `605` piasters** (`5 + 600 = 605`), **1 `release` row of `395` piasters** (`1,000 - 605 = 395`), **`ad_balance_cents = 9,395`**, **`escrow_reserved_cents = 0`** (`human_views_count = 1`, `clicks_count = 1`).
3. **Campaign B (`3f097d3a-8c8e-4bf8-8d34-8b64ba490991`) — Two Distinct Viewers (`PASS`):**
   - Escrowed `1,212` piasters from `9,395` (`ad_balance_cents = 8,183`, `escrow_reserved_cents = 1,212`).
   - Viewer #1 (`@qa_rcv1_3ad439`): 1 impression (`5`) + 1 click (`600`) = `605` piasters.
   - Viewer #2 (`@qa_rcv2_3ad439`): 1 impression (`5`) + 1 click (`600`) = `605` piasters → triggered `campaign_exhausted = true`.
   - Stopped & settled → **1 `debit` row of `1,210` piasters (`2 × 605`)**, **1 `release` row of `2` piasters**, **`ad_balance_cents = 8,185`**, **`escrow_reserved_cents = 0`** (`human_views_count = 2`, `reach_count = 2`, `clicks_count = 2`).
   - **Account-Wide Conservation:** `8,185 (final balance) + 605 (Campaign A) + 1,210 (Campaign B) = 10,000 piasters` (`0` piaster discrepancy).

---

## 4. Local Code Fixes Implemented (Pending Owner Approval to Deploy)

Per audit constraints (*"If a code fix is necessary, implement it locally and report the exact changes. Do not deploy, push, or enable real payments"*), the following local fixes were implemented and verified with `npm run lint` (`0` errors, `0` warnings) and `npx tsc -b` (`0` errors):

1. **`supabase/migrations/037_ads_billing_reconciliation_ledger_and_treasury_fix.sql`** *(new, local only — not applied to production)*:
   - Adds `platform_revenue_micro_usd bigint not null default 0` to `public.platform_treasury` and updates `settle_ad_delivery_event_service` to accumulate exact `v_platform_micro` without sub-cent `floor()` loss.
   - Updates `serve_targeted_ads` to compute impression pricing directly from `platform_pricing_config.base_cpm_micro_usd / 1000.0` instead of `c.cpm_cents * 10000`.
   - Updates `stop_campaign_and_refund_escrow` to restrict `p_target_status` to terminal states `('completed', 'archived')`, use deterministic idempotency keys (`escrow_final_debit:<campaign_id>`, `escrow_final_release:<campaign_id>`), assign monotonic timestamps (`debit` `<` `release`), and write balanced double-entry rows into `public.ledger_entries` (`ad_escrow` and `advertiser_credit`).
   - Updates `upsert_ad_campaign_hierarchy` to reject edits to terminal campaigns (`TERMINAL_CAMPAIGN_CREATE_NEW_FLIGHT`) and record matching `-v_delta_escrow` on `ledger_entries` (`bucket = 'advertiser_credit'`).
2. **`src/services/adsManagerService.ts`** *(lines 984–997, local only)*:
   - Added deterministic transaction-stage tie-breaker (`release > refund > debit > reservation > credit`) when `ad_wallet_transactions.created_at` timestamps are equal within the same database transaction.
3. **`tests/ads-platform/run-billing-reconciliation-audit.mjs`** *(new)*:
   - Reproducible single-viewer (`605` piasters) vs. two-viewer (`1,210` piasters) + concurrency idempotency audit script.
