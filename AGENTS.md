# Egygram (`إيجي غرام`) — Engineering & Brand Continuity Rules (`AGENTS.md`)

> Automatically loaded by **Antigravity Desktop** when opening the `egygram/` workspace. Treat this document as the single source of truth for design invariants, brand assets, codebase structure, and Phase 3–7 execution.

## 1. Project Identity & Live References
- **Platform Name:** `Egygram` / `إيجي غرام`
- **GitHub Repository:** `https://github.com/drahmedelgarhy/egygram`
- **Live Preview (GitHub Pages):** `https://drahmedelgarhy.github.io/egygram/`
- **Tech Stack (Current Frontend):** React `19.3.1`, TypeScript `~7.0.2` (`verbatimModuleSyntax: true`), Vite `8.4.x`, pure Vanilla CSS design system (`src/styles/tokens.css`, `layout.css`, `components.css`), `oxlint` for linting.

---

## 2. Locked Official Brand Identity (DO NOT ALTER WITHOUT USER APPROVAL)
The founder explicitly reviewed and approved two inseparable brand elements:
1. **App Icon (`الموشور الضوئي العائم` / Floating Prism Pyramid):** `src/assets/brand/pyramid-icon.jpg` (brushed silver-titanium metallic frame, deep royal sapphire crystal facets `#0B224E`–`#2B72D6`, warm solar amber-gold `#FFB84D` + electric ice-cyan `#5CE1FF` floating optical core).
2. **Custom Wordmark (`egygram` Continuous-Wave Lettering):**
   - Light Mode (`#FFFFFF`/`#FAFAFA`): `src/assets/brand/wordmark-light.png` (transparent-alpha deep royal sapphire with titanium highlight bevels and cyan-amber central `y` wave).
   - Dark Mode (`#000000`/`#121212`): `src/assets/brand/wordmark-dark.png` (transparent-alpha translucent sapphire crystal with crisp silver-titanium bevels and cyan-amber glowing `y` wave).
   - Theme-adaptive React components: `src/components/BrandLogo.tsx` (`EgygramMark`, `EgygramWordmark`, `EgygramLockup`) and `src/components/BrandIdentityModal.tsx`.
- **Forbidden:** Never revert to generic fonts, hand-coded SVG stick-letters, or AI purple gradients for the logo/wordmark. Never include old rejected logo candidates.

---

## 3. Core UI, Typography & Engineering Invariants
1. **UI Architecture (Instagram Cleanliness):**
   - Instagram-inspired sidebar navigation, sticky search header, Story rings tray, 3-column media Explore/Profile grids, vertical `9:16` Reels player, and DM/Community split layout.
   - **Strict Monochrome Surfaces:**
     - Light Mode: `--bg-page: #FAFAFA`, `--bg-surface: #FFFFFF`, `--bg-elevated: #F0F2F5`, hairline borders `#DBDBDB`.
     - Dark Mode (True OLED): `--bg-page: #000000`, `--bg-surface: #121212`, `--bg-elevated: #1E1E1E`, hairline borders `#262626`.
   - **Zero AI Clichés:** Never use purple/violet UI gradients, neon glowing "AI" tropes, or emoji icons (`🚀`, `🔥`, etc.) inside UI chrome—use crisp SVG icons in `src/components/Icons.tsx`.
2. **Typography (100% Facebook System Stack):**
   - `--font-fb: 'Segoe UI', -apple-system, BlinkMacSystemFont, 'Noto Sans Arabic', Roboto, Helvetica, Arial, sans-serif;`
   - Post copy uses `font-size: 15px` (`--text-post`) and `line-height: 1.4667` (`--lh-post`), names use `font-weight: 600`, metrics use `.tabular-nums`.
3. **RTL & Bidi Integrity:**
   - The app runs in `dir="rtl" lang="ar"`.
   - Every LTR token inside Arabic text (`@handle`, domain names, email addresses, USD amounts `$14.80`, `+$0.05`) **must** be wrapped in `<span dir="ltr" style={{ unicodeBidi: 'isolate' }}>...</span>` (or input with explicit `dir="ltr"` wrapper) to avoid BiDi symbol flipping.
   - Note: `html, body` uses `overflow-x: clip` (never `overflow-x: hidden`, which breaks `position: sticky`).
4. **TypeScript & Code Quality:**
   - `tsconfig.app.json` enforces `verbatimModuleSyntax` (`import type` required for types).
   - Never call `setState` synchronously inside `useEffect` (use `key` remounting or render-time derived patterns to keep `oxlint` at `0` warnings and `0` errors).
   - Vite `?inline` asset imports ensure zero broken relative paths across GitHub Pages subpaths (`base: './'` in `vite.config.ts`).

