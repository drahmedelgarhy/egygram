# Egygram (`إيجي غرام`) — Production Launch Checklist (`v7 → v8 Public Launch`)

The **`v7` (`fc8cb5c`)** codebase already contains all core product features, `17` PostgreSQL migrations (`33/33` RLS tables), `3` Edge Functions, Firebase Auth Bridge, hybrid Telegram/IG channels, People Nearby radar, 16 animated 3D APNG gifts, 6-goal Smart Ads Manager, and the 10-module `/admin` console.

Only the **code polish & live operations** items below remain before opening Egygram to real public traffic.

---

## Part A: Remaining Code Tasks (Build First in Antigravity Desktop)

### 1. Legal Pages & Permanent Account Deletion (Required by PayPal, Kashier, Google OAuth & App Stores)
- Create clean monochrome RTL/EN legal views reachable via hash routes & footer links in `AuthScreen.tsx` and `SettingsView.tsx`:
  - `#/privacy` — **سياسة الخصوصية / Privacy Policy** (covering Firebase Auth, Google Sign-In, optional coarse People Nearby location, and payment metadata).
  - `#/terms` — **شروط الاستخدام والمحتوى / Terms of Service**.
  - `#/refund-policy` — **سياسة شحن النجوم والاسترجاع / Stars & Ad Credit Refund Policy**.
  - `#/contact` — **تواصل معنا والدعم الفني / Support**.
- Add migration **`supabase/migrations/018_v8_account_deletion_and_fx_rate.sql`**:
  - Add `usd_to_egp_rate numeric not null default 50` column to `public.platform_settings` (editable by Super Admin in `#/admin`).
  - Add `delete_my_account()` `SECURITY DEFINER` RPC (restricted to `authenticated`, revoked from `anon`/`public`) that soft-deletes/anonymizes the caller's `profiles`, clears `nearby_presence`, deletes owned sessions/tokens via Edge Function (`auth.admin.deleteUser`), and preserves immutable `ledger_entries` for financial audit compliance.
  - Add a confirmation modal button **"حذف الحساب وبياناتي نهائياً"** inside `SettingsView.tsx`.

### 2. Production Clean State (`src/App.tsx`)
- Currently `src/App.tsx` merges fallback `INITIAL_POSTS` / `INITIAL_*` mock entries when cloud data is sparse (`line ~438` and initial states).
- Gate **all** mock seed fallbacks behind `const isDemoMode = !isSupabaseConfigured || new URLSearchParams(window.location.search).get('demo') === '1';`.
- In live production (`isSupabaseConfigured && !isDemoMode`), render clean loading skeletons and crisp Arabic/English empty/onboarding states (plus optional `5–10` real curated official launch Pages/Channels created in Supabase).

### 3. Dynamic FX Rate & Edge Function Hardening (`supabase/functions/payment-checkout/index.ts`)
- Replace hardcoded `egpPiasters: usdCents * 50` (`line ~163`) and static `AUTHORITATIVE_PACKS` EGP prices by reading `usd_to_egp_rate` from `public.platform_settings` on the server via `adminClient`.
- Update `DEFAULT_RETURN_URL` and `sanitizeReturnUrl()` to include your new official custom domain alongside `ALLOWED_RETURN_ORIGINS` (from Supabase secrets).
- Redeploy updated Edge Functions via Supabase CLI:
  - `supabase functions deploy payment-checkout`
  - `supabase functions deploy payment-webhook`
  - `supabase functions deploy firebase-auth-bridge`

### 4. Mobile Performance — Lazy-Load & Optimize 3D Animated Gifts (`public/gifts/*.png`)
- The `16` native multi-frame APNG files in `public/gifts/*.png` currently total `~13.5 MB`.
- Actions:
  - Keep `GiftModal` / `GiftBurstOverlay` loading gift images strictly on demand (`loading="lazy" decoding="async"`), never preloading all 16 APNGs on initial Feed load.
  - Consider optimizing frames/palettes or converting to animated WebP (`~70%` smaller) with PNG fallback while keeping sharp 3D quality.
  - Re-verify `npm run lint && npm run build` and audit Network payload on a simulated mobile 4G connection.
  - Bump cache version inside `public/sw.js` after any asset changes.

