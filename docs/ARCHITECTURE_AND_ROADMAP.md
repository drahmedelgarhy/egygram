# Egygram (`إيجي غرام`) — Backend Blueprint & Phases 3–7 Engineering Roadmap

## Overview
Phases 1 and 2 are 100% built, verified, and live at `https://drahmedelgarhy.github.io/egygram/`. The frontend runs cleanly on React 19 + TypeScript + Vite with complete interactive flows backed temporarily by React state + `localStorage` (`egygram_phase2_state_v1`).

This document provides the complete engineering blueprint to execute **Phases 3 through 7** seamlessly on **Antigravity Desktop**.

---

## Recommended Full-Stack Architecture (Scalable & Fast to Ship)
- **Frontend:** Keep the existing React 19 + TypeScript + Vite UI codebase (refactor into feature hooks/React Query or Zustand stores connected to live APIs without regressing UI styling).
- **Primary Backend & Database:** **Supabase (`PostgreSQL 16` + `Auth` + `Realtime` + `Storage` + `Edge Functions`)** OR **Node.js (Fastify/NestJS) + PostgreSQL + Prisma + Redis + S3/Cloudflare R2** — Supabase is recommended first for rapid Phase 3–5 launch, with SQL/RPC transactions keeping all financial ledger writes strictly server-side.
- **Video & Media CDN:** Cloudflare Stream or Supabase Storage + Cloudflare CDN (`9:16` adaptive HLS/MP4 compression for Reels and WebP/JPEG compression for posts/stories).
- **Security & Anti-Fraud:** Cloudflare Turnstile / Proof-of-Attention behavioral telemetry + PostgreSQL Row-Level Security (`RLS`) + atomic SQL stored procedures (`SECURITY DEFINER`) for all USD & Star (`★`) transactions.

---

## Phase 3: Backend, PostgreSQL Database, Real Auth & Cloud Media Storage (Immediate Next)

### 3.1 Core PostgreSQL Schema (`supabase/migrations/001_core_identity_media.sql`)
Create and migrate the following core tables with strict RLS policies:
1. **`profiles`** (Personal User Accounts, linked 1:1 to `auth.users(id)`):
   - `id uuid primary key references auth.users(id)`
   - `full_name text not null`
   - `handle text unique not null` (constraint: `^[a-z0-9._]{3,24}$`)
   - `avatar_url text`, `bio text`, `verified boolean default false`
   - `private_account boolean default false`, `two_factor_enabled boolean default false`
   - `ad_rewards_enabled boolean default true`, `online_status_visible boolean default true`, `auto_subtitles boolean default true`
   - `followers_count int default 0`, `following_count int default 0`, `posts_count int default 0`
   - `created_at timestamptz default now()`
2. **`pages`** (Facebook-Style Pages owned by personal accounts):
   - `id uuid primary key default gen_random_uuid()`
   - `owner_id uuid not null references profiles(id) on delete cascade`
   - `name text not null`, `handle text unique not null`, `category text`, `bio text`, `avatar_url text`, `verified boolean default false`
   - `followers_count int default 0`, `posts_count int default 0`, `created_at timestamptz default now()`
3. **`page_members`** (Multi-Admin Page Team Roles):
   - `id uuid primary key default gen_random_uuid()`
   - `page_id uuid not null references pages(id) on delete cascade`
   - `user_id uuid not null references profiles(id) on delete cascade`
   - `role text not null check (role in ('owner','admin','editor','advertiser'))`
   - `unique (page_id, user_id)`
4. **`follows`**:
   - `follower_id uuid not null references profiles(id) on delete cascade`
   - `target_type text not null check (target_type in ('profile','page'))`
   - `target_id uuid not null`
   - `created_at timestamptz default now()`, `primary key (follower_id, target_type, target_id)`

### 3.2 Auth & Storage Integration
- Replace mock `AuthScreen.tsx` handlers with real Email/Password Sign-Up, Login, Password Reset OTP, and Google OAuth, preserving real-time `@handle` availability RPC (`check_handle_available`).
- Grant `+50 ★` welcome bonus safely inside a server-side trigger/RPC (`on_profile_created`) writing into `ledger_entries`.
- Connect `CreateModal.tsx` and `SettingsView.tsx` file uploads directly to Cloud Storage buckets (`avatars/`, `posts/`, `stories/`, `reels/`, `ad-creatives/`) with client-side image compression and file-type/size validation.
- Cleanly remove the preview-only `.studio-topbar` toggle wrapper for production builds (or hide behind `?studio=1` / `VITE_SHOW_DEVICE_SIM=true` env flag).

---

## Phase 4: Live Content Engine, Feed Ranking & Social Graph
### Tables
- **`posts`**: `id`, `author_type ('profile'|'page')`, `author_id`, `author_user_id`, `kind ('photo'|'text'|'ad')`, `body`, `media_urls text[]`, `location`, `likes_count`, `comments_count`, `gifts_stars_total`, `campaign_id`, `created_at`.
- **`post_likes`**, **`post_saves`**, **`comments`** (with `parent_comment_id` for nested Facebook-style replies).
- **`stories`**: `id`, `author_type`, `author_id`, `media_url`, `caption`, `expires_at timestamptz default (now() + interval '24 hours')`, `views_count`, `is_highlighted boolean default false`.
- **`reels`**: `id`, `author_type`, `author_id`, `title`, `caption`, `video_url`, `poster_url`, `duration_sec`, `auto_subtitles_json`, `views_count`, `likes_count`, `stars_earned`, `creator_rpm_pct default 55`.
### Deliverables
- Server-side Feed Ranking function balancing Followed Creators + Managed Pages + Trending Reels + Targeted Sponsored Ads.
- Real cursor-based pagination, instant optimistic likes/saves/comments, and automatic 24-hour story cleanup cron job.

