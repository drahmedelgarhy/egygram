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

const outDir = path.join(WORKSPACE, '.egygram-studio', 'qa-results');
fs.mkdirSync(outDir, { recursive: true });
const actorsFile = path.join(outDir, 'recon-actors.json');
const reportJsonFile = path.join(outDir, 'billing-reconciliation-evidence.json');

const phase = process.argv.find((a) => a.startsWith('--phase='))?.split('=')[1] || 'setup';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

if (phase === 'setup') {
  const runUid = crypto.randomUUID().slice(0, 6);
  const password = `Recon#${crypto.randomUUID().slice(0, 10)}!9A`;
  const specs = [
    { key: 'adv', handle: `qa_rcadv_${runUid}`, fullName: `Recon Advertiser ${runUid}`, profile: null },
    {
      key: 'viewer1',
      handle: `qa_rcv1_${runUid}`,
      fullName: `Recon Viewer One ${runUid}`,
      profile: {
        country_code: 'EG',
        city: 'Cairo',
        birth_year: 1995,
        gender: 'male',
        personalized_ads_consent: true,
        personalized_ads_consented_at: new Date().toISOString(),
      },
    },
    {
      key: 'viewer2',
      handle: `qa_rcv2_${runUid}`,
      fullName: `Recon Viewer Two ${runUid}`,
      profile: {
        country_code: 'EG',
        city: 'Cairo',
        birth_year: 1993,
        gender: 'male',
        personalized_ads_consent: true,
        personalized_ads_consented_at: new Date().toISOString(),
      },
    },
    { key: 'mod', handle: `qa_rcmod_${runUid}`, fullName: `Recon Moderator ${runUid}`, profile: null },
  ];

  const actors = {};
  for (const sp of specs) {
    const email = `${sp.handle}@egygram-recon.example.com`;
    const fbRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(FIREBASE_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
      }
    );
    const fbJson = await fbRes.json();
    if (!fbRes.ok || !fbJson.idToken) throw new Error(`Firebase signUp failed for ${sp.key}`);

    const brRes = await fetch(`${SUPABASE_URL}/functions/v1/firebase-auth-bridge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY },
      body: JSON.stringify({ idToken: fbJson.idToken, fullName: sp.fullName, handle: sp.handle }),
    });
    const brJson = await brRes.json();
    if (!brRes.ok || !brJson.ok) throw new Error(`Auth bridge failed for ${sp.key}`);

    const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: otpData, error: otpErr } = await sb.auth.verifyOtp({
      token_hash: brJson.tokenHash,
      type: 'magiclink',
    });
    if (otpErr || !otpData?.session?.access_token) throw new Error(`OTP failed for ${sp.key}`);

    if (sp.profile) {
      await sb.from('profiles').update(sp.profile).eq('id', brJson.userId);
    }

    actors[sp.key] = {
      key: sp.key,
      userId: brJson.userId,
      handle: sp.handle,
      fullName: sp.fullName,
      accessToken: otpData.session.access_token,
    };
    console.log(`RECON_ACTOR ${sp.key} userId=${brJson.userId} handle=@${sp.handle}`);
  }

  fs.writeFileSync(actorsFile, JSON.stringify({ runUid, actors }, null, 2), 'utf8');
  console.log(`RECON_SETUP_DONE modId=${actors.mod.userId}`);
  process.exit(0);
}

// ============================================================================
// PHASE 2: ISOLATED SYNTHETIC RECONCILIATION & CONCURRENCY TEST
// ============================================================================
const { runUid, actors } = JSON.parse(fs.readFileSync(actorsFile, 'utf8'));

function clientFor(actorKey) {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${actors[actorKey].accessToken}` } },
  });
}

const sbAdv = clientFor('adv');
const sbV1 = clientFor('viewer1');
const sbV2 = clientFor('viewer2');
const sbMod = clientFor('mod');

const assertions = [];
function assert(name, ok, details = {}) {
  const passed = Boolean(ok);
  assertions.push({ name, passed, details });
  console.log(`[${passed ? 'PASS' : 'FAIL'}] ${name} — ${JSON.stringify(details)}`);
}

