import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

function loadEnvLocal(workspaceDir) {
  const envPath = path.join(workspaceDir, '.env.local');
  const map = {};
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const t = line.trim();
      if (!t || t.startsWith('#')) continue;
      const eq = t.indexOf('=');
      if (eq > 0) {
        map[t.slice(0, eq).trim()] = t.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
      }
    }
  }
  return map;
}

const WORKSPACE = process.cwd();
const env = loadEnvLocal(WORKSPACE);
const SUPABASE_URL = env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = env.VITE_SUPABASE_ANON_KEY || '';
const FIREBASE_API_KEY =
  env.VITE_FIREBASE_API_KEY || 'AIzaSyAYCkJJxvHBZ8A4DEvMGQW24bekPXwyyz8';

let passed = 0;
let failed = 0;
const results = [];

function assert(cond, label, detail = '') {
  if (cond) {
    passed += 1;
    results.push({ ok: true, label, detail });
    console.log(`  [PASS] ${label}${detail ? ` — ${detail}` : ''}`);
  } else {
    failed += 1;
    results.push({ ok: false, label, detail });
    console.error(`  [FAIL] ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

async function createSyntheticUser(handlePrefix) {
  const uid = crypto.randomUUID().slice(0, 6);
  const email = `${handlePrefix}_${uid}@qa-egygram.invalid`;
  const password = `QaClips#${crypto.randomUUID().slice(0, 10)}!9A`;
  const handle = `${handlePrefix}_${uid}`;

  const fbSign = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${FIREBASE_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  );
  const fbJson = await fbSign.json();
  if (!fbSign.ok || !fbJson.idToken) {
    throw new Error(`Firebase signUp failed: ${JSON.stringify(fbJson)}`);
  }

  const bridgeRes = await fetch(`${SUPABASE_URL}/functions/v1/firebase-auth-bridge`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
    },
    body: JSON.stringify({
      idToken: fbJson.idToken,
      fullName: `QA Clips ${uid}`,
      desiredHandle: handle,
    }),
  });
  const bridgeJson = await bridgeRes.json();
  if (!bridgeRes.ok || !bridgeJson.tokenHash) {
    throw new Error(`Bridge failed: ${JSON.stringify(bridgeJson)}`);
  }

  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: signErr } = await client.auth.verifyOtp({
    token_hash: bridgeJson.tokenHash,
    type: 'magiclink',
  });
  if (signErr || !authData.session) {
    throw new Error(`Supabase sign-in failed: ${signErr?.message}`);
  }

  return {
    userId: authData.user.id,
    handle,
    token: authData.session.access_token,
    client,
  };
}

console.log('=== 1. DIST STATIC SEO, CLIPS, SITELINKS & UNIVERSAL LINKS VERIFICATION ===');

const requiredDistFiles = [
  'dist/index.html',
  'dist/clips/index.html',
  'dist/reels/index.html',
  'dist/about/index.html',
  'dist/creators/index.html',
  'dist/ads/index.html',
  'dist/ads/manager/index.html',
  'dist/llms.txt',
  'dist/robots.txt',
  'dist/sitemap.xml',
  'dist/.well-known/apple-app-site-association',
  'dist/.well-known/assetlinks.json',
];

for (const rel of requiredDistFiles) {
  assert(fs.existsSync(path.join(WORKSPACE, rel)), `Build artifact exists: ${rel}`);
}

const clipsHtml = fs.readFileSync(path.join(WORKSPACE, 'dist/clips/index.html'), 'utf8');
assert(
  clipsHtml.includes('<link rel="canonical" href="https://egygram.com/clips" />'),
  'dist/clips/index.html has canonical https://egygram.com/clips'
);
assert(
  clipsHtml.includes('كليبس (Egygram Clips)'),
  'dist/clips/index.html title/meta rebranded to كليبس (Egygram Clips)'
);
assert(
  clipsHtml.includes('https://*.kashier.io') && clipsHtml.includes('https://www.paypal.com'),
  'Production CSP frame-src allows inline Kashier and PayPal frames'
);

const reelsLegacyHtml = fs.readFileSync(path.join(WORKSPACE, 'dist/reels/index.html'), 'utf8');
assert(
  reelsLegacyHtml.includes('<link rel="canonical" href="https://egygram.com/clips" />') &&
    reelsLegacyHtml.includes('noindex, follow'),
  'Legacy dist/reels/index.html canonicalizes to /clips with noindex, follow'
);

const adsManagerHtml = fs.readFileSync(path.join(WORKSPACE, 'dist/ads/manager/index.html'), 'utf8');
assert(
  adsManagerHtml.includes('noindex, nofollow'),
  'dist/ads/manager/index.html remains strictly noindex, nofollow'
);

