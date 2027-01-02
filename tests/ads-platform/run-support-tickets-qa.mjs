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

function assert(cond, label, detail = '') {
  if (cond) {
    passed += 1;
    console.log(`  [PASS] ${label}${detail ? ` — ${detail}` : ''}`);
  } else {
    failed += 1;
    console.error(`  [FAIL] ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

async function createSyntheticUser(handlePrefix) {
  const uid = crypto.randomUUID().slice(0, 6);
  const email = `${handlePrefix}_${uid}@qa-egygram.invalid`;
  const password = `QaSup#${crypto.randomUUID().slice(0, 10)}!9A`;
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
      fullName: `QA Support ${uid}`,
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

console.log('=== ENTERPRISE SUPPORT TICKETS & RLS ISOLATION QA ===');

const userA = await createSyntheticUser('qa_sup_a');
const userB = await createSyntheticUser('qa_sup_b');

const { data: accA, error: accErrA } = await userA.client.rpc('create_new_ad_account', {
  p_business_name: 'Support QA Advertiser A',
  p_country_code: 'EG',
  p_currency: 'EGP',
  p_timezone: 'Africa/Cairo',
  p_industry: 'ecommerce',
  p_tax_id: '300-222-333',
  p_accept_terms: true,
});
assert(!accErrA && Boolean(accA?.id), 'Created Ad Account for Advertiser A', accA?.account_code);

// 1. Advertiser A submits a billing support ticket
const { data: createdTck, error: createErr } = await userA.client.rpc('create_support_ticket_v1', {
  p_subject: 'استفسار اختباري حول شحن المحفظة الإعلانية',
  p_body: 'أرغب في الاستفسار عن حالة عملية الدفع التجريبية في مدير الإعلانات.',
  p_category: 'billing_payment',
  p_priority: 'high',
  p_source: 'ads_manager',
  p_ad_account_id: accA.id,
});
assert(
  !createErr && createdTck?.ok === true && String(createdTck?.ticket_code || '').startsWith('EGY-SUP-'),
  'Advertiser A created support ticket linked to Ad Account',
  createdTck?.ticket_code
);

const ticketId = createdTck.ticket_id;

// 2. Advertiser A fetches their support tickets
const { data: listA, error: listErrA } = await userA.client.rpc('get_user_support_tickets_v1', {
  p_ad_account_id: accA.id,
});
assert(
  !listErrA && Array.isArray(listA?.tickets) && listA.tickets.length === 1,
  'Advertiser A retrieves their ticket and initial message thread',
  `msgs=${listA?.tickets?.[0]?.messages?.length}`
);

// 3. Cross-Advertiser Isolation: Advertiser B CANNOT read Advertiser A's tickets via RPC or direct SELECT
const { error: listErrB } = await userB.client.rpc('get_user_support_tickets_v1', {
  p_ad_account_id: accA.id,
});
assert(Boolean(listErrB), 'Advertiser B strictly blocked from get_user_support_tickets_v1 on Account A');

const { data: directSelectB } = await userB.client
  .from('support_tickets')
  .select('id')
  .eq('id', ticketId);
assert(
  Array.isArray(directSelectB) && directSelectB.length === 0,
  'RLS blocks Advertiser B from reading Advertiser A support_tickets row'
);

const { error: replyErrB } = await userB.client.rpc('reply_support_ticket_user_v1', {
  p_ticket_id: ticketId,
  p_body: 'Unauthorized cross-account reply attempt',
});
assert(Boolean(replyErrB), 'Advertiser B strictly blocked from replying to Advertiser A ticket');

// 4. Non-admin Privilege Escalation Guard
const { error: fakeAdminInboxErr } = await userA.client.rpc('admin_get_support_tickets_v1');
assert(Boolean(fakeAdminInboxErr), 'Non-admin Advertiser A blocked from admin_get_support_tickets_v1');

const { error: fakeAdminReplyErr } = await userA.client.rpc(
  'admin_reply_and_manage_support_ticket_v1',
  {
    p_ticket_id: ticketId,
    p_body: 'Forged admin reply',
  }
);
assert(
  Boolean(fakeAdminReplyErr),
  'Non-admin Advertiser A blocked from admin_reply_and_manage_support_ticket_v1'
);

// 5. Advertiser A follow-up reply, resolve, and reopen lifecycle
const { data: repA, error: repErrA } = await userA.client.rpc('reply_support_ticket_user_v1', {
  p_ticket_id: ticketId,
  p_body: 'إضافة توضيح جديد على التذكرة قبل المراجعة.',
});
assert(!repErrA && repA?.ok === true, 'Advertiser A sends follow-up reply cleanly');

const { data: resA, error: resErrA } = await userA.client.rpc(
  'update_support_ticket_status_user_v1',
  {
    p_ticket_id: ticketId,
    p_action: 'resolve',
  }
);
assert(!resErrA && resA?.status === 'resolved', 'Advertiser A marks ticket resolved');

console.log(`\nSUMMARY: ${passed} PASSED, ${failed} FAILED`);
if (failed > 0) process.exit(1);
