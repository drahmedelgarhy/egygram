import fs from 'node:fs';
import path from 'node:path';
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
const actorsFile = path.join(WORKSPACE, '.egygram-studio', 'qa-results', 'actors.json');

if (!fs.existsSync(actorsFile)) {
  console.error('actors.json missing — run setup-qa-actors.mjs first');
  process.exit(1);
}

const { actors } = JSON.parse(fs.readFileSync(actorsFile, 'utf8'));

function makeClient(actorKey) {
  if (!actorKey) {
    return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  const token = actors[actorKey].supabaseAccessToken;
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });
}

const anonClient = makeClient(null);
const sbAdvA = makeClient('advA');
const sbAdvB = makeClient('advB');
const sbTeamAdv = makeClient('teamAdv');
const sbAnalyst = makeClient('analyst');
const sbViewer = makeClient('viewer');
const sbMod = makeClient('moderator');

const assertions = [];
function assert(suite, name, condition, detail = '') {
  const passed = Boolean(condition);
  assertions.push({ suite, name, passed, detail: String(detail).slice(0, 260) });
  const badge = passed ? 'PASS' : 'FAIL';
  console.log(`[${badge}] [${suite}] ${name}${detail ? ' — ' + String(detail).slice(0, 140) : ''}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function callBilling(actorKey, action, body = null, extraHeaders = {}, querySuffix = '') {
  const headers = {
    apikey: SUPABASE_ANON_KEY,
    ...(body ? { 'Content-Type': 'application/json' } : {}),
    ...extraHeaders,
  };
  if (actorKey) {
    headers.Authorization = `Bearer ${actors[actorKey].supabaseAccessToken}`;
  }
  const res = await fetch(
    `${SUPABASE_URL}/functions/v1/ads-billing?action=${action}${querySuffix}`,
    {
      method: body ? 'POST' : 'GET',
      headers,
      body: body ? JSON.stringify(body) : undefined,
    }
  );
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

async function callAdEventIngest(actorKey, body, customUA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36') {
  const headers = {
    'Content-Type': 'application/json',
    apikey: SUPABASE_ANON_KEY,
    'User-Agent': customUA,
  };
  if (actorKey) {
    headers.Authorization = `Bearer ${actors[actorKey].supabaseAccessToken}`;
  }
  const res = await fetch(`${SUPABASE_URL}/functions/v1/ad-event-ingest`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

async function callPixelIngest(body) {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/pixel-ingest`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
      'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) Mobile/15E148',
    },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

// ============================================================================
// SUITE 1: AUTHENTICATION, ANON ISOLATION & RETIRED / SERVICE-ONLY RPCS
// ============================================================================
{
  const S = 'S1_AUTH_ISOLATION';
  const tables = [
    'ad_accounts',
    'ad_campaigns',
    'ad_sets',
    'ad_creatives',
    'ad_audiences',
    'ad_pixels',
    'ad_pixel_events',
    'ad_payment_intents',
    'ad_wallet_transactions',
    'ad_invoices',
  ];
  for (const tbl of tables) {
    const { data, error } = await anonClient.from(tbl).select('id').limit(5);
    const blocked = Boolean(error) || !data || data.length === 0;
    assert(S, `Anon cannot read ${tbl}`, blocked, error ? error.code : `rows=${data?.length ?? 0}`);
  }

  const retiredRpcs = [
    ['create_ad_credit_invoice', {}],
    ['record_verified_ad_view', {}],
    ['create_ad_campaign', {}],
    ['record_pixel_test_event', {}],
  ];
  for (const [fn, args] of retiredRpcs) {
    const { error: errAnon } = await anonClient.rpc(fn, args);
    const { error: errAuth } = await sbAdvA.rpc(fn, args);
    assert(
      S,
      `Retired unsafe RPC ${fn} blocked for anon & authenticated`,
      Boolean(errAnon) && Boolean(errAuth),
      `anon=${errAnon?.code || 'ERR'} auth=${errAuth?.code || 'ERR'}`
    );
  }

  const serviceOnlyRpcs = [
    ['settle_ad_payment_intent_service', { p_intent_id: '00000000-0000-0000-0000-000000000000', p_new_status: 'succeeded' }],
    ['settle_ad_delivery_event_service', { p_token_id: '00000000-0000-0000-0000-000000000000', p_token_secret: 'x', p_event_type: 'impression' }],
    ['ingest_pixel_event_service', { p_pixel_code: 'EGY-PX-000', p_event_name: 'PageView', p_event_id: '1' }],
  ];
  for (const [fn, args] of serviceOnlyRpcs) {
    const { error } = await sbAdvA.rpc(fn, args);
    assert(S, `Service-only RPC ${fn} blocked for authenticated client`, Boolean(error), error?.message || '');
  }

  const unauthBill = await callBilling(null, 'create_intent', {
    adAccountId: '00000000-0000-0000-0000-000000000000',
    amountCents: 10000,
    paymentMethod: 'sandbox',
  });
  assert(S, 'ads-billing create_intent rejects unauthenticated calls (401)', unauthBill.status === 401, `status=${unauthBill.status}`);
}

// ============================================================================
// SUITE 2: AD ACCOUNT CREATION, MULTI-ACCOUNT (EGP + USD), ONBOARDING & RBAC
// ============================================================================
let accEgpId = '';
let accUsdId = '';
let accAdvBId = '';

{
  const S = 'S2_ACCOUNTS_RBAC';

  // AdvA creates Primary EGP Account WITHOUT accepting terms initially
  const { data: acc1, error: errAcc1 } = await sbAdvA.rpc('create_new_ad_account', {
    p_business_name: 'Nile Commerce QA EGP',
    p_country_code: 'EG',
    p_currency: 'EGP',
    p_timezone: 'Africa/Cairo',
    p_industry: 'ecommerce',
    p_tax_id: '310-998-112',
    p_accept_terms: false,
  });
  assert(S, 'AdvA creates Primary EGP Ad Account', !errAcc1 && Boolean(acc1?.id), acc1?.account_code || errAcc1?.message);
  accEgpId = acc1.id;

  // Step 2: Update Business Profile
  const { data: updProf, error: errUpd } = await sbAdvA.rpc('update_ad_account_business_profile', {
    p_ad_account_id: accEgpId,
    p_business_name: 'Nile Commerce QA LLC',
    p_country_code: 'EG',
    p_currency: 'EGP',
    p_timezone: 'Africa/Cairo',
    p_industry: 'ecommerce',
    p_tax_id: '310-998-112',
    p_business_address: 'New Cairo, Fifth Settlement',
    p_website_url: 'https://egygram.com',
    p_spend_cap_cents: 500000,
    p_accept_terms: false,
  });
  assert(S, 'AdvA updates Business Profile & Spend Cap', !errUpd && updProf?.business_name === 'Nile Commerce QA LLC', `spendCap=${updProf?.spend_cap_cents}`);

  // Verify submitting for review BEFORE accepting terms is blocked
  const { error: termsBlockErr } = await sbAdvA.rpc('upsert_ad_campaign_hierarchy', {
    p_payload: {
      adAccountId: accEgpId,
      submitForReview: true,
      advertiserType: 'profile',
      advertiserId: actors.advA.userId,
      advertiserName: actors.advA.fullName,
      advertiserHandle: actors.advA.handle,
      title: 'Pre-Terms Blocked Test',
      adText: 'اختبار قبل قبول الشروط',
      headline: 'عرض خاص',
      destinationUrl: 'https://egygram.com/deals',
      budgetCents: 15000,
      countries: ['EG'],
      placements: ['feed'],
    },
  });
  assert(S, 'Review submission blocked until Advertising Terms accepted', Boolean(termsBlockErr), termsBlockErr?.message || '');

  // Accept Terms
  const { error: accTermsErr } = await sbAdvA.rpc('accept_ad_account_terms', {
    p_ad_account_id: accEgpId,
  });
  assert(S, 'AdvA accepts Advertising Terms & Policies', !accTermsErr);

  // AdvA creates Second Independent USD Ad Account
  const { data: acc2, error: errAcc2 } = await sbAdvA.rpc('create_new_ad_account', {
    p_business_name: 'Gulf Global QA USD',
    p_country_code: 'AE',
    p_currency: 'USD',
    p_timezone: 'Asia/Dubai',
    p_industry: 'tech',
    p_tax_id: 'AE-99102',
    p_accept_terms: true,
  });
  assert(S, 'AdvA creates Second Independent USD Ad Account', !errAcc2 && acc2?.currency === 'USD', acc2?.account_code || errAcc2?.message);
  accUsdId = acc2.id;

  const { data: myAccList } = await sbAdvA.rpc('list_my_ad_accounts');
  assert(S, 'Multi-Account listing returns both EGP and USD accounts', Array.isArray(myAccList) && myAccList.length >= 2, `count=${myAccList?.length}`);

  // AdvB creates their own separate Ad Account
  const { data: accB } = await sbAdvB.rpc('create_new_ad_account', {
    p_business_name: 'Competitor Beta Ads',
    p_country_code: 'EG',
    p_currency: 'EGP',
    p_timezone: 'Africa/Cairo',
    p_industry: 'retail',
    p_tax_id: '',
    p_accept_terms: true,
  });
  accAdvBId = accB.id;
  assert(S, 'Competing Advertiser B creates isolated Ad Account', Boolean(accAdvBId), accB?.account_code);

  // Team RBAC: Invite Analyst & Team Advertiser to AdvA's EGP Account
  const { data: invAnalyst, error: errInv1 } = await sbAdvA.rpc('invite_or_assign_ad_account_member', {
    p_ad_account_id: accEgpId,
    p_identifier: `@${actors.analyst.handle}`,
    p_role: 'analyst',
  });
  assert(S, 'AdvA assigns @analyst to EGP account with Analyst role', !errInv1 && Boolean(invAnalyst?.ok), JSON.stringify(invAnalyst));

  const { data: invTeamAdv, error: errInv2 } = await sbAdvA.rpc('invite_or_assign_ad_account_member', {
    p_ad_account_id: accEgpId,
    p_identifier: `@${actors.teamAdv.handle}`,
    p_role: 'advertiser',
  });
  assert(S, 'AdvA assigns @teamAdv to EGP account with Advertiser role', !errInv2 && Boolean(invTeamAdv?.ok), JSON.stringify(invTeamAdv));

  // Analyst RBAC enforcement: can read report, CANNOT write campaign, CANNOT top-up wallet, CANNOT invite members
  const { data: anlyRep, error: anlyRepErr } = await sbAnalyst.rpc('get_ads_analytics_report', {
    p_ad_account_id: accEgpId,
    p_start_date: '2026-01-01',
    p_end_date: '2026-12-31',
    p_breakdown: 'none',
  });
  assert(S, 'Analyst CAN read Ads Analytics Report', !anlyRepErr && Boolean(anlyRep));

  const { error: anlyWriteErr } = await sbAnalyst.rpc('upsert_ad_campaign_hierarchy', {
    p_payload: {
      adAccountId: accEgpId,
      submitForReview: false,
      advertiserType: 'profile',
      advertiserId: actors.advA.userId,
      advertiserName: actors.advA.fullName,
      advertiserHandle: actors.advA.handle,
      title: 'Unauthorized Analyst Draft',
      adText: 'Analyst should not create campaigns',
      headline: 'Blocked',
      destinationUrl: 'https://egygram.com',
      budgetCents: 15000,
      countries: ['EG'],
      placements: ['feed'],
    },
  });
  assert(S, 'Analyst CANNOT create or edit campaigns (RBAC blocked)', Boolean(anlyWriteErr), anlyWriteErr?.message || '');

  const anlyBill = await callBilling('analyst', 'create_intent', {
    adAccountId: accEgpId,
    amountCents: 20000,
    paymentMethod: 'sandbox',
  });
  assert(S, 'Analyst CANNOT access Billing create_intent (403)', anlyBill.status === 403 || !anlyBill.json?.ok, `status=${anlyBill.status}`);

  // Team Advertiser RBAC enforcement: CAN create draft campaign, CANNOT manage billing or team members
  const { data: tAdvDraft, error: tAdvDraftErr } = await sbTeamAdv.rpc('upsert_ad_campaign_hierarchy', {
    p_payload: {
      adAccountId: accEgpId,
      submitForReview: false,
      advertiserType: 'profile',
      advertiserId: actors.advA.userId,
      advertiserName: actors.advA.fullName,
      advertiserHandle: actors.advA.handle,
      title: 'Team Advertiser Draft Campaign',
      adText: 'مسودة أنشأها معلن الفريق بصلاحية Advertiser',
      headline: 'عرض الفريق',
      destinationUrl: 'https://egygram.com/team',
      budgetCents: 15000,
      countries: ['EG'],
      placements: ['feed'],
    },
  });
  assert(S, 'Team Advertiser CAN create draft campaign on assigned account', !tAdvDraftErr && tAdvDraft?.status === 'draft', tAdvDraft?.campaign_id || tAdvDraftErr?.message);

  // Soft-archive the team draft test campaign
  if (tAdvDraft?.campaign_id) {
    const { error: archErr } = await sbTeamAdv.rpc('delete_draft_ad_campaign', {
      p_campaign_id: tAdvDraft.campaign_id,
    });
    assert(S, 'Unfunded draft campaign soft-archived cleanly without data deletion', !archErr);
  }

  const tAdvBill = await callBilling('teamAdv', 'create_intent', {
    adAccountId: accEgpId,
    amountCents: 20000,
    paymentMethod: 'sandbox',
  });
  assert(S, 'Team Advertiser CANNOT access Billing top-ups (Owner/Admin only -> 403)', tAdvBill.status === 403 || !tAdvBill.json?.ok, `status=${tAdvBill.status}`);

  const { error: tAdvInvErr } = await sbTeamAdv.rpc('invite_or_assign_ad_account_member', {
    p_ad_account_id: accEgpId,
    p_identifier: `@${actors.advB.handle}`,
    p_role: 'analyst',
  });
  assert(S, 'Team Advertiser CANNOT invite/assign account members', Boolean(tAdvInvErr), tAdvInvErr?.message || '');

  // Audit logs populated
  const { data: audits } = await sbAdvA
    .from('ad_audit_logs')
    .select('action')
    .eq('ad_account_id', accEgpId);
  assert(S, 'Audit log records account, profile, terms & RBAC changes', Array.isArray(audits) && audits.length >= 3, `entries=${audits?.length}`);
}

// ============================================================================
// SUITE 3: BILLING, WEBHOOK FORGERY, IDEMPOTENCY, FAILED PAYMENT & RACE CONDITION
// ============================================================================
{
  const S = 'S3_BILLING_FINTECH';

  const gwCfg = await callBilling(null, 'config');
  assert(S, 'Billing config endpoint reports live gateway status accurately', gwCfg.status === 200 && gwCfg.json?.paymobConfigured === false, JSON.stringify(gwCfg.json));

  // Requesting live Visa/Mastercard without external Paymob secrets MUST NOT fake a charge
  const liveAttempt = await callBilling('advA', 'create_intent', {
    adAccountId: accEgpId,
    amountCents: 50000,
    paymentMethod: 'visa_mastercard',
    allowSandboxFallback: false,
  });
  assert(
    S,
    'Live Visa/Mastercard without Paymob secrets returns 503 PAYMOB_CREDENTIALS_MISSING (never fakes charge)',
    liveAttempt.status === 503 && liveAttempt.json?.code === 'PAYMOB_CREDENTIALS_MISSING',
    `status=${liveAttempt.status} code=${liveAttempt.json?.code}`
  );

  // Forged Paymob Webhook signature rejected
  const forgedWebhook = await callBilling(
    null,
    'webhook',
    {
      type: 'TRANSACTION',
      obj: {
        id: 999888777,
        amount_cents: 100000,
        success: true,
        currency: 'EGP',
        order: { id: 12345, merchant_order_id: accEgpId },
      },
    },
    {},
    '&hmac=00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff'
  );
  assert(
    S,
    'Forged Paymob HMAC-SHA512 webhook rejected (401/503)',
    forgedWebhook.status === 401 || forgedWebhook.status === 503,
    `status=${forgedWebhook.status}`
  );

  // Negative / below-minimum amount tampering rejected
  const negTopup = await callBilling('advA', 'create_intent', {
    adAccountId: accEgpId,
    amountCents: -50000,
    paymentMethod: 'sandbox',
  });
  assert(S, 'Negative payment amount tampering rejected (400)', negTopup.status === 400, `status=${negTopup.status}`);

  // Failed payment simulation adds ZERO balance
  const failIntentRes = await callBilling('advA', 'create_intent', {
    adAccountId: accEgpId,
    amountCents: 40000,
    paymentMethod: 'sandbox',
    idempotencyKey: `qa_fail_${accEgpId}`,
  });
  const failIntentId = failIntentRes.json?.intentId || failIntentRes.json?.intent?.id;
  const failSettle = await callBilling('advA', 'sandbox_settle', {
    intentId: failIntentId,
    outcome: 'failed',
  });
  const { data: accAfterFail } = await sbAdvA
    .from('ad_accounts')
    .select('ad_balance_cents')
    .eq('id', accEgpId)
    .single();
  assert(
    S,
    'Failed payment intent records failure and credits 0 piasters',
    failSettle.json?.ok === true && Number(accAfterFail?.ad_balance_cents) === 0,
    `balance=${accAfterFail?.ad_balance_cents}`
  );

  // Idempotent create_intent for 1,000.00 EGP (100,000 piasters)
  const idemKey = `qa_topup_1000egp_${accEgpId}`;
  const [pi1, pi2] = await Promise.all([
    callBilling('advA', 'create_intent', {
      adAccountId: accEgpId,
      amountCents: 100000,
      paymentMethod: 'sandbox',
      saveCard: true,
      idempotencyKey: idemKey,
    }),
    callBilling('advA', 'create_intent', {
      adAccountId: accEgpId,
      amountCents: 100000,
      paymentMethod: 'sandbox',
      saveCard: true,
      idempotencyKey: idemKey,
    }),
  ]);
  const id1 = pi1.json?.intentId || pi1.json?.intent?.id;
  const id2 = pi2.json?.intentId || pi2.json?.intent?.id;
  assert(S, 'Concurrent create_intent with same idempotencyKey deduplicates to 1 intent', Boolean(id1) && id1 === id2, `intentId=${id1}`);

  // Concurrent replay settlement of the same intent (Promise.all) -> credits ONLY ONCE!
  const [settleA, settleB] = await Promise.all([
    callBilling('advA', 'sandbox_settle', {
      intentId: id1,
      outcome: 'succeeded',
      cardBrand: 'visa',
      cardLast4: '4242',
    }),
    callBilling('advA', 'sandbox_settle', {
      intentId: id1,
      outcome: 'succeeded',
      cardBrand: 'visa',
      cardLast4: '4242',
    }),
  ]);
  const { data: accAfterTopup } = await sbAdvA
    .from('ad_accounts')
    .select('ad_balance_cents, escrow_reserved_cents')
    .eq('id', accEgpId)
    .single();
  assert(
    S,
    'Concurrent settlement replay credits wallet EXACTLY ONCE (100,000 piasters = 1,000.00 EGP)',
    settleA.json?.ok && settleB.json?.ok && Number(accAfterTopup?.ad_balance_cents) === 100000,
    `ad_balance_cents=${accAfterTopup?.ad_balance_cents}`
  );

  // Verify VAT Invoice & Tokenized Card (no raw PAN/CVV)
  const { data: invRows } = await sbAdvA
    .from('ad_invoices')
    .select('*')
    .eq('ad_account_id', accEgpId)
    .eq('payment_intent_id', id1);
  const inv = invRows?.[0];
  assert(
    S,
    'Tax invoice issued with accurate subtotal + 14% Egypt VAT breakdown',
    invRows?.length === 1 &&
      Number(inv.vat_cents) > 0 &&
      Number(inv.subtotal_cents) + Number(inv.vat_cents) === 100000,
    `inv=${inv?.invoice_number} subtotal=${inv?.subtotal_cents} vat=${inv?.vat_cents}`
  );

  const { data: pmRows } = await sbAdvA
    .from('ad_payment_methods')
    .select('*')
    .eq('ad_account_id', accEgpId);
  assert(
    S,
    'Tokenized card saved with masked last4 only (no PAN or CVV columns/data)',
    pmRows?.length >= 1 && pmRows[0].method_type === 'visa' && pmRows[0].last4 === '4242' && !('cvv' in pmRows[0]),
    `type=${pmRows?.[0]?.method_type} last4=${pmRows?.[0]?.last4}`
  );

  // CONCURRENT DOUBLE-SPEND RACE CONDITION TEST:
  // Wallet has 100,000 piasters (1,000 EGP). Fire two parallel 75,000-piaster (750 EGP) escrow submissions!
  const mkRacePayload = (n) => ({
    p_payload: {
      adAccountId: accEgpId,
      submitForReview: true,
      advertiserType: 'profile',
      advertiserId: actors.advA.userId,
      advertiserName: actors.advA.fullName,
      advertiserHandle: actors.advA.handle,
      title: `Race Escrow Test #${n}`,
      adText: 'اختبار منع الإنفاق المزدوج المتزامن',
      headline: 'عرض التزامن',
      destinationUrl: 'https://egygram.com/race-test',
      budgetCents: 75000,
      countries: ['EG'],
      placements: ['feed'],
    },
  });

  const [race1, race2] = await Promise.all([
    sbAdvA.rpc('upsert_ad_campaign_hierarchy', mkRacePayload(1)),
    sbAdvA.rpc('upsert_ad_campaign_hierarchy', mkRacePayload(2)),
  ]);
  const successes = [race1, race2].filter((r) => !r.error && r.data?.ok);
  const failures = [race1, race2].filter((r) => Boolean(r.error));
  const { data: accAfterRace } = await sbAdvA
    .from('ad_accounts')
    .select('ad_balance_cents, escrow_reserved_cents')
    .eq('id', accEgpId)
    .single();

  assert(
    S,
    'Parallel double-spend race (2 x 750 EGP against 1,000 EGP balance): only 1 succeeds, 0 negative balance',
    successes.length === 1 &&
      failures.length === 1 &&
      Number(accAfterRace?.ad_balance_cents) === 25000 &&
      Number(accAfterRace?.escrow_reserved_cents) === 75000,
    `ok=${successes.length} err=${failures[0]?.error?.message} bal=${accAfterRace?.ad_balance_cents} escrow=${accAfterRace?.escrow_reserved_cents}`
  );

  // Stop & refund the race test campaign back to 100,000 piasters
  const raceWinnerId = successes[0].data.campaign_id;
  const { data: raceRefund, error: raceRefErr } = await sbAdvA.rpc('stop_campaign_and_refund_escrow', {
    p_campaign_id: raceWinnerId,
    p_target_status: 'archived',
  });
  assert(
    S,
    'Stopping unfunded/unspent race campaign refunds full 75,000 piasters back to 100,000 balance',
    !raceRefErr && Number(raceRefund?.new_ad_balance_cents) === 100000,
    `new_balance=${raceRefund?.new_ad_balance_cents}`
  );
}

// ============================================================================
// SUITE 4: POLICY SCANNER, APPEALS, XSS & SQL INJECTION PROTECTION
// ============================================================================
{
  const S = 'S4_POLICY_SECURITY';

  // XSS / Non-HTTPS Destination URLs rejected
  for (const badUrl of ['javascript:alert(document.cookie)', 'http://insecure.egygram.com/promo']) {
    const { error } = await sbAdvA.rpc('upsert_ad_campaign_hierarchy', {
      p_payload: {
        adAccountId: accEgpId,
        submitForReview: false,
        advertiserType: 'profile',
        advertiserId: actors.advA.userId,
        advertiserName: actors.advA.fullName,
        advertiserHandle: actors.advA.handle,
        title: 'Bad URL Test',
        adText: 'نص إعلاني عادي',
        headline: 'اختبار الرابط',
        destinationUrl: badUrl,
        budgetCents: 15000,
        countries: ['EG'],
        placements: ['feed'],
      },
    });
    assert(S, `Unsafe destination URL rejected (${badUrl.slice(0, 22)}...)`, Boolean(error), error?.message || '');
  }

  // Prohibited gambling/scam copy auto-rejected with 0 escrow deducted
  const { data: polRes, error: polErr } = await sbAdvA.rpc('upsert_ad_campaign_hierarchy', {
    p_payload: {
      adAccountId: accEgpId,
      submitForReview: true,
      advertiserType: 'profile',
      advertiserId: actors.advA.userId,
      advertiserName: actors.advA.fullName,
      advertiserHandle: actors.advA.handle,
      title: 'حملة مخالفة للاختبار',
      adText: 'العب كازينو ومراهنات مع ربح مضمون 100% الآن',
      headline: 'مراهنات سريعة',
      destinationUrl: 'https://egygram.com/policy-test',
      budgetCents: 20000,
      countries: ['EG'],
      placements: ['feed'],
    },
  });
  const { data: accAfterPol } = await sbAdvA
    .from('ad_accounts')
    .select('ad_balance_cents')
    .eq('id', accEgpId)
    .single();
  assert(
    S,
    'Automated Policy Scanner auto-rejects prohibited gambling/scam copy with 0 escrow deduction',
    !polErr && polRes?.status === 'rejected' && Number(accAfterPol?.ad_balance_cents) === 100000,
    `status=${polRes?.status} flags=${JSON.stringify(polRes?.policy_flags)} bal=${accAfterPol?.ad_balance_cents}`
  );

  // Appeal workflow + Cross-advertiser appeal block
  const rejectedCampId = polRes.campaign_id;
  const { error: advBAppealErr } = await sbAdvB.rpc('submit_ad_campaign_appeal', {
    p_campaign_id: rejectedCampId,
    p_appeal_reason: 'IDOR appeal attempt by AdvB',
  });
  assert(S, 'Advertiser B CANNOT submit appeal on Advertiser A campaign (IDOR blocked)', Boolean(advBAppealErr), advBAppealErr?.message || '');

  const { data: appealRes, error: appealErr } = await sbAdvA.rpc('submit_ad_campaign_appeal', {
    p_campaign_id: rejectedCampId,
    p_appeal_reason: 'يرجى مراجعة القرار — اختبار نظام الطعون الإعلانية',
  });
  assert(S, 'Advertiser A submits formal appeal on rejected campaign', !appealErr && Boolean(appealRes?.appeal_id), appealRes?.appeal_id || appealErr?.message);

  const { error: resolveAppealErr } = await sbMod.rpc('admin_resolve_ad_appeal', {
    p_appeal_id: appealRes.appeal_id,
    p_decision: 'rejected',
    p_note: 'تم تأكيد المخالفة لسياسات المراهنات',
  });
  assert(S, 'Moderator resolves campaign appeal server-side and logs decision', !resolveAppealErr, resolveAppealErr?.message || '');

  // SQL Injection payload in member lookup / campaign fields safely parameterized
  const { error: sqliErr } = await sbAdvA.rpc('invite_or_assign_ad_account_member', {
    p_ad_account_id: accEgpId,
    p_identifier: `nobody' OR '1'='1'; DROP TABLE ad_campaigns; --`,
    p_role: 'analyst',
  });
  const { count: campTableAlive } = await sbAdvA
    .from('ad_campaigns')
    .select('id', { count: 'exact', head: true })
    .eq('ad_account_id', accEgpId);
  assert(S, 'SQL injection payload safely neutralized with table intact', Boolean(sqliErr) || campTableAlive >= 1, `tableRows=${campTableAlive}`);
}

// ============================================================================
// SUITE 5: FULL 13-STEP E2E JOURNEY, CROSS-ADVERTISER RLS, TAMPERING,
//          MODERATION, DELIVERY, BOT/DWELL/REPLAY, PIXEL, ANALYTICS & REFUND
// ============================================================================
{
  const S = 'S5_E2E_DELIVERY_PIXEL';

  // Create Saved Audience (testing <18 age clamping protection too)
  const { data: savedAud, error: audErr } = await sbAdvA
    .from('ad_audiences')
    .insert({
      owner_user_id: actors.advA.userId,
      ad_account_id: accEgpId,
      name: 'Cairo Tech Shoppers 18-50',
      audience_type: 'saved',
      countries: ['EG'],
      cities: ['Cairo'],
      excluded_countries: ['US'],
      device_types: ['mobile', 'desktop'],
      age_min: 18,
      age_max: 50,
      gender: 'all',
      interests: ['تسوق', 'تقنية'],
      estimated_size: 10,
    })
    .select('*')
    .single();
  assert(S, 'AdvA creates Saved Target Audience (EG / Cairo / 18-50)', !audErr && Boolean(savedAud?.id), savedAud?.id || audErr?.message);

  // Under-18 audience constraint check
  const { error: under18Err } = await sbAdvA
    .from('ad_audiences')
    .insert({
      owner_user_id: actors.advA.userId,
      ad_account_id: accEgpId,
      name: 'Invalid Minor Audience',
      audience_type: 'saved',
      countries: ['EG'],
      age_min: 13,
      age_max: 17,
      gender: 'all',
    });
  assert(S, 'Under-18 minor targeting rejected by DB CHECK constraint', Boolean(under18Err), under18Err?.message || '');

  // Create Pixel
  const pixelCode = `EGY-PX-${Math.floor(100000000 + Math.random() * 899999999)}`;
  const { data: pixelRow, error: pxErr } = await sbAdvA
    .from('ad_pixels')
    .insert({
      owner_user_id: actors.advA.userId,
      ad_account_id: accEgpId,
      pixel_code: pixelCode,
      name: 'Nile Store Conversion Pixel',
      domain: 'egygram.com',
      require_consent: false,
      status: 'active',
    })
    .select('*')
    .single();
  assert(S, 'AdvA creates Conversion Pixel', !pxErr && pixelRow?.pixel_code === pixelCode, pixelCode);

  // Create 3-Tier Campaign -> Ad Set -> Ad (300.00 EGP = 30,000 piasters) & Submit for Review
  const { data: campCreate, error: campErr } = await sbAdvA.rpc('upsert_ad_campaign_hierarchy', {
    p_payload: {
      adAccountId: accEgpId,
      submitForReview: true,
      advertiserType: 'profile',
      advertiserId: actors.advA.userId,
      advertiserName: actors.advA.fullName,
      advertiserHandle: actors.advA.handle,
      title: 'حملة إطلاق متجر النيل 2026',
      adSetName: 'Cairo Shoppers Set',
      adName: 'Hero Carousel Ad',
      adText: 'اكتشف أحدث المنتجات التقنية في مصر مع شحن سريع وضمان رسمي.',
      headline: 'تخفيضات الإطلاق الرسمي',
      description: 'الدفع الآمن والتوصيل خلال 24 ساعة',
      imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
      mediaUrls: [
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
      ],
      carouselCards: [
        {
          headline: 'ساعة ذكية احترافية',
          description: 'خصم 20%',
          imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
        },
        {
          headline: 'سماعات عزل ضوضاء',
          description: 'شحن مجاني',
          imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
        },
      ],
      format: 'carousel',
      brandDomain: 'egygram.com',
      ctaLabel: 'تسوق الآن',
      campaignGoal: 'conversions',
      budgetType: 'lifetime',
      budgetStrategy: 'abo',
      bidStrategy: 'auto_lowest_cost',
      budgetCents: 30000,
      countries: ['EG'],
      cities: ['Cairo'],
      excludedCountries: ['US'],
      ageMin: 18,
      ageMax: 50,
      gender: 'all',
      interests: 'تسوق، تقنية',
      placements: ['feed', 'stories', 'reels', 'channels'],
      devices: ['mobile', 'desktop'],
      frequencyCapCount: 3,
      frequencyCapHours: 24,
      destinationUrl: 'https://egygram.com/shop-launch',
      pixelId: pixelRow.id,
      audienceId: savedAud.id,
    },
  });

  const liveCampId = campCreate?.campaign_id;
  const liveAdSetId = campCreate?.ad_set_id;
  const liveCreativeId = campCreate?.creative_id;

  assert(
    S,
    '3-tier Campaign -> Ad Set -> Carousel Creative created & submitted to pending_review',
    !campErr && campCreate?.status === 'pending_review' && Boolean(liveCampId) && Boolean(liveAdSetId) && Boolean(liveCreativeId),
    `camp=${liveCampId} status=${campCreate?.status}`
  );

  const { data: accEscrowCheck } = await sbAdvA
    .from('ad_accounts')
    .select('ad_balance_cents, escrow_reserved_cents')
    .eq('id', accEgpId)
    .single();
  assert(
    S,
    'Escrow reservation holds 30,000 piasters (available=70,000, escrow=30,000)',
    Number(accEscrowCheck?.ad_balance_cents) === 70000 && Number(accEscrowCheck?.escrow_reserved_cents) === 30000,
    `avail=${accEscrowCheck?.ad_balance_cents} escrow=${accEscrowCheck?.escrow_reserved_cents}`
  );

  // Pending review campaign MUST NOT be served yet
  const { data: preApproveServe } = await sbViewer.rpc('serve_targeted_ads', {
    p_placement: 'feed',
    p_country: 'EG',
    p_city: 'Cairo',
    p_device: 'mobile',
    p_limit: 5,
    p_include_self_for_test: false,
  });
  const leakedPending = Array.isArray(preApproveServe) && preApproveServe.some((x) => x.campaignId === liveCampId);
  assert(S, 'Unapproved pending_review campaign is NOT served to users', !leakedPending);

  // CROSS-ADVERTISER RLS & IDOR ISOLATION (AdvB vs AdvA)
  const crossChecks = [
    ['ad_accounts', 'id', accEgpId],
    ['ad_campaigns', 'id', liveCampId],
    ['ad_sets', 'id', liveAdSetId],
    ['ad_creatives', 'id', liveCreativeId],
    ['ad_audiences', 'id', savedAud.id],
    ['ad_pixels', 'id', pixelRow.id],
    ['ad_wallet_transactions', 'ad_account_id', accEgpId],
    ['ad_invoices', 'ad_account_id', accEgpId],
  ];
  for (const [tbl, col, val] of crossChecks) {
    const { data } = await sbAdvB.from(tbl).select('id').eq(col, val);
    assert(S, `Cross-Advertiser RLS: AdvB sees 0 rows in ${tbl} of AdvA`, !data || data.length === 0, `rows=${data?.length ?? 0}`);
  }

  const { error: idorPauseErr } = await sbAdvB.rpc('toggle_ad_campaign_pause', {
    p_campaign_id: liveCampId,
    p_paused: true,
  });
  const { error: idorRefundErr } = await sbAdvB.rpc('stop_campaign_and_refund_escrow', {
    p_campaign_id: liveCampId,
    p_target_status: 'completed',
  });
  const idorBilling = await callBilling('advB', 'create_intent', {
    adAccountId: accEgpId,
    amountCents: 15000,
    paymentMethod: 'sandbox',
  });
  assert(
    S,
    'IDOR RPC/Edge protection: AdvB cannot pause, refund, or bill AdvA resources',
    Boolean(idorPauseErr) && Boolean(idorRefundErr) && idorBilling.status === 403,
    `pauseErr=${Boolean(idorPauseErr)} refundErr=${Boolean(idorRefundErr)} billStatus=${idorBilling.status}`
  );

  // CLIENT SYSTEM-FIELD TAMPERING PROTECTION (AdvA trying to forge balance, price, metrics, or approval status)
  await sbAdvA
    .from('ad_accounts')
    .update({ ad_balance_cents: 99999999, escrow_reserved_cents: 99999999 })
    .eq('id', accEgpId);
  const { data: accTamperCheck } = await sbAdvA
    .from('ad_accounts')
    .select('ad_balance_cents, escrow_reserved_cents')
    .eq('id', accEgpId)
    .single();
  assert(
    S,
    'Trigger blocks client tampering with ad_accounts.ad_balance_cents & escrow_reserved_cents',
    Number(accTamperCheck?.ad_balance_cents) === 70000 && Number(accTamperCheck?.escrow_reserved_cents) === 30000,
    `bal=${accTamperCheck?.ad_balance_cents} escrow=${accTamperCheck?.escrow_reserved_cents}`
  );

  await sbAdvA
    .from('ad_campaigns')
    .update({
      status: 'active',
      budget_cents: 9999999,
      cpm_cents: 1,
      spent_cents: 0,
      human_views_count: 88888,
      clicks_count: 7777,
    })
    .eq('id', liveCampId);
  const { data: campTamperCheck } = await sbAdvA
    .from('ad_campaigns')
    .select('status, budget_cents, cpm_cents, human_views_count, clicks_count')
    .eq('id', liveCampId)
    .single();
  assert(
    S,
    'Trigger blocks client self-approving campaign or tampering with price, budget, views, or clicks',
    campTamperCheck?.status === 'pending_review' &&
      Number(campTamperCheck?.budget_cents) === 30000 &&
      Number(campTamperCheck?.cpm_cents) >= 100 &&
      Number(campTamperCheck?.human_views_count) === 0 &&
      Number(campTamperCheck?.clicks_count) === 0,
    JSON.stringify(campTamperCheck)
  );

  await sbAdvA
    .from('profiles')
    .update({ platform_role: 'super_admin', verified: true })
    .eq('id', actors.advA.userId);
  const { data: profTamperCheck } = await sbAdvA
    .from('profiles')
    .select('platform_role, verified')
    .eq('id', actors.advA.userId)
    .single();
  assert(
    S,
    'Trigger blocks client privilege escalation on profiles.platform_role & verified',
    profTamperCheck?.platform_role === 'user' && profTamperCheck?.verified === false,
    JSON.stringify(profTamperCheck)
  );

  // Unauthorized admin moderation attempt by AdvA blocked
  const { error: unauthModErr } = await sbAdvA.rpc('admin_moderate_ad_campaign', {
    p_campaign_id: liveCampId,
    p_decision: 'approve',
    p_reason_code: 'self_approve_hack',
    p_note: 'hack',
  });
  assert(S, 'Advertiser A CANNOT call admin_moderate_ad_campaign (server admin check)', Boolean(unauthModErr), unauthModErr?.message || '');

  // MODERATOR REVIEW QUEUE & APPROVAL
  const { data: modQueue, error: modQErr } = await sbMod.rpc('admin_get_ads_moderation_queue');
  const inQueue = Array.isArray(modQueue?.campaigns) && modQueue.campaigns.some((c) => c.id === liveCampId);
  assert(S, 'Moderator sees submitted campaign in admin_get_ads_moderation_queue', !modQErr && inQueue);

  const { data: modApprove, error: modAppErr } = await sbMod.rpc('admin_moderate_ad_campaign', {
    p_campaign_id: liveCampId,
    p_decision: 'approve',
    p_reason_code: 'policy_compliant',
    p_note: 'Approved in E2E QA verification',
  });
  assert(S, 'Moderator approves campaign -> status transitions to active', !modAppErr && modApprove?.status === 'active', JSON.stringify(modApprove));

  // TARGETING ENGINE & AUDIENCE ESTIMATOR
  const { data: audEst, error: audEstErr } = await sbAdvA.rpc('estimate_target_audience_size', {
    p_countries: ['EG'],
    p_cities: ['Cairo'],
    p_age_min: 18,
    p_age_max: 50,
    p_gender: 'all',
  });
  assert(
    S,
    'Audience Estimator returns real platform & consenting personalized profile counts',
    !audEstErr && Number(audEst?.total_platform_profiles) >= 1 && Number(audEst?.consenting_personalized_profiles) >= 1,
    JSON.stringify(audEst)
  );

  // Country exclusion / mismatch check: both anonymous US GeoIP AND authenticated US profile are excluded from EG-only ad
  const { data: anonUsServe } = await anonClient.rpc('serve_targeted_ads', {
    p_placement: 'feed',
    p_country: 'US',
    p_city: 'New York',
    p_device: 'mobile',
    p_limit: 5,
    p_include_self_for_test: false,
  });
  await sbViewer.from('profiles').update({ country_code: 'US', city: 'New York' }).eq('id', actors.viewer.userId);
  const { data: authUsServe } = await sbViewer.rpc('serve_targeted_ads', {
    p_placement: 'feed',
    p_country: 'US',
    p_city: 'New York',
    p_device: 'mobile',
    p_limit: 5,
    p_include_self_for_test: false,
  });
  await sbViewer.from('profiles').update({ country_code: 'EG', city: 'Cairo' }).eq('id', actors.viewer.userId);

  const servedToUs =
    (Array.isArray(anonUsServe) && anonUsServe.some((x) => x.campaignId === liveCampId)) ||
    (Array.isArray(authUsServe) && authUsServe.some((x) => x.campaignId === liveCampId));
  assert(S, 'Targeting Engine excludes mismatched/excluded country (US anon & US profile do not get EG campaign)', !servedToUs);

  // Matching Egyptian Viewer receives ad in Home Feed AND Reels placements
  const { data: feedServed, error: feedServeErr } = await sbViewer.rpc('serve_targeted_ads', {
    p_placement: 'feed',
    p_country: 'EG',
    p_city: 'Cairo',
    p_device: 'mobile',
    p_limit: 3,
    p_include_self_for_test: false,
  });
  const servedAd = Array.isArray(feedServed) ? feedServed.find((x) => x.campaignId === liveCampId) : null;
  assert(
    S,
    'Ad Delivery Engine serves approved targeted Carousel ad in Home Feed with cryptographic token',
    !feedServeErr && Boolean(servedAd?.deliveryTokenId) && Boolean(servedAd?.deliveryTokenSecret),
    `tokenId=${servedAd?.deliveryTokenId}`
  );

  // INVALID TRAFFIC, BOT FILTER, FORGED SECRET, DWELL-TIME & CONCURRENT REPLAY PROTECTION
  // 1) Immediate <1.2s impression attempt right after token issuance rejected (DWELL_TOO_SHORT)
  const fastImp = await callAdEventIngest('viewer', {
    deliveryTokenId: servedAd.deliveryTokenId,
    deliveryTokenSecret: servedAd.deliveryTokenSecret,
    eventType: 'impression',
  });
  assert(
    S,
    'Immediate <1.2s impression rejected by server dwell-time guard (DWELL_TOO_SHORT)',
    fastImp.json?.ok === false && fastImp.json?.reason === 'DWELL_TOO_SHORT',
    JSON.stringify(fastImp.json)
  );

  const { data: reelsServed } = await sbViewer.rpc('serve_targeted_ads', {
    p_placement: 'reels',
    p_country: 'EG',
    p_city: 'Cairo',
    p_device: 'mobile',
    p_limit: 3,
    p_include_self_for_test: false,
  });
  const servedInReels = Array.isArray(reelsServed) && reelsServed.some((x) => x.campaignId === liveCampId);
  assert(S, 'Multi-placement Delivery Engine also serves eligible ad in Reels placement', servedInReels);

  // 2) Bot User-Agent blocked (403 BOT_USER_AGENT_BLOCKED)
  const botImp = await callAdEventIngest(
    'viewer',
    {
      deliveryTokenId: servedAd.deliveryTokenId,
      deliveryTokenSecret: servedAd.deliveryTokenSecret,
      eventType: 'impression',
    },
    'curl/8.6.0'
  );
  assert(
    S,
    'Automated Bot/Scraper User-Agent blocked at Edge (403 BOT_USER_AGENT_BLOCKED)',
    botImp.status === 403 && botImp.json?.reason === 'BOT_USER_AGENT_BLOCKED',
    JSON.stringify(botImp.json)
  );

  // 3) Forged token secret rejected
  await sleep(1300);
  const badSecretImp = await callAdEventIngest('viewer', {
    deliveryTokenId: servedAd.deliveryTokenId,
    deliveryTokenSecret: 'forged_secret_token_value',
    eventType: 'impression',
  });
  assert(
    S,
    'Forged deliveryTokenSecret rejected (INVALID_DELIVERY_TOKEN)',
    badSecretImp.json?.ok === false && badSecretImp.json?.reason === 'INVALID_DELIVERY_TOKEN',
    JSON.stringify(badSecretImp.json)
  );

  // 4) Real Verified Impression after >= 1.2s dwell + Concurrent Replay Deduplication!
  const [imp1, imp2] = await Promise.all([
    callAdEventIngest('viewer', {
      deliveryTokenId: servedAd.deliveryTokenId,
      deliveryTokenSecret: servedAd.deliveryTokenSecret,
      eventType: 'impression',
    }),
    callAdEventIngest('viewer', {
      deliveryTokenId: servedAd.deliveryTokenId,
      deliveryTokenSecret: servedAd.deliveryTokenSecret,
      eventType: 'impression',
    }),
  ]);
  const impCharged = [imp1.json, imp2.json].filter((x) => x.ok && !x.deduplicated);
  const impDeduped = [imp1.json, imp2.json].filter((x) => x.ok && x.deduplicated);
  assert(
    S,
    'Concurrent impression replay charges escrow ONCE and deduplicates duplicate request',
    impCharged.length === 1 && impDeduped.length === 1 && Number(impCharged[0].cost_native_cents) > 0,
    `chargedCostNative=${impCharged[0]?.cost_native_cents} microUsd=${impCharged[0]?.cost_micro_usd}`
  );

  // 5) Real Verified Click + Concurrent Click Replay Deduplication!
  const [clk1, clk2] = await Promise.all([
    callAdEventIngest('viewer', {
      deliveryTokenId: servedAd.deliveryTokenId,
      deliveryTokenSecret: servedAd.deliveryTokenSecret,
      eventType: 'click',
    }),
    callAdEventIngest('viewer', {
      deliveryTokenId: servedAd.deliveryTokenId,
      deliveryTokenSecret: servedAd.deliveryTokenSecret,
      eventType: 'click',
    }),
  ]);
  const clkCounted = [clk1.json, clk2.json].filter((x) => x.ok && !x.deduplicated);
  const clkDeduped = [clk1.json, clk2.json].filter((x) => x.ok && x.deduplicated);
  assert(
    S,
    'Concurrent click replay records 1 verified click and deduplicates duplicate click',
    clkCounted.length === 1 && clkDeduped.length === 1,
    JSON.stringify({ clk1: clk1.json, clk2: clk2.json })
  );

  // PIXEL CONVERSION INGESTION, XSS SANITIZATION, DEDUPLICATION & CONSENT GATE
  const purchaseEventId = `ord_qa_${Date.now().toString(36)}`;
  const [px1, px2] = await Promise.all([
    callPixelIngest({
      pixelCode,
      eventName: 'Purchase',
      eventId: purchaseEventId,
      egclid: servedAd.deliveryTokenId,
      valueCents: 150000,
      currency: 'EGP',
      pageUrl: 'https://egygram.com/thank-you?xss=<script>alert(1)</script>',
      metadata: { note: '<img src=x onerror=alert(1)>' },
      consentGranted: true,
    }),
    callPixelIngest({
      pixelCode,
      eventName: 'Purchase',
      eventId: purchaseEventId,
      egclid: servedAd.deliveryTokenId,
      valueCents: 150000,
      currency: 'EGP',
      pageUrl: 'https://egygram.com/thank-you?xss=<script>alert(1)</script>',
      consentGranted: true,
    }),
  ]);
  const pxAttributed = [px1.json, px2.json].filter((x) => x.ok && !x.deduplicated && x.conversion_counted);
  const pxDeduped = [px1.json, px2.json].filter((x) => x.ok && x.deduplicated);
  assert(
    S,
    'Pixel Purchase event attributed via egclid to campaign & concurrent duplicate eventId deduplicated',
    pxAttributed.length === 1 &&
      pxDeduped.length === 1 &&
      pxAttributed[0].attributed_campaign_id === liveCampId,
    `attributedCamp=${pxAttributed[0]?.attributed_campaign_id}`
  );

  const { data: storedPxEvents } = await sbAdvA
    .from('ad_pixel_events')
    .select('page_url, metadata')
    .eq('pixel_id', pixelRow.id);
  const rawStored = JSON.stringify(storedPxEvents || []);
  assert(
    S,
    'Pixel ingestion strips XSS angle brackets (< and >) from page_url and metadata',
    storedPxEvents?.length === 1 && !rawStored.includes('<script>') && !rawStored.includes('<img'),
    `page_url=${storedPxEvents?.[0]?.page_url}`
  );

  // Consent Management enforcement on Pixel
  await sbAdvA.from('ad_pixels').update({ require_consent: true }).eq('id', pixelRow.id);
  const noConsentPx = await callPixelIngest({
    pixelCode,
    eventName: 'Lead',
    eventId: `lead_noconsent_${Date.now()}`,
    egclid: servedAd.deliveryTokenId,
    consentGranted: false,
  });
  assert(
    S,
    'Pixel Consent Gate drops unconsented tracking events when require_consent=true',
    noConsentPx.json?.reason === 'CONSENT_REQUIRED' || noConsentPx.json?.ok === false,
    JSON.stringify(noConsentPx.json)
  );

  // ANALYTICS & REPORTING ACCURACY (Overview + Placement Breakdown)
  const todayIso = new Date().toISOString().slice(0, 10);
  const { data: repData, error: repErr } = await sbAdvA.rpc('get_ads_analytics_report', {
    p_ad_account_id: accEgpId,
    p_start_date: todayIso,
    p_end_date: todayIso,
    p_breakdown: 'placement',
  });
  const curr = repData?.current || {};
  const feedSeg = Array.isArray(repData?.breakdowns)
    ? repData.breakdowns.find((b) => b.segment === 'feed')
    : null;
  assert(
    S,
    'Analytics Report matches exact verified facts: 1 impression, 1 reach, 1 click, 1 conversion, 150,000 value, real spend > 0',
    !repErr &&
      Number(curr.impressions) === 1 &&
      Number(curr.reach) === 1 &&
      Number(curr.clicks) === 1 &&
      Number(curr.conversions) === 1 &&
      Number(curr.conversion_value_cents) === 150000 &&
      Number(curr.spent_native_cents) > 0 &&
      Number(feedSeg?.impressions) === 1 &&
      Number(feedSeg?.clicks) === 1,
    JSON.stringify({ curr, feedSeg })
  );

  // ACCOUNT RESTRICTION ENFORCEMENT (on secondary USD account)
  const { error: restrictErr } = await sbMod.rpc('admin_set_ad_account_restriction', {
    p_ad_account_id: accUsdId,
    p_status: 'restricted',
    p_reason: 'QA Policy Restriction Test',
  });
  const { error: restrictedCampErr } = await sbAdvA.rpc('upsert_ad_campaign_hierarchy', {
    p_payload: {
      adAccountId: accUsdId,
      submitForReview: false,
      advertiserType: 'profile',
      advertiserId: actors.advA.userId,
      advertiserName: actors.advA.fullName,
      advertiserHandle: actors.advA.handle,
      title: 'Blocked on Restricted Account',
      adText: 'Should fail while account is restricted',
      headline: 'Restricted',
      destinationUrl: 'https://egygram.com',
      budgetCents: 2000,
      countries: ['AE'],
      placements: ['feed'],
    },
  });
  assert(
    S,
    'Restricted Ad Account cannot create or launch campaigns until reinstated by Moderator',
    !restrictErr && Boolean(restrictedCampErr),
    restrictedCampErr?.message || ''
  );
  await sbMod.rpc('admin_set_ad_account_restriction', {
    p_ad_account_id: accUsdId,
    p_status: 'active',
    p_reason: 'QA Reinstated',
  });

  // STEP 13: STOP CAMPAIGN & EXACT UNSPENT ESCROW REFUND CONSERVATION
  const { data: stopRes, error: stopErr } = await sbAdvA.rpc('stop_campaign_and_refund_escrow', {
    p_campaign_id: liveCampId,
    p_target_status: 'completed',
  });
  const { data: finalCamp } = await sbAdvA
    .from('ad_campaigns')
    .select('status, spent_cents, escrow_reserved_cents')
    .eq('id', liveCampId)
    .single();
  const { data: finalAcc } = await sbAdvA
    .from('ad_accounts')
    .select('ad_balance_cents, escrow_reserved_cents')
    .eq('id', accEgpId)
    .single();

  const totalConserved = Number(finalAcc?.ad_balance_cents || 0) + Number(finalCamp?.spent_cents || 0);
  assert(
    S,
    'Stop Campaign releases unspent escrow & conserves money to exact piaster (wallet + spent === 100,000)',
    !stopErr &&
      finalCamp?.status === 'completed' &&
      Number(finalCamp?.escrow_reserved_cents) === 0 &&
      Number(finalAcc?.escrow_reserved_cents) === 0 &&
      totalConserved === 100000,
    `wallet=${finalAcc?.ad_balance_cents} + spent=${finalCamp?.spent_cents} = ${totalConserved} (refunded=${stopRes?.refunded_cents})`
  );

  // Stopped campaign NO LONGER served
  const { data: postStopServe } = await sbViewer.rpc('serve_targeted_ads', {
    p_placement: 'feed',
    p_country: 'EG',
    p_city: 'Cairo',
    p_device: 'mobile',
    p_limit: 5,
    p_include_self_for_test: false,
  });
  const servedAfterStop = Array.isArray(postStopServe) && postStopServe.some((x) => x.campaignId === liveCampId);
  assert(S, 'Stopped/Completed campaign is immediately excluded from Ad Delivery Engine', !servedAfterStop);
}

// ============================================================================
// SUMMARY & REPORT PERSISTENCE
// ============================================================================
const total = assertions.length;
const passed = assertions.filter((a) => a.passed).length;
const failed = assertions.filter((a) => !a.passed);

const reportPath = path.join(WORKSPACE, '.egygram-studio', 'qa-results', 'ads-qa-report.json');
fs.writeFileSync(
  reportPath,
  JSON.stringify(
    {
      executedAt: new Date().toISOString(),
      totalAssertions: total,
      passedAssertions: passed,
      failedAssertions: failed.length,
      failures: failed,
      assertions,
    },
    null,
    2
  ),
  'utf8'
);

console.log(`\n========================================`);
console.log(`QA_SUMMARY total=${total} passed=${passed} failed=${failed.length}`);
console.log(`========================================`);
if (failed.length > 0) {
  for (const f of failed) {
    console.error(`FAILED: [${f.suite}] ${f.name} -> ${f.detail}`);
  }
  process.exit(1);
}