const aasaJson = JSON.parse(
  fs.readFileSync(path.join(WORKSPACE, 'dist/.well-known/apple-app-site-association'), 'utf8')
);
const aasaComponents = aasaJson?.applinks?.details?.[0]?.components || [];
assert(
  aasaComponents.some((c) => c['/'] === '/clip/*') &&
    aasaComponents.some((c) => c['/'] === '/ads*' && c.exclude === true),
  'iOS Universal Links includes /clip/* and explicitly excludes /ads* per Apple rules'
);

console.log('\n=== 2. PUBLIC SEO / GEO / AEO DISCOVERY RPCS & QUALITY GATE ===');

const anonClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data: founderSeo, error: founderErr } = await anonClient.rpc('get_public_seo_entity', {
  p_kind: 'profile',
  p_identifier: 'ahmed.elgarhy10',
});
assert(!founderErr && founderSeo?.found === true, 'Anon resolves founder public profile /@ahmed.elgarhy10');
assert(
  founderSeo?.canonical_path === '/@ahmed.elgarhy10',
  'Founder canonical_path is /@ahmed.elgarhy10',
  founderSeo?.canonical_path
);

const { data: missingSeo } = await anonClient.rpc('get_public_seo_entity', {
  p_kind: 'clip',
  p_identifier: '00000000-0000-0000-0000-000000000000',
});
assert(missingSeo?.found === false, 'Non-existent clip UUID returns found: false cleanly');

for (const sec of ['profiles', 'pages', 'channels', 'posts', 'clips']) {
  const { data: batch, error: bErr } = await anonClient.rpc('get_public_seo_sitemap_batch', {
    p_section: sec,
    p_limit: 10,
  });
  assert(!bErr && Array.isArray(batch), `Sitemap batch RPC succeeds for section "${sec}"`, `rows=${batch?.length ?? 0}`);
}

console.log('\n=== 3. ADS-BILLING V3 (INLINE KASHIER + PAYPAL + ISOLATED SANDBOX) ===');

const cfgRes = await fetch(`${SUPABASE_URL}/functions/v1/ads-billing?action=config`, {
  headers: { apikey: SUPABASE_ANON_KEY },
});
const cfgJson = await cfgRes.json();
const methodIds = (cfgJson.supportedMethods || []).map((m) => m.id);
assert(
  cfgRes.status === 200 &&
    methodIds.includes('kashier_card') &&
    methodIds.includes('kashier_wallet') &&
    methodIds.includes('paypal') &&
    methodIds.includes('sandbox'),
  'ads-billing v5 config exposes kashier_card, kashier_wallet, paypal, and sandbox',
  methodIds.join(', ')
);
assert(
  cfgJson.kashierConfigured === true &&
    cfgJson.kashierMode === 'live' &&
    cfgJson.paypalConfigured === true &&
    cfgJson.paypalEnv === 'live' &&
    typeof cfgJson.paypalClientId === 'string' &&
    cfgJson.paypalClientId.length > 20 &&
    !('kashierApiKey' in cfgJson) &&
    !('kashierSecretKey' in cfgJson) &&
    !('paypalClientSecret' in cfgJson),
  'Live Kashier + PayPal credentials active from encrypted Vault with zero secret leakage in config',
  `kashier=${cfgJson.kashierMode}, paypal=${cfgJson.paypalEnv}`
);

// Verify anon cannot read or overwrite Vault secrets via PostgREST
const { error: anonVaultReadErr } = await anonClient.rpc('get_ads_billing_gateway_secrets_service');
assert(
  Boolean(anonVaultReadErr),
  'Anon caller strictly blocked from get_ads_billing_gateway_secrets_service()',
  anonVaultReadErr?.code || anonVaultReadErr?.message
);

// Forged Kashier webhook must be rejected (503 when KASHIER_API_KEY unset, or 401 when set)
const forgedWebhookRes = await fetch(`${SUPABASE_URL}/functions/v1/ads-billing?action=webhook`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-kashier-signature': '0'.repeat(64),
  },
  body: JSON.stringify({
    event: 'pay',
    data: {
      merchantOrderId: crypto.randomUUID(),
      amount: '500.00',
      currency: 'EGP',
      status: 'SUCCESS',
    },
  }),
});
assert(
  forgedWebhookRes.status === 503 || forgedWebhookRes.status === 401,
  'Forged Kashier webhook rejected without crediting balance',
  `HTTP ${forgedWebhookRes.status}`
);

