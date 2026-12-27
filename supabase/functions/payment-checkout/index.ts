import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store",
};

interface PackBaseSpec {
  purpose: "stars_topup" | "ad_credit";
  usdCents: number;
  starsAmount: number;
  label: string;
}

const AUTHORITATIVE_PACKS: Record<string, PackBaseSpec> = {
  stars_250: {
    purpose: "stars_topup",
    usdCents: 499,
    starsAmount: 250,
    label: "Egygram 250 Stars Pack",
  },
  stars_1000: {
    purpose: "stars_topup",
    usdCents: 1799,
    starsAmount: 1000,
    label: "Egygram 1000 Stars Pack",
  },
  stars_2500: {
    purpose: "stars_topup",
    usdCents: 3999,
    starsAmount: 2500,
    label: "Egygram 2500 Stars Pack",
  },
};

const FALLBACK_RETURN_URL = "https://egygram.com/";

function parseAllowedReturnOrigins(): {
  allowedOrigins: Set<string>;
  defaultReturnUrl: string;
} {
  const defaultAllowed = [
    "https://egygram.com",
    "https://www.egygram.com",
    "https://drahmedelgarhy.github.io",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ];
  const extraRaw = Deno.env.get("ALLOWED_RETURN_ORIGINS") || "";
  const normalizedExtra: string[] = [];

  for (const entry of extraRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)) {
    try {
      const parsed = new URL(entry);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        normalizedExtra.push(parsed.origin);
      }
    } catch {
      // Ignore malformed origin entry
    }
  }

  const allowedOrigins = new Set([...defaultAllowed, ...normalizedExtra]);

  const explicitDefault = Deno.env.get("DEFAULT_RETURN_URL")?.trim() || "";
  if (explicitDefault) {
    try {
      const parsedDefault = new URL(explicitDefault);
      if (allowedOrigins.has(parsedDefault.origin)) {
        return {
          allowedOrigins,
          defaultReturnUrl: parsedDefault.origin + parsedDefault.pathname,
        };
      }
    } catch {
      // Fall through to safe default
    }
  }

  const primaryCustomHttps = normalizedExtra.find((origin) => origin.startsWith("https://"));
  return {
    allowedOrigins,
    defaultReturnUrl: primaryCustomHttps ? primaryCustomHttps + "/" : FALLBACK_RETURN_URL,
  };
}