---

## 4. Product Feature Architecture (Super-App Pillars)
1. **Facebook-Style Personal Account ↔ Pages:**
   - Any personal user can create multiple official Pages (`Pages`), switch identities instantly in the sidebar/profile, and assign real team roles (`owner`, `admin`, `editor`, `advertiser`).
2. **Instagram Feeds, Stories & Vertical Reels:**
   - Photo/text feeds with Mood filters, 24h Stories, and interactive `9:16` video/Ken Burns Reels with audio controls, scrubber, auto-subtitles, comments drawer, and sponsored reel rewards.
3. **Telegram-Grade DMs, Topic Groups & Broadcast Channels:**
   - Split folder tabs (`الكل`, `المحادثات`, `المجموعات`, `القنوات`), Group chat **Topics** (`#عام`, `#تصميم-الواجهات`, `#إعلانات-ونمو`), Broadcast channels with view counters, quick reactions, channel ads, and **Pay-to-Unlock Star Posts** (`★`).
4. **Tri-Party AdTech Revenue Sharing & Stars Economy (Platform Heart):**
   - Every verified human ad impression/view automatically splits revenue across three parties inside a double-entry ledger:
     - **50%–55%** → Content Creator / Page / Broadcast Channel Owner
     - **15%** → Verified Human Viewer (protected by **Anti-Bot Proof-of-Attention** verification)
     - **30%–35%** → Platform Revenue
   - Viewers earn USD cash balances and receive a **`+20%` bonus** when converting browsing rewards into **Egygram Stars (`★`)**.
   - Users purchase Stars and send limited-edition collectible gifts (`نجمة النيل الذهبية`, `تاج الرواد`, `ماسة النخبة`) showcased on Profiles, Posts, Reels, and Channels.

---

## 5. Current Completed Codebase (Phases 1 & 2 Complete)
All frontend screens, responsive mobile simulator (`390px`), Light/Dark OLED themes, and `localStorage` persistence (`egygram_phase2_state_v1`) are live and verified:
- `src/App.tsx`: Root application shell, navigation state, theme/device toggles, global search popover, all state handlers.
- `src/types/social.ts`: Complete domain types (`Identity`, `PostItem`, `ReelItem`, `StoryItem`, `ChatThread`, `NotificationItem`, `PageMember`, `AdCampaign`, `UserSettings`, `LedgerEntry`, `GiftItem`).
- `src/data/mockData.ts` & `src/data/media.ts`: Seed data + Vite-inlined generated photography assets.
- `src/components/`:
  - `BrandLogo.tsx`, `BrandIdentityModal.tsx`, `Icons.tsx`
  - `AuthScreen.tsx` (Login, Signup with real-time `@username` check, Forgot Password + OTP recovery)
  - `FeedView.tsx`, `ExploreView.tsx` (Unified Search + 6 Category Filters + Hashtags), `ReelsView.tsx` (Video/Ken Burns, Web Audio toggle, Scrubber, Comments drawer)
  - `MessagesView.tsx` (DMs + Telegram Topic Groups + Broadcast Channels + Star-Locked Posts)
  - `NotificationsView.tsx`, `AdsManagerView.tsx` (Campaign Builder + Tri-Party Calculator + Live Feed Preview), `WalletAdsView.tsx`
  - `ProfileView.tsx`, `SettingsView.tsx` (Identity Edit, Page Team Roles, Privacy/2FA Toggles)
  - `CreateModal.tsx` (Post, Reel video/image upload, Story upload, Page, Group/Channel), `GiftModal.tsx`, `StoryViewerModal.tsx`

---

## 6. Next Engineering Phases (Read `docs/ARCHITECTURE_AND_ROADMAP.md` for Full Specs)
- **Phase 3 (Immediate Next):** Real Backend, PostgreSQL/Supabase Database, Auth, Personal-to-Page RLS & Cloud Media Storage.
- **Phase 4:** Live Social Graph, Feed Ranking Algorithm, Stories Expiry (24h), Nested Comments.
- **Phase 5:** Real-Time WebSockets Chat, Group Topic Moderation & Channel Broadcast Subscriptions.
- **Phase 6:** Double-Entry Financial Ledger, Server-Side Anti-Bot Ad Verification (`50-55% / 15% / 30-35%`), Payment Gateways (`Stripe` + `Paymob/Fawry`) & KYC Payouts.
- **Phase 7:** Super Admin Moderation & Ad Approval Dashboard, PWA / Native App packaging, Security hardening & Domain Launch.

Before modifying files, always run `npm run lint && npm run build` to verify clean baselines.
