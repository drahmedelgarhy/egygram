# Egygram (`إيجي غرام`) — Engineering, Brand & Security Rules (`AGENTS.md`)

> Automatically loaded by **Antigravity Desktop** when opening the `egygram/` workspace. Treat this document as the single source of truth for design invariants, confidentiality rules, live `v7` architecture, and the final **`v8` Production Launch Checklist**.

## 1. Project Identity & Live Cloud Infrastructure (`v7`)
- **Platform Name:** `Egygram` / `إيجي غرام`
- **GitHub Repository:** `https://github.com/drahmedelgarhy/egygram` (branch `main` at `v7` commit `fc8cb5c`)
- **Current Preview URL (GitHub Pages):** `https://drahmedelgarhy.github.io/egygram/`
- **Supabase Cloud Project:** `sfuqwgaholbywnbhfggv` (PostgreSQL 17, `eu-central-1`, `33/33` RLS-protected tables)
- **Firebase Auth Project:** `egygram-78eab` (Email/Password, Google Sign-In, Phone OTP → bridged to Supabase via `supabase/functions/firebase-auth-bridge`)
- **Founder Email:** `ahmed.elgarhy10@gmail.com`
- **Tech Stack:** React `19.3.1`, TypeScript `~7.0.2` (`verbatimModuleSyntax: true`), Vite `8.4.x`, `@supabase/supabase-js` `^2.120.0`, `firebase` `^13.5.1`, Vanilla CSS design system, `oxlint` (`0` warnings / `0` errors).

---

## 2. Locked Official Brand & `v7` UI Invariants (DO NOT REGRESS)
1. **Official Pyramid Icon & Calm Matte Dark Wordmark (`src/components/BrandLogo.tsx`):**
   - App Icon (`الموشور الضوئي العائم`): `src/assets/brand/pyramid-icon.jpg`
   - Wordmark (`egygram` continuous-wave lettering): `src/assets/brand/wordmark-light.png` (Light Mode) rendered with calm matte invert filter (`brightness(0) invert(0.95)`) in Dark Mode so it stays ultra-refined over OLED `#000000`/`#121212`.
   - Never revert to generic fonts, hand-coded SVG stick-letters, or AI purple gradients.
2. **Global Monochrome UI & Typography (`src/styles/tokens.css`):**
   - Light Mode: `--bg-page: #FAFAFA`, `--bg-surface: #FFFFFF`, `--bg-elevated: #F0F2F5`, hairlines `#DBDBDB`.
   - Dark Mode (True OLED): `--bg-page: #000000`, `--bg-surface: #121212`, `--bg-elevated: #1E1E1E`, hairlines `#262626`.
   - **Theme toggle lives ONLY inside Settings** (never re-add a public studio/theme bar on production builds; studio bar only renders when `VITE_SHOW_DEVICE_SIM === 'true'` or `?studio=1`).
   - **Native Meta/Threads Typography Stack:** `'Segoe UI', system-ui, -apple-system, BlinkMacSystemFont, 'Noto Sans Arabic', Roboto, Helvetica, Arial, sans-serif`, `15px` post body (`1.4667` line-height), Regular (`400`) default → Bold (`700`) active/selected emphasis, `.tabular-nums` for counters.
   - Zero AI clichés / zero purple UI / crisp SVG icons in `src/components/Icons.tsx`.
3. **Strict Confidentiality of Internal AdTech / Anti-Bot Mechanics:**
   - **NEVER expose "Anti-Bot" copy or public ad-earnings/CPM split percentages inside public user Feed/Explore/Reels/Marketing screens.** The confidential micro-economy (`5%` CPM engine & creator/viewer accounting) is enforced strictly server-side and viewed exclusively by admins inside `#/admin` (`AdminDashboardView.tsx`) and authenticated owner views.
4. **RTL & BiDi Safety:**
   - Root runs `dir="rtl" lang="ar"`. Isolate all LTR tokens (`@handle`, URLs, domains, `$14.80`, `+$0.05`) inside `<span dir="ltr" style={{ unicodeBidi: 'isolate' }}>`.
   - Keep `overflow-x: clip` (never `overflow-x: hidden`) on `html, body` so `position: sticky` works reliably.
5. **Security & Code Hygiene:**
   - Always use `import type` (`verbatimModuleSyntax`). Never call `setState` synchronously inside `useEffect`.
   - Never leak `service_role` keys or payment secrets to client code. All financial & role mutations happen through `SECURITY DEFINER` RPCs / Edge Functions with strict `auth.uid()` checks and `SET search_path = public`.
   - Sanitize external URLs via `src/lib/security.ts` (`sanitizeExternalUrl`). Never cache `supabase.co` or financial requests inside `public/sw.js`.
   - Always read `docs/SECURITY_AUDIT_REPORT.md` before changing any migration, RLS policy, or Edge Function.

