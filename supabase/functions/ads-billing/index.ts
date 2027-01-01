import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-kashier-signature, x-idempotency-key",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store",
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type RequestedPaymentMethod =
  | "kashier_card"
  | "kashier_wallet"
  | "paypal"
  | "sandbox"
  | "visa_mastercard"
  | "fawry";

interface GatewayCredentials {
  kashierMerchantId: string;
  kashierApiKey: string;
  kashierSecretKey: string;
  kashierMode: "live" | "test";
  kashierDirectS2sEnabled: boolean;
  kashierConfigured: boolean;
  paypalClientId: string;
  paypalClientSecret: string;
  paypalEnv: "live" | "sandbox";
  paypalBaseUrl: string;
  paypalConfigured: boolean;
}

let cachedVaultSecrets: { expiresAtMs: number; map: Record<string, string> } | null = null;

async function resolveGatewayCredentials(
  adminClient: SupabaseClient
): Promise<GatewayCredentials> {
  let vaultMap: Record<string, string> = {};
  const now = Date.now();
  if (cachedVaultSecrets && cachedVaultSecrets.expiresAtMs > now) {
    vaultMap = cachedVaultSecrets.map;
  } else {
    const { data } = await adminClient.rpc("get_ads_billing_gateway_secrets_service");
    if (data && typeof data === "object" && !Array.isArray(data)) {
      vaultMap = data as Record<string, string>;
      cachedVaultSecrets = {
        expiresAtMs: now + 60_000,
        map: vaultMap,
      };
    }
  }

  const kashierMerchantId =
    Deno.env.get("KASHIER_MERCHANT_ID")?.trim() ||
    String(vaultMap.EGYGRAM_ADS_KASHIER_MERCHANT_ID || "").trim();
  const kashierApiKey =
    Deno.env.get("KASHIER_API_KEY")?.trim() ||
    String(vaultMap.EGYGRAM_ADS_KASHIER_API_KEY || "").trim();
  const kashierSecretKey =
    Deno.env.get("KASHIER_SECRET_KEY")?.trim() ||
    String(vaultMap.EGYGRAM_ADS_KASHIER_SECRET_KEY || "").trim();
  const rawKashierMode = (
    Deno.env.get("KASHIER_MODE")?.trim() ||
    String(vaultMap.EGYGRAM_ADS_KASHIER_MODE || "test").trim()
  ).toLowerCase();
  const kashierMode: "live" | "test" = rawKashierMode === "live" ? "live" : "test";
  const kashierDirectS2sEnabled = Deno.env.get("KASHIER_DIRECT_S2S_ENABLED") === "true";
  const kashierConfigured = Boolean(kashierMerchantId && kashierApiKey);

  const paypalClientId =
    Deno.env.get("PAYPAL_CLIENT_ID")?.trim() ||
    String(vaultMap.EGYGRAM_ADS_PAYPAL_CLIENT_ID || "").trim();
  const paypalClientSecret =
    Deno.env.get("PAYPAL_CLIENT_SECRET")?.trim() ||
    String(vaultMap.EGYGRAM_ADS_PAYPAL_CLIENT_SECRET || "").trim();
  const rawPaypalEnv = (
    Deno.env.get("PAYPAL_ENV")?.trim() ||
    String(vaultMap.EGYGRAM_ADS_PAYPAL_ENV || "sandbox").trim()
  ).toLowerCase();
  const paypalEnv: "live" | "sandbox" = rawPaypalEnv === "live" ? "live" : "sandbox";
  const paypalBaseUrl =
    paypalEnv === "live"
      ? "https://api-m.paypal.com"
      : "https://api-m.sandbox.paypal.com";
  const paypalConfigured = Boolean(paypalClientId && paypalClientSecret);

  return {
    kashierMerchantId,
    kashierApiKey,
    kashierSecretKey,
    kashierMode,
    kashierDirectS2sEnabled,
    kashierConfigured,
    paypalClientId,
    paypalClientSecret,
    paypalEnv,
    paypalBaseUrl,
    paypalConfigured,
  };
}

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function constantTimeHexEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a.trim().toLowerCase())),
    crypto.subtle.digest("SHA-256", enc.encode(b.trim().toLowerCase())),
  ]);
  const arrA = new Uint8Array(hashA);
  const arrB = new Uint8Array(hashB);
  if (arrA.length !== arrB.length) return false;
  let diff = 0;
  for (let i = 0; i < arrA.length; i += 1) {
    diff |= arrA[i] ^ arrB[i];
  }
  return diff === 0;
}