---

## Phase 5: Real-Time Chat, Topic Groups & Broadcast Channels (`WebSockets`)
### Tables
- **`threads`**: `id`, `kind ('direct'|'group'|'channel')`, `title`, `description`, `avatar_url`, `owner_id`, `verified`, `member_count`, `ad_revenue_enabled boolean default true`.
- **`thread_members`**: `thread_id`, `user_id`, `role ('owner'|'moderator'|'member'|'subscriber')`, `muted boolean`, `last_read_at`.
- **`thread_topics`**: `id`, `thread_id`, `slug` (e.g., `#عام`, `#تصميم-الواجهات`), `title`.
- **`messages`**: `id`, `thread_id`, `topic_id`, `sender_id`, `body`, `media_url`, `audio_url`, `views_count`, `locked_stars_cost int`, `locked_preview_text`, `reactions_json`, `created_at`.
- **`channel_post_unlocks`**: `(message_id, user_id)` recording permanent unlock after Star payment.
### Deliverables
- Live WebSocket subscriptions (`Realtime`) for instant DMs, group topic rooms, online presence, typing indicators, and live reaction counts.
- Pay-to-Unlock Star posts implemented as atomic DB transaction deducting Stars from subscriber and crediting channel owner.

---

## Phase 6: AdTech Engine, Anti-Bot Proof-of-Attention & Double-Entry Financial Ledger
*(Critical Security Rule: NEVER calculate balances on the client. All USD & Star balances must derive from atomic server-side SQL ledger transactions.)*

### 6.1 Financial & Ad Tables
- **`wallet_accounts`**: `user_id`, `viewer_usd_cents bigint default 0`, `creator_usd_cents bigint default 0`, `stars_balance bigint default 0`, `advertiser_credit_cents bigint default 0`.
- **`ledger_entries`** (Append-Only Double-Entry Ledger):
  - `id`, `account_user_id`, `bucket ('viewer_usd'|'creator_usd'|'stars'|'advertiser_credit'|'platform_revenue')`, `delta_amount bigint not null`, `reference_type`, `reference_id`, `idempotency_key text unique`, `description`, `created_at`.
- **`ad_campaigns`**: matches UI builder fields (`budget_cents`, `spent_cents`, `cpm_cents`, `viewer_reward_cents`, `human_views_count`, `blocked_bots_count`, `status ('pending_review'|'active'|'paused'|'exhausted')`).
- **`ad_verified_views`**: `(campaign_id, viewer_id, view_session_hash)` unique constraint preventing duplicate rewards per campaign window.
- **`gift_catalog`** & **`owned_gifts`** (collectible serial numbers `#042 / 500`, tradable/displayable on user profiles).
- **`payout_requests`**: KYC status, payout rail (`Bank Transfer`, `Vodafone Cash / InstaPay`, `Payoneer`), amount, review status.

### 6.2 Core RPC / Edge Functions
1. **`record_verified_ad_view(campaign_id, attention_token, view_duration_ms)`**:
   - Validates `attention_token` (dwell time >= `5000ms`, viewport visibility, anti-automation heuristics, rate limit, non-duplicate per user/window). If suspicious → increments `blocked_bots_count` and rejects reward.
   - If valid human view → executes single atomic transaction debiting `ad_campaigns.spent_cents` and crediting:
     - **50%–55%** (`creator_share_cents`) → Host Creator / Page / Channel Owner
     - **15%** (`viewer_share_cents`) → Verified Human Viewer
     - **30%–35%** (`platform_share_cents`) → Egygram Platform Treasury
2. **`convert_viewer_usd_to_stars(usd_cents)`**:
   - Atomically converts Viewer USD into Stars with the **`+20%` conversion bonus** (`1 USD = 100 Base Stars + 20 Bonus Stars = 120 ★`).
3. **`send_gift(gift_id, recipient_user_id, post_or_reel_id)`**:
   - Atomically deducts Stars from sender, decrements limited-edition stock (`SELECT ... FOR UPDATE`), mints numbered gift into `owned_gifts`, and credits creator Stars earnings.
4. **Payment Gateways Integration**:
   - **Global:** Stripe Checkout / PaymentIntents (USD Stars packs + Ad Budgets).
   - **Egypt / MENA Local:** Paymob / Fawry / Mobile Wallets (`Vodafone Cash`, `InstaPay`).

---

## Phase 7: Super Admin Dashboard, Mobile Packaging & Public Launch
1. **Super Admin Panel (`/admin`)**:
   - Ad campaign review queue (Approve/Reject before ads go live).
   - Anti-Bot fraud monitor & financial treasury reconciliation view.
   - User reports / content moderation queue & verified blue badge (`✓`) issuance.
   - KYC verification & payout disbursement queue.
2. **Cross-Platform App Packaging**:
   - Full `PWA` manifest (`display: standalone`, Web Push notifications, offline shell caching) using `public/favicon.png` / `pyramid-icon`.
   - Wrap via **Capacitor** (`iOS` & `Android`) or dedicated React Native client sharing API contracts.
3. **Production Deployment & Security**:
   - Custom production domain + `Cloudflare WAF`, rate limiting, automated daily PostgreSQL backups, and Sentry observability.