---

## 3. Complete `v7` File Map (Already Built & Deployed)
- **Database (`supabase/migrations/001` → `017`):**
  - `001`–`003`: Core profiles, pages, page_members, follows, storage buckets, RLS hardening.
  - `004`–`005`: Posts, stories (24h), reels, nested comments, ranked feed RPC.
  - `006`–`007`: Realtime threads, topics, broadcast channels, atomic Star unlocks.
  - `008`–`009`: Double-entry financial ledger, AdTech campaigns, PayPal/Kashier orders, gifts, KYC payouts.
  - `010`–`012`: Admin Console v2 RPCs, IDOR hardening, field-protection triggers, treasury lock, `anon` execution revocations.
  - `013`: `v3` profile cover/social redesign, smart ads, leads, confidential `5%` CPM micro-economy & `platform_settings`.
  - `014`: `v4` retention super-features (carousel, polls, repost/quote, read mode, collections, 24h notes, streaks/badges, page shops, weekly challenges).
  - `015`–`016`: `v5`/`v6` 16 studio-grade native multi-frame 3D animated APNG gifts (`5–1000 ★`).
  - `017`: `v7` hybrid Telegram/IG channels with direct links & settings + privacy-first People Nearby radar (`100m/500m/1km`).
- **Edge Functions (`supabase/functions/`):**
  - `firebase-auth-bridge/index.ts` (verifies Firebase ID token → provisions/signs in Supabase session)
  - `payment-checkout/index.ts` (PayPal USD & Kashier EGP order creation, rate limit, return-URL whitelist)
  - `payment-webhook/index.ts` (PayPal capture verification + Kashier timing-safe `HMAC-SHA256` signature check)
- **Frontend (`src/`):**
  - `App.tsx`, `lib/supabase.ts`, `lib/firebase.ts`, `lib/security.ts`, `types/database.ts`, `types/social.ts`
  - `services/`: `adminService.ts`, `authService.ts`, `chatService.ts`, `contentService.ts`, `financeService.ts`, `firebaseAuthService.ts`, `identityService.ts`, `nearbyService.ts`, `retentionService.ts`, `storageService.ts`
  - `components/`: `AdminDashboardView.tsx` (10-module `/admin`), `AdsManagerView.tsx` (6-goal smart ads), `AuthScreen.tsx`, `BrandIdentityModal.tsx`, `BrandLogo.tsx`, `ChannelSettingsDrawer.tsx`, `CreateModal.tsx`, `ExploreView.tsx`, `FeedView.tsx`, `Gift3DVisual.tsx`, `GiftBurstOverlay.tsx`, `GiftModal.tsx`, `Icons.tsx`, `MessagesView.tsx`, `NearbyRadarView.tsx`, `NotificationsView.tsx`, `ProfileView.tsx`, `ReelsView.tsx`, `SettingsView.tsx`, `StoryViewerModal.tsx`, `WalletAdsView.tsx`
- **Gifts (`public/gifts/*.png`):** 16 animated 3D APNG gifts (`~13.5 MB` total — optimize & lazy-load before launch!).
- **CI/CD & Hosting:** `.github/workflows/ci-deploy.yml`, `vite.config.ts` (production CSP injection + vendor chunk splitting), `public/manifest.webmanifest`, `public/sw.js`, `firebase.json`, `.firebaserc`, `firestore.rules`.

---

## 4. Remaining Work Before Public Launch
See **`docs/PRODUCTION_LAUNCH_CHECKLIST.md`** for the complete step-by-step `v8` launch plan:
1. Legal & compliance pages (`/privacy`, `/terms`, `/refund-policy`, `/contact`) + permanent `delete_my_account` RPC & UI in `SettingsView.tsx`.
2. Production Clean Mode (stop injecting `INITIAL_*` mock fallback rows into live authenticated feeds unless `?demo=1`).
3. Mobile performance optimization (compress/lazy-load the `13.5 MB` `public/gifts/*.png` APNGs) + dynamic `usd_to_egp_rate` in `payment-checkout`.
4. Custom domain cutover (`public/CNAME`, `base: '/'`, `ALLOWED_RETURN_ORIGINS`, Firebase `Authorized Domains`, Supabase `Site URL` & `Redirect URLs`, Cloudflare WAF/SSL).
5. Live payment gateway activation (`PAYPAL_*` Live + `KASHIER_*` Live + webhook registration).
6. Operational hardening (Custom SMTP via Resend/SES, Firebase SMS budget/region cap, Supabase `Pro` upgrade + Cloudflare R2/CDN for Reels, Founder Super Admin bootstrap at `#/admin`).

Always run `npm run lint && npm run build` before committing changes.