async function callBilling(actorKey, action, body) {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/ads-billing?action=${action}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${actors[actorKey].accessToken}`,
    },
    body: JSON.stringify(body),
  });
  return { status: res.status, json: await res.json().catch(() => ({})) };
}

async function callAdEvent(actorKey, body) {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/ad-event-ingest`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${actors[actorKey].accessToken}`,
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
    },
    body: JSON.stringify(body),
  });
  return { status: res.status, json: await res.json().catch(() => ({})) };
}

// 1. Create unique EGP Ad Account & Top Up 10,000 piasters (100.00 EGP) with 4-way concurrent settlement test
const { data: acc } = await sbAdv.rpc('create_new_ad_account', {
  p_business_name: `Recon Audit Co ${runUid}`,
  p_country_code: 'EG',
  p_currency: 'EGP',
  p_timezone: 'Africa/Cairo',
  p_industry: 'tech',
  p_tax_id: `RC-${runUid}`,
  p_accept_terms: true,
});

const idemTopup = `recon_topup_${runUid}_${crypto.randomUUID().slice(0, 8)}`;
const intentRes = await callBilling('adv', 'create_intent', {
  adAccountId: acc.id,
  amountCents: 10000,
  paymentMethod: 'sandbox',
  idempotencyKey: idemTopup,
});
const intentId = intentRes.json.intentId;

await Promise.all([
  callBilling('adv', 'sandbox_settle', { intentId, outcome: 'succeeded', cardBrand: 'visa', cardLast4: '4242' }),
  callBilling('adv', 'sandbox_settle', { intentId, outcome: 'succeeded', cardBrand: 'visa', cardLast4: '4242' }),
  callBilling('adv', 'sandbox_settle', { intentId, outcome: 'succeeded', cardBrand: 'visa', cardLast4: '4242' }),
  callBilling('adv', 'sandbox_settle', { intentId, outcome: 'succeeded', cardBrand: 'visa', cardLast4: '4242' }),
]);

const { data: accFunded } = await sbAdv
  .from('ad_accounts')
  .select('ad_balance_cents, escrow_reserved_cents')
  .eq('id', acc.id)
  .single();

assert('4-way concurrent payment settlement credits 10,000 piasters ONCE ONLY', Number(accFunded?.ad_balance_cents) === 10000, accFunded);

// ============================================================================
// TEST CASE A: SINGLE VIEWER (1 impression + 1 click MUST EQUAL 605 PIASTERS!)
// ============================================================================
const { data: campA } = await sbAdv.rpc('upsert_ad_campaign_hierarchy', {
  p_payload: {
    adAccountId: acc.id,
    submitForReview: true,
    advertiserType: 'profile',
    advertiserId: actors.adv.userId,
    advertiserName: actors.adv.fullName,
    advertiserHandle: actors.adv.handle,
    title: `Recon Single Viewer ${runUid}`,
    adSetName: 'Single Viewer Set',
    adName: 'Single Viewer Ad',
    adText: 'اختبار مطابقة الفوترة لمستخدم واحد فقط (5 + 600 = 605 قروش)',
    headline: 'اختبار مستخدم واحد',
    imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
    format: 'single_image',
    brandDomain: 'egygram.com',
    ctaLabel: 'عرض',
    campaignGoal: 'traffic',
    budgetType: 'lifetime',
    budgetStrategy: 'abo',
    bidStrategy: 'auto_lowest_cost',
    budgetCents: 1000,
    countries: ['EG'],
    cities: ['Cairo'],
    ageMin: 25,
    ageMax: 45,
    gender: 'male',
    placements: ['feed'],
    devices: ['mobile', 'desktop'],
    destinationUrl: 'https://egygram.com/recon-a',
  },
});
const campAId = campA.campaign_id;
await sbMod.rpc('admin_moderate_ad_campaign', {
  p_campaign_id: campAId,
  p_decision: 'approve',
  p_reason_code: 'recon_approved',
  p_note: 'Approved Single-Viewer Recon Test',
});

const { data: servedA } = await sbV1.rpc('serve_targeted_ads', {
  p_placement: 'feed',
  p_country: 'EG',
  p_city: 'Cairo',
  p_device: 'mobile',
  p_limit: 5,
});
const tokA = servedA.find((x) => x.campaignId === campAId);
await sleep(1350);

// 5 concurrent impressions
const impsA = await Promise.all(
  Array.from({ length: 5 }, () =>
    callAdEvent('viewer1', {
      deliveryTokenId: tokA.deliveryTokenId,
      deliveryTokenSecret: tokA.deliveryTokenSecret,
      eventType: 'impression',
    })
  )
);
const impsABilled = impsA.filter((r) => r.json?.ok && !r.json?.deduplicated);
const impsADedup = impsA.filter((r) => r.json?.ok && r.json?.deduplicated);

assert(
  'Campaign A: 1 unique impression charged EXACT configured price (1,000 micro_usd = 5 EGP piasters) across 5 concurrent requests',
  impsABilled.length === 1 &&
    impsADedup.length === 4 &&
    Number(impsABilled[0].json.cost_micro_usd) === 1000 &&
    Number(impsABilled[0].json.cost_native_cents) === 5 &&
    Number(impsABilled[0].json.viewer_reward_micro_usd) === 50 &&
    Number(impsABilled[0].json.platform_micro_usd) === 950,
  impsABilled[0]?.json
);

// 5 concurrent clicks
const clksA = await Promise.all(
  Array.from({ length: 5 }, () =>
    callAdEvent('viewer1', {
      deliveryTokenId: tokA.deliveryTokenId,
      deliveryTokenSecret: tokA.deliveryTokenSecret,
      eventType: 'click',
    })
  )
);
const clksABilled = clksA.filter((r) => r.json?.ok && !r.json?.deduplicated);
const clksADedup = clksA.filter((r) => r.json?.ok && r.json?.deduplicated);

assert(
  'Campaign A: 1 unique click charged EXACT configured price (120,000 micro_usd = 600 EGP piasters) across 5 concurrent requests',
  clksABilled.length === 1 &&
    clksADedup.length === 4 &&
    Number(clksABilled[0].json.cost_micro_usd) === 120000 &&
    Number(clksABilled[0].json.cost_native_cents) === 600 &&
    Number(clksABilled[0].json.viewer_reward_micro_usd) === 6000 &&
    Number(clksABilled[0].json.platform_micro_usd) === 114000,
  clksABilled[0]?.json
);

// 3 concurrent stop_campaign_and_refund_escrow calls on Campaign A
await Promise.all([
  sbAdv.rpc('stop_campaign_and_refund_escrow', { p_campaign_id: campAId, p_target_status: 'completed' }),
  sbAdv.rpc('stop_campaign_and_refund_escrow', { p_campaign_id: campAId, p_target_status: 'completed' }),
  sbAdv.rpc('stop_campaign_and_refund_escrow', { p_campaign_id: campAId, p_target_status: 'completed' }),
]);

const { data: campAFinal } = await sbAdv
  .from('ad_campaigns')
  .select('human_views_count, clicks_count, spent_micro_usd, spent_cents, escrow_reserved_cents, status')
  .eq('id', campAId)
  .single();
const { data: txAfterA } = await sbAdv
  .from('ad_wallet_transactions')
  .select('tx_type, amount_cents, amount_micro_usd, balance_after_cents, escrow_after_cents, reference_id')
  .eq('ad_account_id', acc.id)
  .order('created_at', { ascending: true });
const { data: accAfterA } = await sbAdv
  .from('ad_accounts')
  .select('ad_balance_cents, escrow_reserved_cents')
  .eq('id', acc.id)
  .single();

const campADebits = (txAfterA || []).filter((t) => t.tx_type === 'debit' && t.reference_id === campAId);
const campAReleases = (txAfterA || []).filter((t) => t.tx_type === 'release' && t.reference_id === campAId);

assert(
  'Campaign A (1 viewer: 1 impression + 1 click): wallet debit is EXACTLY 605 piasters, release is 395 piasters, balance is 9,395 piasters (idempotent across 3 parallel stops)',
  Number(campAFinal?.human_views_count) === 1 &&
    Number(campAFinal?.clicks_count) === 1 &&
    Number(campAFinal?.spent_micro_usd) === 121000 &&
    Number(campAFinal?.spent_cents) === 605 &&
    campADebits.length === 1 &&
    Number(campADebits[0].amount_cents) === 605 &&
    campAReleases.length === 1 &&
    Number(campAReleases[0].amount_cents) === 395 &&
    Number(accAfterA?.ad_balance_cents) === 9395 &&
    Number(accAfterA?.escrow_reserved_cents) === 0,
  { campAFinal, campADebits, campAReleases, accAfterA }
);

// ============================================================================
// TEST CASE B: TWO DISTINCT VIEWERS (2 impressions + 2 clicks = 1,210 PIASTERS!)
// ============================================================================
const { data: campB } = await sbAdv.rpc('upsert_ad_campaign_hierarchy', {
  p_payload: {
    adAccountId: acc.id,
    submitForReview: true,
    advertiserType: 'profile',
    advertiserId: actors.adv.userId,
    advertiserName: actors.adv.fullName,
    advertiserHandle: actors.adv.handle,
    title: `Recon Two Viewers ${runUid}`,
    adSetName: 'Two Viewers Set',
    adName: 'Two Viewers Ad',
    adText: 'اختبار مستخدمين مختلفين (2 × 605 = 1210 قروش)',
    headline: 'اختبار مستخدمين',
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
    format: 'single_image',
    brandDomain: 'egygram.com',
    ctaLabel: 'عرض',
    campaignGoal: 'traffic',
    budgetType: 'lifetime',
    budgetStrategy: 'abo',
    bidStrategy: 'auto_lowest_cost',
    budgetCents: 1212,
    countries: ['EG'],
    cities: ['Cairo'],
    ageMin: 25,
    ageMax: 45,
    gender: 'male',
    placements: ['feed'],
    devices: ['mobile', 'desktop'],
    destinationUrl: 'https://egygram.com/recon-b',
  },
});
const campBId = campB.campaign_id;
await sbMod.rpc('admin_moderate_ad_campaign', {
  p_campaign_id: campBId,
  p_decision: 'approve',
  p_reason_code: 'recon_approved_b',
  p_note: 'Approved Two-Viewer Recon Test',
});

const [{ data: servedBV1 }, { data: servedBV2 }] = await Promise.all([
  sbV1.rpc('serve_targeted_ads', { p_placement: 'feed', p_country: 'EG', p_city: 'Cairo', p_device: 'mobile', p_limit: 5 }),
  sbV2.rpc('serve_targeted_ads', { p_placement: 'feed', p_country: 'EG', p_city: 'Cairo', p_device: 'desktop', p_limit: 5 }),
]);
const tokBV1 = servedBV1.find((x) => x.campaignId === campBId);
const tokBV2 = servedBV2.find((x) => x.campaignId === campBId);
await sleep(1350);

await callAdEvent('viewer1', { deliveryTokenId: tokBV1.deliveryTokenId, deliveryTokenSecret: tokBV1.deliveryTokenSecret, eventType: 'impression' });
await callAdEvent('viewer1', { deliveryTokenId: tokBV1.deliveryTokenId, deliveryTokenSecret: tokBV1.deliveryTokenSecret, eventType: 'click' });
await callAdEvent('viewer2', { deliveryTokenId: tokBV2.deliveryTokenId, deliveryTokenSecret: tokBV2.deliveryTokenSecret, eventType: 'impression' });
const v2ClickB = await callAdEvent('viewer2', { deliveryTokenId: tokBV2.deliveryTokenId, deliveryTokenSecret: tokBV2.deliveryTokenSecret, eventType: 'click' });

await sbAdv.rpc('stop_campaign_and_refund_escrow', { p_campaign_id: campBId, p_target_status: 'completed' });

const { data: campBFinal } = await sbAdv
  .from('ad_campaigns')
  .select('human_views_count, reach_count, clicks_count, spent_micro_usd, spent_cents, escrow_reserved_cents, status')
  .eq('id', campBId)
  .single();
const { data: txAll } = await sbAdv
  .from('ad_wallet_transactions')
  .select('tx_type, amount_cents, amount_micro_usd, balance_after_cents, escrow_after_cents, reference_id')
  .eq('ad_account_id', acc.id)
  .order('created_at', { ascending: true });
const { data: accFinal } = await sbAdv
  .from('ad_accounts')
  .select('ad_balance_cents, escrow_reserved_cents')
  .eq('id', acc.id)
  .single();

const campBDebits = (txAll || []).filter((t) => t.tx_type === 'debit' && t.reference_id === campBId);
const campBReleases = (txAll || []).filter((t) => t.tx_type === 'release' && t.reference_id === campBId);

assert(
  'Campaign B (2 distinct viewers: 2 impressions + 2 clicks): wallet debit is EXACTLY 1,210 piasters (2 x 605), release is 2 piasters, total conserved = 8,185 + 605 + 1,210 = 10,000',
  v2ClickB.json?.campaign_exhausted === true &&
    Number(campBFinal?.human_views_count) === 2 &&
    Number(campBFinal?.reach_count) === 2 &&
    Number(campBFinal?.clicks_count) === 2 &&
    Number(campBFinal?.spent_micro_usd) === 242000 &&
    Number(campBFinal?.spent_cents) === 1210 &&
    campBDebits.length === 1 &&
    Number(campBDebits[0].amount_cents) === 1210 &&
    campBReleases.length === 1 &&
    Number(campBReleases[0].amount_cents) === 2 &&
    Number(accFinal?.ad_balance_cents) === 8185 &&
    Number(accFinal?.escrow_reserved_cents) === 0 &&
    Number(accFinal?.ad_balance_cents) + Number(campAFinal?.spent_cents) + Number(campBFinal?.spent_cents) === 10000,
  { campBFinal, campBDebits, campBReleases, accFinal }
);

const failed = assertions.filter((a) => !a.passed);
fs.writeFileSync(
  reportJsonFile,
  JSON.stringify(
    {
      executedAt: new Date().toISOString(),
      runUid,
      adAccountId: acc.id,
      campaignAId: campAId,
      campaignBId: campBId,
      totalAssertions: assertions.length,
      passedAssertions: assertions.length - failed.length,
      failedAssertions: failed.length,
      assertions,
      allWalletTransactions: txAll,
    },
    null,
    2
  ),
  'utf8'
);
fs.unlinkSync(actorsFile);

console.log(`RECONCILIATION_AUDIT_TEST_SUMMARY total=${assertions.length} passed=${assertions.length - failed.length} failed=${failed.length}`);
if (failed.length > 0) process.exit(1);