// Create isolated synthetic advertiser to verify Kashier/PayPal 503 locks + Sandbox settlement + Private Profile SEO protection
const qaUser = await createSyntheticUser('qa_cbseo');

// Test private account privacy gate on get_public_seo_entity
await qaUser.client
  .from('profiles')
  .update({ private_account: true, bio: 'Private test bio that must never leak to bots!' })
  .eq('id', qaUser.userId);

const { data: privSeo } = await anonClient.rpc('get_public_seo_entity', {
  p_kind: 'profile',
  p_identifier: qaUser.handle,
});
assert(
  privSeo?.found === true &&
    privSeo?.is_private === true &&
    privSeo?.indexable === false &&
    !privSeo?.entity?.bio,
  'Private profile sets is_private=true, indexable=false, and redacts bio/posts from SEO RPC'
);

// Ensure Ad Account for QA advertiser
const { data: adAcc, error: accErr } = await qaUser.client.rpc('create_new_ad_account', {
  p_business_name: 'QA Kashier PayPal Verification Co',
  p_country_code: 'EG',
  p_currency: 'EGP',
  p_timezone: 'Africa/Cairo',
  p_industry: 'ecommerce',
  p_tax_id: '300-111-222',
  p_accept_terms: true,
});
assert(!accErr && Boolean(adAcc?.id), 'Created synthetic EGP Ad Account', adAcc?.account_code);

if (!cfgJson.kashierConfigured) {
  const kashierLockRes = await fetch(
    `${SUPABASE_URL}/functions/v1/ads-billing?action=create_intent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${qaUser.token}`,
      },
      body: JSON.stringify({
        adAccountId: adAcc.id,
        amountCents: 25000,
        paymentMethod: 'kashier_card',
      }),
    }
  );
  const kashierLockJson = await kashierLockRes.json();
  assert(
    kashierLockRes.status === 503 && kashierLockJson.code === 'KASHIER_CREDENTIALS_MISSING',
    'kashier_card returns 503 KASHIER_CREDENTIALS_MISSING when live secrets are unset'
  );
}

if (!cfgJson.paypalConfigured) {
  const ppLockRes = await fetch(
    `${SUPABASE_URL}/functions/v1/ads-billing?action=create_intent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${qaUser.token}`,
      },
      body: JSON.stringify({
        adAccountId: adAcc.id,
        amountCents: 25000,
        paymentMethod: 'paypal',
      }),
    }
  );
  const ppLockJson = await ppLockRes.json();
  assert(
    ppLockRes.status === 503 && ppLockJson.code === 'PAYPAL_CREDENTIALS_MISSING',
    'paypal returns 503 PAYPAL_CREDENTIALS_MISSING when live secrets are unset'
  );
}

// Verify isolated Sandbox top-up & invoice creation on v3 + migration 038
const sbIntentRes = await fetch(
  `${SUPABASE_URL}/functions/v1/ads-billing?action=create_intent`,
  {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${qaUser.token}`,
      'x-idempotency-key': `qa_v3_${crypto.randomUUID()}`,
    },
    body: JSON.stringify({
      adAccountId: adAcc.id,
      amountCents: 30000,
      paymentMethod: 'sandbox',
      saveCard: true,
    }),
  }
);
const sbIntentJson = await sbIntentRes.json();
assert(
  sbIntentRes.status === 200 && sbIntentJson.mode === 'sandbox' && Boolean(sbIntentJson.intentId),
  'Sandbox payment intent created via ads-billing v3'
);

const sbSettleRes = await fetch(
  `${SUPABASE_URL}/functions/v1/ads-billing?action=sandbox_settle`,
  {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${qaUser.token}`,
    },
    body: JSON.stringify({
      intentId: sbIntentJson.intentId,
      outcome: 'succeeded',
      cardBrand: 'meeza',
      cardLast4: '8899',
    }),
  }
);
const sbSettleJson = await sbSettleRes.json();
assert(
  sbSettleRes.status === 200 &&
    sbSettleJson.result?.ad_balance_cents === 30000 &&
    String(sbSettleJson.result?.invoice_number || '').startsWith('INV-EGY-'),
  'Sandbox Meeza settlement credited exact 30,000 EGP piasters and issued VAT invoice',
  sbSettleJson.result?.invoice_number
);

const outFile = path.join(WORKSPACE, '.egygram-studio', 'qa-results', 'clips-billing-seo-qa.json');
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify({ passed, failed, results }, null, 2), 'utf8');

console.log(`\nSUMMARY: ${passed} PASSED, ${failed} FAILED`);
if (failed > 0) process.exit(1);