async function computeHmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function getPayPalAccessToken(
  baseUrl: string,
  clientId: string,
  clientSecret: string
): Promise<string> {
  const credentials = btoa(`${clientId}:${clientSecret}`);
  const res = await fetch(`${baseUrl}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: "grant_type=client_credentials",
  });
  if (!res.ok) {
    throw new Error(`PayPal OAuth failed (${res.status})`);
  }
  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error("Missing PayPal access_token");
  }
  return data.access_token;
}

function sanitizeReturnUrl(raw?: string): string {
  const allowed = new Set([
    "https://egygram.com",
    "https://www.egygram.com",
    "https://adsmanager.egygram.com",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ]);
  const extraRaw = Deno.env.get("ALLOWED_RETURN_ORIGINS") || "";
  for (const item of extraRaw.split(",").map((s) => s.trim()).filter(Boolean)) {
    try {
      const p = new URL(item);
      if (p.protocol === "https:" || p.protocol === "http:") {
        allowed.add(p.origin);
      }
    } catch {
      // ignore invalid origin
    }
  }
  if (raw) {
    try {
      const parsed = new URL(raw);
      if (allowed.has(parsed.origin)) {
        return parsed.origin + parsed.pathname;
      }
    } catch {
      // fallback
    }
  }
  return "https://adsmanager.egygram.com/";
}

function normalizeMethod(
  raw?: RequestedPaymentMethod
): "kashier_card" | "kashier_wallet" | "paypal" | "sandbox" {
  if (raw === "sandbox") return "sandbox";
  if (raw === "paypal") return "paypal";
  if (raw === "kashier_wallet" || raw === "fawry") return "kashier_wallet";
  return "kashier_card";
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  const url = new URL(req.url);
  const action = url.searchParams.get("action") || "create_intent";

  const gw = await resolveGatewayCredentials(adminClient);

  if (req.method === "GET" && action === "config") {
    return jsonResponse({
      ok: true,
      kashierConfigured: gw.kashierConfigured,
      kashierMode: gw.kashierMode,
      kashierDirectS2sEnabled: gw.kashierDirectS2sEnabled,
      paypalConfigured: gw.paypalConfigured,
      paypalEnv: gw.paypalEnv,
      // Public PayPal Client ID ONLY (used by official PayPal JS SDK Buttons in-modal; secret never leaves server)
      paypalClientId: gw.paypalConfigured ? gw.paypalClientId : "",
      paymobConfigured: gw.kashierConfigured || gw.paypalConfigured,
      sandboxAvailable: true,
      supportedMethods: [
        {
          id: "kashier_card",
          label: "Visa / Mastercard / Meeza (Kashier Inline 3DS)",
          liveReady: gw.kashierConfigured,
          embedMode: gw.kashierDirectS2sEnabled ? "direct_s2s" : "inline_iframe",
        },
        {
          id: "kashier_wallet",
          label: "المحافظ الذكية — فودافون كاش والمحافظ البنكية (Kashier Inline)",
          liveReady: gw.kashierConfigured,
          embedMode: "inline_iframe",
        },
        {
          id: "paypal",
          label: "PayPal Business (Inline JS SDK)",
          liveReady: gw.paypalConfigured,
          embedMode: "paypal_sdk_buttons",
        },
        {
          id: "sandbox",
          label: "Sandbox Test Wallet (Isolated QA)",
          liveReady: true,
          embedMode: "instant_sandbox",
        },
      ],
    });
  }

  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
  }

  try {
    // =========================================================================
    // 1. Kashier Server-to-Server Webhook Handler (HMAC-SHA256 Verified)
    // =========================================================================
    if (action === "webhook") {
      if (!gw.kashierApiKey) {
        return jsonResponse(
          { ok: false, error: "KASHIER_API_KEY is not configured on this server" },
          503
        );
      }

      const rawPayload = (await req.json()) as {
        event?: string;
        data?: Record<string, unknown>;
        signature?: string;
        [key: string]: unknown;
      };

      const dataObj =
        rawPayload?.data && typeof rawPayload.data === "object"
          ? (rawPayload.data as Record<string, unknown>)
          : (rawPayload as Record<string, unknown>);

      const providedSignature = String(
        req.headers.get("x-kashier-signature") ||
          req.headers.get("kashier-signature") ||
          ""
      )
        .trim()
        .toLowerCase();

      if (!providedSignature || providedSignature.length !== 64) {
        return jsonResponse(
          { ok: false, error: "Missing or malformed Kashier HMAC-SHA256 signature" },
          401
        );
      }

      // Check both original order and sorted order of signatureKeys per Kashier v2/v3 spec
      const keysInOrder = Array.isArray(dataObj.signatureKeys)
        ? (dataObj.signatureKeys as unknown[]).map((k) => String(k))
        : Object.keys(dataObj).filter(
            (k) => k !== "signature" && k !== "signatureKeys" && k !== "mode"
          );
      const keysSorted = [...keysInOrder].sort();

      let validSig = false;
      for (const keyList of [keysInOrder, keysSorted]) {
        const canonicalQuery = keyList
          .filter((k) => dataObj[k] !== undefined && dataObj[k] !== null)
          .map((k) => `${k}=${dataObj[k]}`)
          .join("&");
        if (!canonicalQuery) continue;
        const expectedSig = await computeHmacSha256Hex(gw.kashierApiKey, canonicalQuery);
        if (await constantTimeHexEqual(providedSignature, expectedSig)) {
          validSig = true;
          break;
        }
      }

      if (!validSig) {
        return jsonResponse({ ok: false, error: "Invalid Kashier HMAC signature" }, 401);
      }

      const intentRef = String(
        dataObj.merchantOrderId || dataObj.orderId || dataObj.orderReference || ""
      ).trim();

      if (!UUID_RE.test(intentRef)) {
        return jsonResponse({ ok: false, error: "Unrecognized payment intent UUID" }, 400);
      }

      const { data: intentRow } = await adminClient
        .from("ad_payment_intents")
        .select("*")
        .eq("id", intentRef)
        .maybeSingle();

      if (!intentRow) {
        return jsonResponse({ ok: false, error: "Payment intent not found" }, 404);
      }

      const webhookAmountMajor = Number(dataObj.amount ?? 0);
      const webhookAmountCents = Math.round(webhookAmountMajor * 100);
      const webhookCurrency = String(dataObj.currency || "").toUpperCase();

      if (
        !Number.isFinite(webhookAmountCents) ||
        webhookAmountCents !== Number(intentRow.amount_cents) ||
        webhookCurrency !== String(intentRow.currency).toUpperCase()
      ) {
        return jsonResponse({ ok: false, error: "Webhook amount or currency mismatch" }, 400);
      }

      const rawStatus = String(dataObj.status || "").toUpperCase();
      const eventType = String(rawPayload.event || "pay").toLowerCase();
      const isRefund =
        eventType.includes("refund") ||
        rawStatus === "REFUNDED" ||
        rawStatus === "REVERSED";
      const isSuccess =
        rawStatus === "SUCCESS" ||
        rawStatus === "CAPTURED" ||
        rawStatus === "PAID" ||
        rawStatus === "APPROVED";
      const outcome = isRefund ? "refunded" : isSuccess ? "succeeded" : "failed";

      const cardInfo =
        dataObj.card && typeof dataObj.card === "object"
          ? (dataObj.card as Record<string, unknown>)
          : {};
      const cardInfoInner =
        cardInfo.cardInfo && typeof cardInfo.cardInfo === "object"
          ? (cardInfo.cardInfo as Record<string, unknown>)
          : cardInfo;

      const maskedCard = String(
        cardInfoInner.maskedCard || dataObj.maskedCard || ""
      );
      const last4 = maskedCard.replace(/\D/g, "").slice(-4);
      const brandRaw = String(
        cardInfoInner.cardBrand || dataObj.cardBrand || dataObj.method || "visa"
      ).toLowerCase();
      const cardToken = String(
        cardInfoInner.cardDataToken || dataObj.cardDataToken || ""
      );
      const txId = String(
        dataObj.transactionId || dataObj.kashierOrderId || intentRow.id
      );

      const { data: settled, error: settleErr } = await adminClient.rpc(
        "settle_ad_payment_intent_service",
        {
          p_intent_id: intentRow.id,
          p_outcome: outcome,
          p_provider_tx_id: `kashier:${txId}`,
          p_card_brand: brandRaw,
          p_card_last4: last4,
          p_card_token_ref: cardToken,
          p_failure_reason: isSuccess
            ? ""
            : String(dataObj.messages || "تم رفض العملية من البنك عبر Kashier"),
        }
      );

      if (settleErr) {
        return jsonResponse({ ok: false, error: settleErr.message }, 500);
      }

      return jsonResponse({ ok: true, provider: "kashier", settled });
    }

    // =========================================================================
    // All non-webhook actions require an authenticated Supabase user JWT
    // =========================================================================
    const authHeader = req.headers.get("Authorization") || "";
    if (!authHeader.toLowerCase().startsWith("bearer ")) {
      return jsonResponse({ ok: false, error: "Authentication required" }, 401);
    }

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: authErr,
    } = await userClient.auth.getUser();

    if (authErr || !user) {
      return jsonResponse({ ok: false, error: "Invalid or expired authentication token" }, 401);
    }

    const body = (await req.json()) as {
      adAccountId?: string;
      amountCents?: number;
      currency?: string;
      paymentMethod?: RequestedPaymentMethod;
      saveCard?: boolean;
      idempotencyKey?: string;
      returnUrl?: string;
      allowSandboxFallback?: boolean;
      intentId?: string;
      paypalOrderId?: string;
      outcome?: "succeeded" | "failed" | "refunded";
      cardBrand?: "visa" | "mastercard" | "meeza";
      cardLast4?: string;
    };

    // =========================================================================
    // 2. Kashier Server-to-Server Upstream Order Verification (Instant Iframe Sync)
    // =========================================================================
    if (action === "verify_kashier") {
      const intentId = String(body.intentId || "").trim();
      if (!UUID_RE.test(intentId)) {
        return jsonResponse({ ok: false, error: "Valid intentId UUID is required" }, 400);
      }
      if (!gw.kashierConfigured) {
        return jsonResponse({ ok: false, error: "Kashier is not configured" }, 503);
      }

      const { data: intentRow } = await adminClient
        .from("ad_payment_intents")
        .select("*")
        .eq("id", intentId)
        .maybeSingle();

      if (!intentRow) {
        return jsonResponse({ ok: false, error: "Payment intent not found" }, 404);
      }
      if (!String(intentRow.provider).startsWith("kashier")) {
        return jsonResponse({ ok: false, error: "Intent is not a Kashier order" }, 400);
      }

      const { data: canManage } = await adminClient.rpc("can_manage_ad_account", {
        p_account_id: intentRow.ad_account_id,
        p_user_id: user.id,
      });
      if (!canManage) {
        return jsonResponse({ ok: false, error: "Forbidden: Owner or Admin role required" }, 403);
      }

      if (intentRow.status === "succeeded") {
        return jsonResponse({ ok: true, alreadySettled: true, intentId: intentRow.id });
      }

      const apiBase =
        gw.kashierMode === "live"
          ? "https://api.kashier.io"
          : "https://test-api.kashier.io";
      const authKey = gw.kashierSecretKey || gw.kashierApiKey;
      const headers: Record<string, string> = {
        Authorization: authKey,
        Accept: "application/json",
      };
      if (gw.kashierApiKey) {
        headers["api-key"] = gw.kashierApiKey;
      }

      const urlsToCheck = [
        `${apiBase}/payments/orders/${encodeURIComponent(intentRow.id)}`,
      ];
      if (intentRow.provider_intent_id && intentRow.provider_intent_id !== intentRow.id) {
        urlsToCheck.push(
          `${apiBase}/v3/payment/sessions/${encodeURIComponent(intentRow.provider_intent_id)}/payment`,
          `${apiBase}/v3/payment/sessions/${encodeURIComponent(intentRow.provider_intent_id)}`
        );
      }

      for (const checkUrl of urlsToCheck) {
        const upRes = await fetch(checkUrl, { method: "GET", headers });
        if (!upRes.ok) continue;
        const upJson = (await upRes.json().catch(() => null)) as Record<string, unknown> | null;
        if (!upJson) continue;

        const respObj =
          ((upJson.response as Record<string, unknown> | undefined)?.data as Record<string, unknown>[] | undefined)?.[0] ||
          (upJson.response as Record<string, unknown> | undefined) ||
          (upJson.data as Record<string, unknown> | undefined) ||
          upJson;

        const rawStatus = String(
          respObj.status || respObj.paymentStatus || upJson.status || ""
        )
          .trim()
          .toUpperCase();

        if (["SUCCESS", "CAPTURED", "PAID", "APPROVED"].includes(rawStatus)) {
          const paidMajor = Number(
            respObj.totalAuthorizedAmount ?? respObj.amount ?? upJson.amount ?? 0
          );
          const paidCents = Math.round(paidMajor * 100);
          const paidCurr = String(
            respObj.currency || upJson.currency || ""
          ).toUpperCase();

          if (
            paidCents !== Number(intentRow.amount_cents) ||
            paidCurr !== String(intentRow.currency).toUpperCase()
          ) {
            return jsonResponse(
              { ok: false, error: "Upstream Kashier amount or currency mismatch" },
              400
            );
          }

          const txId = String(
            respObj.transactionId || respObj._id || respObj.kashierOrderId || intentRow.id
          );

          const { data: settled, error: settleErr } = await adminClient.rpc(
            "settle_ad_payment_intent_service",
            {
              p_intent_id: intentRow.id,
              p_outcome: "succeeded",
              p_provider_tx_id: `kashier:${txId}`,
              p_card_brand: intentRow.provider === "kashier_wallet" ? "wallet" : "visa",
              p_card_last4: "",
              p_card_token_ref: "",
              p_failure_reason: "",
            }
          );

          if (settleErr) {
            return jsonResponse({ ok: false, error: settleErr.message }, 500);
          }

          return jsonResponse({
            ok: true,
            paid: true,
            intentId: intentRow.id,
            result: settled,
          });
        }
      }

      return jsonResponse({
        ok: false,
        paid: false,
        status: "pending",
        error: "العملية ما زالت بانتظار إتمام الدفع أو رمز التحقق البنكي (3D Secure).",
      });
    }

    // =========================================================================
    // 3. PayPal Server-to-Server Order Capture Verification
    // =========================================================================
    if (action === "capture_paypal") {
      const intentId = String(body.intentId || "").trim();
      if (!UUID_RE.test(intentId)) {
        return jsonResponse({ ok: false, error: "Valid intentId UUID is required" }, 400);
      }

      if (!gw.paypalConfigured) {
        return jsonResponse(
          {
            ok: false,
            code: "PAYPAL_CREDENTIALS_MISSING",
            error: "PayPal credentials are not configured on this server",
          },
          503
        );
      }

      const { data: intentRow } = await adminClient
        .from("ad_payment_intents")
        .select("*")
        .eq("id", intentId)
        .maybeSingle();

      if (!intentRow) {
        return jsonResponse({ ok: false, error: "Payment intent not found" }, 404);
      }

      if (intentRow.provider !== "paypal") {
        return jsonResponse({ ok: false, error: "Intent is not a PayPal order" }, 400);
      }

      const { data: canManage } = await adminClient.rpc("can_manage_ad_account", {
        p_account_id: intentRow.ad_account_id,
        p_user_id: user.id,
      });
      if (!canManage) {
        return jsonResponse({ ok: false, error: "Forbidden: Owner or Admin role required" }, 403);
      }

      if (intentRow.status === "succeeded") {
        return jsonResponse({
          ok: true,
          alreadySettled: true,
          intentId: intentRow.id,
        });
      }

      const paypalOrderId = String(
        body.paypalOrderId || intentRow.provider_intent_id || ""
      ).trim();
      if (!paypalOrderId) {
        return jsonResponse({ ok: false, error: "Missing PayPal order ID" }, 400);
      }

      const accessToken = await getPayPalAccessToken(
        gw.paypalBaseUrl,
        gw.paypalClientId,
        gw.paypalClientSecret
      );

      const captureRes = await fetch(
        `${gw.paypalBaseUrl}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      let ppPayload = (await captureRes.json()) as {
        id?: string;
        status?: string;
        payer?: { email_address?: string; payer_id?: string };
        purchase_units?: {
          payments?: {
            captures?: {
              id?: string;
              status?: string;
              amount?: { currency_code?: string; value?: string };
            }[];
          };
        }[];
      };

      if (!captureRes.ok) {
        const checkRes = await fetch(
          `${gw.paypalBaseUrl}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}`,
          {
            method: "GET",
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        );
        if (!checkRes.ok) {
          return jsonResponse(
            { ok: false, error: `PayPal capture verification failed (${captureRes.status})` },
            400
          );
        }
        ppPayload = await checkRes.json();
      }

      const captureObj = ppPayload.purchase_units?.[0]?.payments?.captures?.[0];
      const orderCompleted =
        ppPayload.status === "COMPLETED" && captureObj?.status === "COMPLETED";

      if (!orderCompleted || !captureObj?.amount) {
        return jsonResponse(
          { ok: false, error: "PayPal order has not been approved or completed yet" },
          400
        );
      }

      const capturedUsdCents = Math.round(Number(captureObj.amount.value || "0") * 100);
      const capturedCurrency = String(captureObj.amount.currency_code || "").toUpperCase();

      if (
        capturedCurrency !== "USD" ||
        capturedUsdCents !== Number(intentRow.usd_equivalent_cents)
      ) {
        return jsonResponse(
          { ok: false, error: "PayPal captured amount or currency mismatch" },
          400
        );
      }

      const payerRef =
        ppPayload.payer?.email_address || ppPayload.payer?.payer_id || paypalOrderId;

      const { data: settled, error: settleErr } = await adminClient.rpc(
        "settle_ad_payment_intent_service",
        {
          p_intent_id: intentRow.id,
          p_outcome: "succeeded",
          p_provider_tx_id: `paypal:${captureObj.id || paypalOrderId}`,
          p_card_brand: "paypal",
          p_card_last4: "",
          p_card_token_ref: payerRef,
          p_failure_reason: "",
        }
      );

      if (settleErr) {
        return jsonResponse({ ok: false, error: settleErr.message }, 500);
      }

      return jsonResponse({
        ok: true,
        mode: "paypal_captured",
        intentId: intentRow.id,
        result: settled,
      });
    }

    // =========================================================================
    // 4. Isolated Sandbox Settlement Action (Strictly provider === 'sandbox' ONLY)
    // =========================================================================
    if (action === "sandbox_settle") {
      const intentId = String(body.intentId || "").trim();
      if (!UUID_RE.test(intentId)) {
        return jsonResponse({ ok: false, error: "Valid intentId UUID is required" }, 400);
      }

      const { data: intentRow } = await adminClient
        .from("ad_payment_intents")
        .select("*")
        .eq("id", intentId)
        .maybeSingle();

      if (!intentRow) {
        return jsonResponse({ ok: false, error: "Payment intent not found" }, 404);
      }

      if (intentRow.provider !== "sandbox") {
        return jsonResponse(
          {
            ok: false,
            error:
              "Live Kashier/PayPal payment intents can only be settled by verified server webhooks or upstream capture verification",
          },
          403
        );
      }

      const { data: canManage } = await adminClient.rpc("can_manage_ad_account", {
        p_account_id: intentRow.ad_account_id,
        p_user_id: user.id,
      });
      if (!canManage) {
        return jsonResponse({ ok: false, error: "Forbidden: Owner or Admin role required" }, 403);
      }

      const outcome =
        body.outcome === "failed" || body.outcome === "refunded" ? body.outcome : "succeeded";
      const cleanLast4 = String(body.cardLast4 || "4242")
        .replace(/\D/g, "")
        .slice(0, 4)
        .padStart(4, "4");
      const brand =
        body.cardBrand === "mastercard"
          ? "mastercard"
          : body.cardBrand === "meeza"
            ? "meeza"
            : "visa";

      const { data: settled, error: settleErr } = await adminClient.rpc(
        "settle_ad_payment_intent_service",
        {
          p_intent_id: intentRow.id,
          p_outcome: outcome,
          p_provider_tx_id: `sandbox_tx_${intentRow.id.slice(0, 12)}`,
          p_card_brand: brand,
          p_card_last4: cleanLast4,
          p_card_token_ref: `tok_sandbox_${brand}_${cleanLast4}`,
          p_failure_reason: outcome === "failed" ? "محاكاة رفض البطاقة البنكية (Sandbox)" : "",
        }
      );

      if (settleErr) {
        return jsonResponse({ ok: false, error: settleErr.message }, 400);
      }

      return jsonResponse({
        ok: true,
        mode: "sandbox",
        intentId: intentRow.id,
        result: settled,
      });
    }

    // =========================================================================
    // 5. Create Payment Intent (Kashier Inline / PayPal Inline SDK / Sandbox)
    // =========================================================================
    if (action === "create_intent") {
      const adAccountId = String(body.adAccountId || "").trim();
      if (!UUID_RE.test(adAccountId)) {
        return jsonResponse({ ok: false, error: "Valid adAccountId is required" }, 400);
      }

      const { data: canManage } = await adminClient.rpc("can_manage_ad_account", {
        p_account_id: adAccountId,
        p_user_id: user.id,
      });
      if (!canManage) {
        return jsonResponse(
          { ok: false, error: "Forbidden: Only Ad Account Owners and Admins can manage billing" },
          403
        );
      }

      const { data: accRow } = await adminClient
        .from("ad_accounts")
        .select("*")
        .eq("id", adAccountId)
        .maybeSingle();

      if (!accRow) {
        return jsonResponse({ ok: false, error: "Ad Account not found" }, 404);
      }
      if (accRow.status !== "active") {
        return jsonResponse(
          { ok: false, error: "Cannot fund a restricted or paused Ad Account" },
          403
        );
      }

      const accountCurrency =
        String(accRow.currency || "EGP").toUpperCase() === "USD" ? "USD" : "EGP";
      const rawAmount = Number(body.amountCents);
      if (!Number.isFinite(rawAmount) || !Number.isInteger(rawAmount)) {
        return jsonResponse({ ok: false, error: "amountCents must be a valid integer" }, 400);
      }

      const minCents = accountCurrency === "EGP" ? 10000 : 1000;
      const maxCents = accountCurrency === "EGP" ? 50000000 : 1000000;
      if (rawAmount < minCents || rawAmount > maxCents) {
        return jsonResponse(
          {
            ok: false,
            error:
              accountCurrency === "EGP"
                ? "المبلغ يجب أن يكون بين 100 ج.م و 500,000 ج.م"
                : "Amount must be between $10.00 and $10,000.00",
          },
          400
        );
      }

      const normalizedMethod = normalizeMethod(body.paymentMethod);

      if (
        (normalizedMethod === "kashier_card" || normalizedMethod === "kashier_wallet") &&
        !gw.kashierConfigured &&
        !body.allowSandboxFallback
      ) {
        return jsonResponse(
          {
            ok: false,
            code: "KASHIER_CREDENTIALS_MISSING",
            kashierConfigured: false,
            paypalConfigured: gw.paypalConfigured,
            error: "مفاتيح Kashier غير مفعلة على الخادم حالياً.",
          },
          503
        );
      }

      if (normalizedMethod === "paypal" && !gw.paypalConfigured && !body.allowSandboxFallback) {
        return jsonResponse(
          {
            ok: false,
            code: "PAYPAL_CREDENTIALS_MISSING",
            kashierConfigured: gw.kashierConfigured,
            paypalConfigured: false,
            error: "مفاتيح PayPal غير مفعلة على الخادم حالياً.",
          },
          503
        );
      }

      const rawIdemInput = String(
        body.idempotencyKey || req.headers.get("x-idempotency-key") || ""
      ).trim();
      const rawIdem = rawIdemInput || `auto_${crypto.randomUUID()}`;
      if (rawIdem.length < 6 || rawIdem.length > 120) {
        return jsonResponse(
          { ok: false, error: "idempotencyKey (6..120 chars) is required" },
          400
        );
      }
      const scopedIdempotencyKey = `${adAccountId}:${rawIdem}`;

      const { data: existingIntent } = await adminClient
        .from("ad_payment_intents")
        .select("*")
        .eq("idempotency_key", scopedIdempotencyKey)
        .maybeSingle();

      if (existingIntent) {
        return jsonResponse({
          ok: true,
          deduplicated: true,
          mode:
            existingIntent.provider === "sandbox"
              ? "sandbox"
              : existingIntent.provider === "paypal"
                ? "paypal_inline"
                : "kashier_inline",
          kashierConfigured: gw.kashierConfigured,
          paypalConfigured: gw.paypalConfigured,
          paypalClientId: gw.paypalConfigured ? gw.paypalClientId : "",
          intentId: existingIntent.id,
          paypalOrderId:
            existingIntent.provider === "paypal" ? existingIntent.provider_intent_id : undefined,
          embedUrl: existingIntent.checkout_url || "",
          checkoutUrl: existingIntent.checkout_url || "",
          intent: existingIntent,
        });
      }

      const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      const { count: pendingCount } = await adminClient
        .from("ad_payment_intents")
        .select("id", { count: "exact", head: true })
        .eq("ad_account_id", adAccountId)
        .in("status", ["requires_payment_method", "pending_3ds", "pending_fawry"])
        .gte("created_at", tenMinAgo);

      if ((pendingCount || 0) >= 15) {
        return jsonResponse(
          { ok: false, error: "Too many pending payment intents. Please wait a few minutes." },
          429
        );
      }

      const { data: settingsRow } = await adminClient
        .from("platform_settings")
        .select("usd_to_egp_rate")
        .eq("id", "global")
        .maybeSingle();
      const fxRate = Math.max(1, Math.min(1000, Number(settingsRow?.usd_to_egp_rate) || 50));

      const usdEquivalentCents =
        accountCurrency === "USD" ? rawAmount : Math.max(100, Math.round(rawAmount / fxRate));

      let resolvedProvider: "kashier_card" | "kashier_wallet" | "paypal" | "sandbox" = "sandbox";
      if (normalizedMethod === "kashier_card" && gw.kashierConfigured) {
        resolvedProvider = "kashier_card";
      } else if (normalizedMethod === "kashier_wallet" && gw.kashierConfigured) {
        resolvedProvider = "kashier_wallet";
      } else if (normalizedMethod === "paypal" && gw.paypalConfigured) {
        resolvedProvider = "paypal";
      }

      const intentCurrency = resolvedProvider === "paypal" ? "USD" : accountCurrency;
      const intentAmountCents =
        resolvedProvider === "paypal" ? usdEquivalentCents : rawAmount;

      const initialStatus =
        resolvedProvider === "sandbox" ? "requires_payment_method" : "pending_3ds";

      const cleanReturnUrl = sanitizeReturnUrl(body.returnUrl);

      const { data: insertedRaw, error: insertErr } = await adminClient
        .from("ad_payment_intents")
        .insert({
          ad_account_id: adAccountId,
          owner_user_id: accRow.owner_user_id,
          provider: resolvedProvider,
          amount_cents: intentAmountCents,
          currency: intentCurrency,
          usd_equivalent_cents: usdEquivalentCents,
          status: initialStatus,
          save_card: Boolean(body.saveCard),
          idempotency_key: scopedIdempotencyKey,
          metadata: {
            initiated_by: user.id,
            requested_method: normalizedMethod,
            account_currency: accountCurrency,
            requested_native_cents: rawAmount,
            fx_rate_egp: fxRate,
            return_url: cleanReturnUrl,
          },
        })
        .select("*")
        .single();

      if (insertErr && insertErr.code === "23505") {
        const { data: conflictIntent } = await adminClient
          .from("ad_payment_intents")
          .select("*")
          .eq("idempotency_key", scopedIdempotencyKey)
          .maybeSingle();

        if (conflictIntent) {
          return jsonResponse({
            ok: true,
            deduplicated: true,
            mode:
              conflictIntent.provider === "sandbox"
                ? "sandbox"
                : conflictIntent.provider === "paypal"
                  ? "paypal_inline"
                  : "kashier_inline",
            kashierConfigured: gw.kashierConfigured,
            paypalConfigured: gw.paypalConfigured,
            paypalClientId: gw.paypalConfigured ? gw.paypalClientId : "",
            intentId: conflictIntent.id,
            embedUrl: conflictIntent.checkout_url || "",
            checkoutUrl: conflictIntent.checkout_url || "",
            intent: conflictIntent,
          });
        }
      }

      if (insertErr || !insertedRaw) {
        return jsonResponse(
          { ok: false, error: insertErr?.message || "Failed to create payment intent" },
          500
        );
      }

      // A) Live Kashier Embedded Inline Session (v3 Payment Sessions + Signed Frame URL fallback)
      if (resolvedProvider === "kashier_card" || resolvedProvider === "kashier_wallet") {
        const amountStr = (intentAmountCents / 100).toFixed(2);
        const allowedMethods = resolvedProvider === "kashier_wallet" ? "wallet" : "card";
        const webhookUrl = `${supabaseUrl}/functions/v1/ads-billing?action=webhook`;
        const sep = cleanReturnUrl.includes("?") ? "&" : "?";
        const inlineRedirect = `${cleanReturnUrl}${sep}kashier_ads_done=1&intent_id=${insertedRaw.id}`;

        let embedUrl = "";
        let sessionId = insertedRaw.id;

        if (gw.kashierSecretKey) {
          const kashierApiHost =
            gw.kashierMode === "live"
              ? "https://api.kashier.io"
              : "https://test-api.kashier.io";

          const sessionRes = await fetch(`${kashierApiHost}/v3/payment/sessions`, {
            method: "POST",
            headers: {
              Authorization: gw.kashierSecretKey,
              "api-key": gw.kashierApiKey,
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify({
              expireAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
              maxFailureAttempts: 3,
              amount: amountStr,
              currency: intentCurrency,
              order: insertedRaw.id,
              merchantId: gw.kashierMerchantId,
              merchantRedirect: inlineRedirect,
              serverWebhook: webhookUrl,
              display: "ar",
              type: "one-time",
              allowedMethods,
              iframeBackgroundColor: "#0F172A",
              brandColor: "#1D4ED8",
              customer: {
                reference: user.id,
                email: user.email || "ads@egygram.com",
              },
            }),
          });

          if (sessionRes.ok) {
            const sessionJson = (await sessionRes.json().catch(() => ({}))) as {
              _id?: string;
              sessionUrl?: string;
              response?: { _id?: string; sessionUrl?: string };
            };
            const resolvedUrl =
              sessionJson.sessionUrl || sessionJson.response?.sessionUrl || "";
            if (resolvedUrl) {
              embedUrl = resolvedUrl;
              sessionId =
                sessionJson._id || sessionJson.response?._id || insertedRaw.id;
            }
          }
        }

        if (!embedUrl) {
          const hashPath = `/?payment=${gw.kashierMerchantId}.${insertedRaw.id}.${amountStr}.${intentCurrency}`;
          const hash = await computeHmacSha256Hex(gw.kashierApiKey, hashPath);
          const query = new URLSearchParams({
            merchantId: gw.kashierMerchantId,
            orderId: insertedRaw.id,
            amount: amountStr,
            currency: intentCurrency,
            hash,
            mode: gw.kashierMode,
            merchantRedirect: inlineRedirect,
            serverWebhook: webhookUrl,
            allowedMethods,
            display: "ar",
          });
          embedUrl = `https://checkout.kashier.io/?${query.toString()}`;
        }

        await adminClient
          .from("ad_payment_intents")
          .update({
            provider_intent_id: sessionId,
            checkout_url: embedUrl,
          })
          .eq("id", insertedRaw.id);

        return jsonResponse({
          ok: true,
          mode: "kashier_inline",
          embedMode: gw.kashierDirectS2sEnabled ? "direct_s2s" : "inline_iframe",
          kashierConfigured: true,
          intentId: insertedRaw.id,
          embedUrl,
          checkoutUrl: embedUrl,
          amountCents: intentAmountCents,
          currency: intentCurrency,
          usdEquivalentCents,
        });
      }

      // B) Live PayPal Orders v2 Inline SDK Checkout
      if (resolvedProvider === "paypal") {
        const accessToken = await getPayPalAccessToken(
          gw.paypalBaseUrl,
          gw.paypalClientId,
          gw.paypalClientSecret
        );
        const sep = cleanReturnUrl.includes("?") ? "&" : "?";
        const successReturn = `${cleanReturnUrl}${sep}paypal_ads_capture=1&intent_id=${insertedRaw.id}`;
        const cancelReturn = `${cleanReturnUrl}${sep}paypal_ads_cancel=1&intent_id=${insertedRaw.id}`;

        const ppRes = await fetch(`${gw.paypalBaseUrl}/v2/checkout/orders`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
            "PayPal-Request-Id": `egy_ads_${insertedRaw.id}`,
          },
          body: JSON.stringify({
            intent: "CAPTURE",
            purchase_units: [
              {
                reference_id: insertedRaw.id,
                custom_id: insertedRaw.id,
                invoice_id: insertedRaw.id,
                description: `Egygram Ads Wallet Credit (${accRow.account_code})`,
                amount: {
                  currency_code: "USD",
                  value: (usdEquivalentCents / 100).toFixed(2),
                },
              },
            ],
            application_context: {
              brand_name: "Egygram Ads Manager",
              locale: "ar-EG",
              user_action: "PAY_NOW",
              shipping_preference: "NO_SHIPPING",
              return_url: successReturn,
              cancel_url: cancelReturn,
            },
          }),
        });

        const ppOrder = (await ppRes.json()) as {
          id?: string;
          links?: { rel: string; href: string }[];
        };

        const approveUrl = ppOrder.links?.find((l) => l.rel === "approve")?.href || "";
        if (!ppRes.ok || !ppOrder.id) {
          await adminClient
            .from("ad_payment_intents")
            .update({
              status: "failed",
              failure_reason: `PayPal order creation error (${ppRes.status})`,
            })
            .eq("id", insertedRaw.id);

          return jsonResponse(
            { ok: false, error: `PayPal order creation failed (${ppRes.status})` },
            502
          );
        }

        await adminClient
          .from("ad_payment_intents")
          .update({
            provider_intent_id: ppOrder.id,
            checkout_url: approveUrl,
          })
          .eq("id", insertedRaw.id);

        return jsonResponse({
          ok: true,
          mode: "paypal_inline",
          embedMode: "paypal_sdk_buttons",
          paypalConfigured: true,
          paypalClientId: gw.paypalClientId,
          intentId: insertedRaw.id,
          paypalOrderId: ppOrder.id,
          checkoutUrl: approveUrl,
          amountCents: intentAmountCents,
          currency: intentCurrency,
          usdEquivalentCents,
        });
      }

      // C) Isolated Sandbox QA Intent
      return jsonResponse({
        ok: true,
        mode: "sandbox",
        kashierConfigured: gw.kashierConfigured,
        paypalConfigured: gw.paypalConfigured,
        intentId: insertedRaw.id,
        intent: insertedRaw,
        amountCents: rawAmount,
        currency: accountCurrency,
        usdEquivalentCents,
      });
    }

    return jsonResponse({ ok: false, error: "Unsupported billing action" }, 400);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Billing internal error";
    return jsonResponse({ ok: false, error: message }, 500);
  }
});
