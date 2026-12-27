import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-kashier-signature",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store",
};

interface IapCatalogSpec {
  purpose: "stars_topup" | "ad_credit";
  amountCents: number;
  starsAmount: number;
}

const MOBILE_IAP_SKUS: Record<string, IapCatalogSpec> = {
  "com.egygram.stars.250": { purpose: "stars_topup", amountCents: 499, starsAmount: 250 },
  "com.egygram.stars.1000": { purpose: "stars_topup", amountCents: 1799, starsAmount: 1000 },
  "com.egygram.stars.2500": { purpose: "stars_topup", amountCents: 3999, starsAmount: 2500 },
  "com.egygram.promote.5": { purpose: "ad_credit", amountCents: 499, starsAmount: 0 },
  "com.egygram.promote.10": { purpose: "ad_credit", amountCents: 999, starsAmount: 0 },
  "com.egygram.promote.25": { purpose: "ad_credit", amountCents: 2499, starsAmount: 0 },
  "com.egygram.promote.50": { purpose: "ad_credit", amountCents: 4999, starsAmount: 0 },
  "com.egygram.promote.100": { purpose: "ad_credit", amountCents: 9999, starsAmount: 0 },
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const url = new URL(req.url);
    const provider = url.searchParams.get("provider") || "revenuecat";

    // Official Mobile Store IAP Webhook (Apple App Store & Google Play via RevenueCat)
    if (provider === "revenuecat" || provider === "apple_iap" || provider === "google_play") {
      const expectedSecret = Deno.env.get("REVENUECAT_WEBHOOK_SECRET")?.trim() || "";
      if (!expectedSecret) {
        return jsonResponse(
          { ok: false, error: "REVENUECAT_WEBHOOK_SECRET is not configured" },
          503
        );
      }

      const authHeader = req.headers.get("Authorization") || "";
      const token = authHeader.replace(/^Bearer\s+/i, "").trim();
      if (!token || !timingSafeEqual(token, expectedSecret)) {
        return jsonResponse({ ok: false, error: "Unauthorized webhook signature" }, 401);
      }

      const body = (await req.json()) as {
        event?: {
          type?: string;
          id?: string;
          transaction_id?: string;
          app_user_id?: string;
          product_id?: string;
          store?: string;
          environment?: string;
        };
      };

      const evt = body.event;
      if (!evt || !evt.type) {
        return jsonResponse({ ok: false, error: "Invalid IAP webhook payload" }, 400);
      }

      // Only credit consumable non-renewing or initial purchases
      const creditEvents = new Set(["NON_RENEWING_PURCHASE", "INITIAL_PURCHASE"]);
      if (!creditEvents.has(evt.type)) {
        return jsonResponse({ ok: true, ignored: true, eventType: evt.type });
      }

      const productId = evt.product_id || "";
      const sku = MOBILE_IAP_SKUS[productId];
      if (!sku) {
        return jsonResponse({ ok: false, error: "Unrecognized store product_id" }, 400);
      }

      const userId = evt.app_user_id || "";
      const txId = evt.transaction_id || evt.id || "";
      if (!userId || !txId) {
        return jsonResponse({ ok: false, error: "Missing app_user_id or transaction_id" }, 400);
      }

      const dbProvider = evt.store === "PLAY_STORE" ? "google_play" : "apple_iap";
      const providerOrderId = `${dbProvider}:${txId}`;

      // Idempotency guard: if transaction already credited, return 200 cleanly
      const { data: existing } = await adminClient
        .from("payment_orders")
        .select("id, status")
        .eq("provider_order_id", providerOrderId)
        .maybeSingle();

      if (existing?.status === "paid") {
        return jsonResponse({ ok: true, alreadyProcessed: true, orderId: existing.id });
      }

      let orderId = existing?.id;
      if (!orderId) {
        const { data: inserted, error: insertErr } = await adminClient
          .from("payment_orders")
          .insert({
            user_id: userId,
            provider: dbProvider,
            purpose: sku.purpose,
            amount_cents: sku.amountCents,
            currency: "USD",
            stars_amount: sku.starsAmount,
            status: "pending",
            provider_order_id: providerOrderId,
            metadata: {
              product_id: productId,
              store: evt.store || "APP_STORE",
              environment: evt.environment || "PRODUCTION",
              event_id: evt.id || null,
            },
          })
          .select("id")
          .single();

        if (insertErr || !inserted) {
          return jsonResponse(
            { ok: false, error: insertErr?.message || "Failed to record store order" },
            500
          );
        }
        orderId = inserted.id;
      }

      const { data: creditResult, error: creditErr } = await adminClient.rpc("credit_paid_order", {
        p_order_id: orderId,
        p_provider_order_id: providerOrderId,
      });

      if (creditErr) {
        return jsonResponse({ ok: false, error: creditErr.message }, 500);
      }

      return jsonResponse({
        ok: true,
        credited: true,
        orderId,
        provider: dbProvider,
        result: creditResult,
      });
    }

    // Legacy web payment providers disabled in Store-IAP-only mode
    return jsonResponse(
      {
        ok: false,
        mode: "app_iap_only",
        error: "Web payment webhooks are retired. Only Apple App Store and Google Play IAP webhooks are accepted.",
      },
      410
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Webhook processing error";
    return jsonResponse({ ok: false, error: message }, 500);
  }
});