### 5. Pre-Launch End-to-End QA Matrix
- Test on **Real Cloud Supabase + Firebase** (not local mock):
  - Email Sign-Up, Google Sign-In, Phone OTP → confirm `firebase-auth-bridge` issues valid Supabase session and `profiles` row exists.
  - Create Page → publish photo/text/poll/carousel post → upload 9:16 Reel → publish 24h Story → check persistence after full hard refresh.
  - Realtime DMs, Group Topics, Broadcast Channel link & settings drawer, and People Nearby radar (`100m/500m/1km` opt-in).
  - Sandbox PayPal & Kashier test purchase → confirm `payment-webhook` verifies signature & credits Stars atomically once (idempotent replay rejected!).
  - Founder Admin Login at `#/admin` → verify all 10 modules load real metrics, approve/pause ad campaign, toggle maintenance banner.
  - Clean `git status`, `0` lint warnings, `0` TS errors, `0` browser console errors, `npm audit --omit=dev` clean.

---

## Part B: Live Operations & Infrastructure Cutover (Founder + Guided Setup)

1. **Custom Domain + Cloudflare WAF/SSL:**
   - Register domain (e.g., `egygram.com` or `egygram.app`) and proxy DNS through **Cloudflare** (Full Strict SSL + WAF + DDoS + Rate Limiting).
   - Add `public/CNAME` and change `base: './'` → `base: '/'` in `vite.config.ts` (update `manifest.webmanifest` / `sw.js` paths if serving from root domain).
   - Whitelist the new domain in:
     1. `Firebase Console → Authentication → Settings → Authorized domains` + `firebase.json`.
     2. `Supabase Dashboard → Authentication → URL Configuration` (`Site URL` + `Redirect URLs`).
     3. `Supabase Edge Functions Secrets → ALLOWED_RETURN_ORIGINS`.
     4. `vite.config.ts` (`PRODUCTION_CSP` if hosting media on a custom CDN domain).
2. **Live Payment Gateways (`PayPal Live + Kashier Live`):**
   - Set Secrets in `Supabase Dashboard → Edge Functions → Secrets`:
     - `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_ENV=live`
     - `KASHIER_MERCHANT_ID`, `KASHIER_API_KEY`, `KASHIER_MODE=live`
     - `ALLOWED_RETURN_ORIGINS=https://your-domain.com,https://drahmedelgarhy.github.io`
   - Configure live Webhook URLs pointing to `https://sfuqwgaholbywnbhfggv.supabase.co/functions/v1/payment-webhook?provider=kashier` (and PayPal capture return).
3. **Custom SMTP & SMS Abuse Protection:**
   - Connect **Resend** or **AWS SES** (`noreply@your-domain.com`) inside `Supabase → Auth → SMTP Settings` so OTP/recovery emails avoid Spam and bypass default free hourly rate limits.
   - Lock **Firebase Phone Auth** SMS Regions to Egypt + target launch countries and set a daily budget alert in Google Cloud Billing to prevent SMS Pumping fraud.
4. **Hosting Scale (`Supabase Pro` + `Cloudflare R2`):**
   - Upgrade Supabase project `sfuqwgaholbywnbhfggv` to **Pro (\$25/month)** to disable 7-day auto-pause and enable automated daily backups.
   - Prepare Cloudflare R2 / Stream bucket for high-volume Reels video egress (`Zero Egress Fees`) once media volume grows past `100 GB/month`.
5. **Founder Super Admin Bootstrap & Data Cleanliness:**
   - Sign in as `ahmed.elgarhy10@gmail.com` → open `#/admin` → activate **"Super Admin"** (one-time DB lock; verify `anon`/other users cannot call `admin_*` RPCs).
   - Remove any internal QA/test rows before announcing public launch.

---

## Part C: Post-Launch Growth Roadmap (`v8.1+`, Non-Blocking for Web Launch)
1. **Push Notifications (`Firebase Cloud Messaging`):** Background alerts for DMs, mentions, gifts, and channel posts.
2. **Mobile App Stores (`Capacitor`):** Wrap the live PWA as Android (`AAB`/`APK`) and iOS (`App Store`) builds using the existing brand assets.
3. **Observability & Automated Moderation:** Add **Sentry** frontend/Edge error monitoring and automated NSFW image scanning on upload.