function sanitizeReturnUrl(raw?: string): string {
  const { allowedOrigins, defaultReturnUrl } = parseAllowedReturnOrigins();

  if (!raw) return defaultReturnUrl;
  try {
    const parsed = new URL(raw);
    if (allowedOrigins.has(parsed.origin)) {
      return parsed.origin + parsed.pathname;
    }
  } catch {
    // Fallback to safe production URL
  }
  return defaultReturnUrl;
}

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function computeHmacSha256Hex(secret: string, message: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function getPayPalAccessToken(
  baseUrl: string,
  clientId: string,
  clientSecret: string
): Promise<string> {
  const credentials = btoa(clientId + ":" + clientSecret);
  const res = await fetch(baseUrl + "/v1/oauth2/token", {
    method: "POST",
    headers: {
      Authorization: "Basic " + credentials,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  if (!res.ok) {
    throw new Error("PayPal auth failed (" + res.status + ")");
  }
  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) throw new Error("Missing PayPal access_token");
  return data.access_token;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
  }

  // Payments are strictly App Store & Google Play In-App Purchase only unless explicitly re-enabled
  if (Deno.env.get("ENABLE_WEB_DIRECT_CHECKOUT") !== "true") {
    return jsonResponse(
      {
        ok: false,
        mode: "app_iap_only",
        error:
          "Purchases of Stars and content promotion are available exclusively inside the Egygram mobile app via Apple App Store and Google Play.",
      },
      410
    );
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const authHeader = req.headers.get("Authorization") || "";

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: authErr,
    } = await userClient.auth.getUser();

    if (authErr || !user) {
      return jsonResponse({ ok: false, error: "Authentication required" }, 401);
    }

    const body = (await req.json()) as {
      provider?: "paypal" | "kashier";
      purpose?: "stars_topup" | "ad_credit";
      packId?: string;
      customUsdCents?: number;
      returnUrl?: string;
    };

    const provider = body.provider === "kashier" ? "kashier" : "paypal";
    const packId = body.packId || "stars_250";
    const returnUrl = sanitizeReturnUrl(body.returnUrl);

    let baseSpec: PackBaseSpec | undefined = AUTHORITATIVE_PACKS[packId];
    if (!baseSpec && packId === "ad_custom") {
      if (body.customUsdCents !== undefined && !Number.isFinite(body.customUsdCents)) {
        return jsonResponse({ ok: false, error: "Invalid custom amount" }, 400);
      }
      const rawCents = body.customUsdCents !== undefined ? body.customUsdCents : 5000;
      const usdCents = Math.min(100000, Math.max(1000, Math.round(rawCents)));
      baseSpec = {
        purpose: "ad_credit",
        usdCents,
        starsAmount: 0,
        label: "Egygram Ad Campaign Credit",
      };
    }

    if (!baseSpec) {
      return jsonResponse({ ok: false, error: "Invalid payment pack" }, 400);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // Read dynamic USD -> EGP exchange rate from platform_settings (configurable via #/admin)
    const { data: settingsRow } = await adminClient
      .from("platform_settings")
      .select("usd_to_egp_rate")
      .eq("id", "global")
      .maybeSingle();

    const parsedFxRate = Number(settingsRow?.usd_to_egp_rate);
    const usdToEgpRate =
      Number.isFinite(parsedFxRate) && parsedFxRate >= 1 && parsedFxRate <= 1000
        ? parsedFxRate
        : 50;

    const spec = {
      ...baseSpec,
      egpPiasters: Math.max(100, Math.round(baseSpec.usdCents * usdToEgpRate)),
    };

    // Rate-limit pending order creation per user (max 10 pending orders in 10 minutes)
    const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { count: recentPendingCount, error: countErr } = await adminClient
      .from("payment_orders")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "pending")
      .gte("created_at", tenMinAgo);

    if (!countErr && (recentPendingCount ?? 0) >= 10) {
      return jsonResponse(
        { ok: false, error: "Rate limit exceeded: too many pending orders in the last 10 minutes" },
        429
      );
    }

    const currency = provider === "kashier" ? "EGP" : "USD";
    const amountCents = provider === "kashier" ? spec.egpPiasters : spec.usdCents;

    const { data: orderRow, error: orderErr } = await adminClient
      .from("payment_orders")
      .insert({
        user_id: user.id,
        provider,
        purpose: spec.purpose,
        amount_cents: amountCents,
        currency,
        stars_amount: spec.starsAmount,
        status: "pending",
        metadata: { packId, label: spec.label, usdToEgpRate },
      })
      .select("*")
      .single();

    if (orderErr || !orderRow) {
      return jsonResponse({ ok: false, error: orderErr?.message || "Order creation failed" }, 500);
    }

    if (provider === "paypal") {
      const clientId = Deno.env.get("PAYPAL_CLIENT_ID")?.trim() || "";
      const clientSecret = Deno.env.get("PAYPAL_CLIENT_SECRET")?.trim() || "";
      const paypalEnv = Deno.env.get("PAYPAL_ENV") === "live" ? "live" : "sandbox";
      const baseUrl =
        paypalEnv === "live"
          ? "https://api-m.paypal.com"
          : "https://api-m.sandbox.paypal.com";

      if (!clientId || !clientSecret) {
        return jsonResponse({
          ok: true,
          mode: "pending_gateway_keys",
          provider: "paypal",
          orderId: orderRow.id,
          message: "Order saved; add PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET to activate PayPal.",
        });
      }

      const token = await getPayPalAccessToken(baseUrl, clientId, clientSecret);
      const separator = returnUrl.includes("?") ? "&" : "?";
      const successReturn = returnUrl + separator + "paypal_capture=1&order_id=" + orderRow.id;
      const cancelReturn = returnUrl + separator + "paypal_cancel=1&order_id=" + orderRow.id;

      const ppRes = await fetch(baseUrl + "/v2/checkout/orders", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          intent: "CAPTURE",
          purchase_units: [
            {
              reference_id: orderRow.id,
              description: spec.label,
              amount: {
                currency_code: "USD",
                value: (spec.usdCents / 100).toFixed(2),
              },
            },
          ],
          application_context: {
            brand_name: "Egygram",
            user_action: "PAY_NOW",
            return_url: successReturn,
            cancel_url: cancelReturn,
          },
        }),
      });

      const ppOrder = (await ppRes.json()) as {
        id?: string;
        links?: { rel: string; href: string }[];
      };

      const approveUrl = ppOrder.links?.find((l) => l.rel === "approve")?.href;
      if (!ppRes.ok || !ppOrder.id || !approveUrl) {
        return jsonResponse({ ok: false, error: "PayPal order initialization failed" }, 502);
      }

      await adminClient
        .from("payment_orders")
        .update({
          provider_order_id: ppOrder.id,
          checkout_url: approveUrl,
        })
        .eq("id", orderRow.id);

      return jsonResponse({
        ok: true,
        mode: "live_checkout",
        provider: "paypal",
        orderId: orderRow.id,
        checkoutUrl: approveUrl,
      });
    }

    const merchantId = Deno.env.get("KASHIER_MERCHANT_ID")?.trim() || "";
    const kashierApiKey = Deno.env.get("KASHIER_API_KEY")?.trim() || "";
    const kashierMode = Deno.env.get("KASHIER_MODE") === "live" ? "live" : "test";

    if (!merchantId || !kashierApiKey) {
      return jsonResponse({
        ok: true,
        mode: "pending_gateway_keys",
        provider: "kashier",
        orderId: orderRow.id,
        message: "Order saved; add KASHIER_MERCHANT_ID and KASHIER_API_KEY to activate Kashier.",
      });
    }

    const amountStr = (spec.egpPiasters / 100).toFixed(2);
    const hashPath = "/?payment=" + merchantId + "." + orderRow.id + "." + amountStr + ".EGP";
    const hash = await computeHmacSha256Hex(kashierApiKey, hashPath);
    const webhookUrl = supabaseUrl + "/functions/v1/payment-webhook?provider=kashier";

    const query = new URLSearchParams({
      merchantId,
      orderId: orderRow.id,
      amount: amountStr,
      currency: "EGP",
      hash,
      mode: kashierMode,
      merchantRedirect: returnUrl,
      serverWebhook: webhookUrl,
      allowedMethods: "card,wallet,bank_installments",
      display: "ar",
    });

    const checkoutUrl = "https://checkout.kashier.io/?" + query.toString();
    await adminClient
      .from("payment_orders")
      .update({
        provider_order_id: orderRow.id,
        checkout_url: checkoutUrl,
      })
      .eq("id", orderRow.id);

    return jsonResponse({
      ok: true,
      mode: "live_checkout",
      provider: "kashier",
      orderId: orderRow.id,
      checkoutUrl,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected payment checkout error";
    return jsonResponse({ ok: false, error: message }, 500);
  }
});
