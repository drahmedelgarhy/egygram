import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

function loadEnvLocal(workspaceDir) {
  const envPath = path.join(workspaceDir, '.env.local');
  const map = {};
  if (fs.existsSync(envPath)) {
    const raw = fs.readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq > 0) {
        const k = trimmed.slice(0, eq).trim();
        const v = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
        map[k] = v;
      }
    }
  }
  return map;
}

const WORKSPACE = process.cwd();
const env = loadEnvLocal(WORKSPACE);
const SUPABASE_URL = env.VITE_SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';
const FIREBASE_API_KEY =
  env.VITE_FIREBASE_API_KEY ||
  process.env.VITE_FIREBASE_API_KEY ||
  'AIzaSyAYCkJJxvHBZ8A4DEvMGQW24bekPXwyyz8';

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env.local');
  process.exit(1);
}

const runTag = Date.now().toString(36).slice(-6);
const password = `QaAds#${Date.now().toString(36)}!9x`;

const specs = [
  { key: 'advA', handle: `qa_adva_${runTag}`, fullName: 'QA Advertiser Alpha' },
  { key: 'advB', handle: `qa_advb_${runTag}`, fullName: 'QA Advertiser Beta' },
  { key: 'teamAdv', handle: `qa_tadv_${runTag}`, fullName: 'QA Team Advertiser' },
  { key: 'analyst', handle: `qa_anly_${runTag}`, fullName: 'QA Team Analyst' },
  { key: 'viewer', handle: `qa_view_${runTag}`, fullName: 'QA Organic Viewer' },
  { key: 'moderator', handle: `qa_mod_${runTag}`, fullName: 'QA Ads Moderator' },
];

async function createSyntheticActor(spec) {
  const email = `${spec.handle}@egygram-qa.example.com`;
  const fbRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(FIREBASE_API_KEY)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        password,
        returnSecureToken: true,
      }),
    }
  );
  const fbJson = await fbRes.json();
  if (!fbRes.ok || !fbJson.idToken) {
    throw new Error(`Firebase signUp failed for ${spec.key}: ${JSON.stringify(fbJson.error || fbJson)}`);
  }

  const bridgeRes = await fetch(`${SUPABASE_URL}/functions/v1/firebase-auth-bridge`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
    },
    body: JSON.stringify({
      idToken: fbJson.idToken,
      fullName: spec.fullName,
      handle: spec.handle,
      bio: 'Synthetic QA actor for Egygram Ads Platform audit',
    }),
  });
  const bridgeJson = await bridgeRes.json();
  if (!bridgeRes.ok || !bridgeJson.ok || !bridgeJson.tokenHash) {
    throw new Error(`Bridge failed for ${spec.key}: ${JSON.stringify(bridgeJson)}`);
  }

  const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: otpData, error: otpErr } = await sb.auth.verifyOtp({
    token_hash: bridgeJson.tokenHash,
    type: 'magiclink',
  });
  if (otpErr || !otpData?.session?.access_token) {
    throw new Error(`verifyOtp failed for ${spec.key}: ${otpErr?.message || 'no session'}`);
  }

  const { data: prof } = await sb
    .from('profiles')
    .select('id, handle, full_name')
    .eq('id', bridgeJson.userId)
    .single();

  if (spec.key === 'viewer') {
    await sb
      .from('profiles')
      .update({
        country_code: 'EG',
        city: 'Cairo',
        birth_year: 1995,
        gender: 'male',
        ad_interests: ['تسوق', 'تقنية', 'تجارة إلكترونية'],
        personalized_ads_consent: true,
        personalized_ads_consented_at: new Date().toISOString(),
      })
      .eq('id', bridgeJson.userId);
  }

  return {
    key: spec.key,
    email,
    userId: bridgeJson.userId,
    handle: prof?.handle || spec.handle,
    fullName: prof?.full_name || spec.fullName,
    firebaseIdToken: fbJson.idToken,
    supabaseAccessToken: otpData.session.access_token,
    supabaseRefreshToken: otpData.session.refresh_token,
  };
}

const actors = {};
for (const spec of specs) {
  const actor = await createSyntheticActor(spec);
  actors[spec.key] = actor;
  console.log(`ACTOR_READY ${actor.key} userId=${actor.userId} handle=@${actor.handle}`);
}

const outDir = path.join(WORKSPACE, '.egygram-studio', 'qa-results');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, 'actors.json'),
  JSON.stringify({ createdAt: new Date().toISOString(), runTag, actors }, null, 2),
  'utf8'
);
console.log('ALL_ACTORS_PROVISIONED=6');
