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

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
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
  if (!res.ok) throw new Error("PayPal auth failed (" + res.status + ")");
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

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const url = new URL(req.url);
    const provider = url.searchParams.get("provider") || "paypal";
    const action = url.searchParams.get("action") || "";

    // 1. PayPal Capture Flow (authenticated user returning from PayPal checkout)
    if (provider === "paypal" && action === "capture") {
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

      const body = (await req.json()) as { orderId?: string; paypalOrderId?: string };
      if (!body.orderId || !body.paypalOrderId) {
        return jsonResponse({ ok: false, error: "Missing orderId or paypalOrderId" }, 400);
      }

      const { data: orderRow } = await adminClient
        .from("payment_orders")
        .select("*")
        .eq("id", body.orderId)
        .eq("user_id", user.id)
        .maybeSingle();

      if (!orderRow) {
        return jsonResponse({ ok: false, error: "Order not found" }, 404);
      }
      if (orderRow.provider !== "paypal") {
        return jsonResponse({ ok: false, error: "Order provider mismatch" }, 400);
      }
      if (orderRow.status !== "pending") {
        return jsonResponse({ ok: false, error: "Order is not pending" }, 409);
      }
      if (!orderRow.provider_order_id || orderRow.provider_order_id !== body.paypalOrderId) {
        return jsonResponse({ ok: false, error: "PayPal order token mismatch" }, 409);
      }

      const clientId = Deno.env.get("PAYPAL_CLIENT_ID")?.trim() || "";
      const clientSecret = Deno.env.get("PAYPAL_CLIENT_SECRET")?.trim() || "";
      if (!clientId || !clientSecret) {
        return jsonResponse({ ok: false, error: "PayPal credentials not configured" }, 503);
      }

      const paypalEnv = Deno.env.get("PAYPAL_ENV") === "live" ? "live" : "sandbox";
      const baseUrl =
        paypalEnv === "live"
          ? "https://api-m.paypal.com"
          : "https://api-m.sandbox.paypal.com";

      const token = await getPayPalAccessToken(baseUrl, clientId, clientSecret);
      const captureRes = await fetch(
        baseUrl + "/v2/checkout/orders/" + encodeURIComponent(body.paypalOrderId) + "/capture",
        {
          method: "POST",
          headers: {
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
          },
        }
      );

      const captureJson = (await captureRes.json()) as {
        status?: string;
        purchase_units?: {
          payments?: {
            captures?: { amount?: { currency_code?: string; value?: string } }[];
          };
        }[];
      };
      if (!captureRes.ok || captureJson.status !== "COMPLETED") {
        return jsonResponse({ ok: false, error: "PayPal capture not completed" }, 402);
      }

      const capturedAmt = captureJson.purchase_units?.[0]?.payments?.captures?.[0]?.amount;
      const capturedCents = Math.round(Number(capturedAmt?.value || 0) * 100);
      if (capturedAmt?.currency_code !== "USD" || capturedCents !== orderRow.amount_cents) {
        return jsonResponse({ ok: false, error: "Captured PayPal amount mismatch" }, 409);
      }

      const { data: creditResult, error: creditErr } = await adminClient.rpc("credit_paid_order", {
        p_order_id: body.orderId,
        p_provider_order_id: body.paypalOrderId,
      });

      if (creditErr) {
        return jsonResponse({ ok: false, error: creditErr.message }, 500);
      }

      return jsonResponse({ ok: true, credited: true, result: creditResult });
    }

    // 2. Kashier Server Webhook (HMAC-SHA256 verified + strict amount/currency check)
    if (provider === "kashier") {
      const kashierApiKey = Deno.env.get("KASHIER_API_KEY")?.trim() || "";
      if (!kashierApiKey) {
        return jsonResponse({ ok: false, error: "Kashier API key not configured" }, 503);
      }

      const payload = (await req.json()) as {
        data?: Record<string, unknown> & {
          signatureKeys?: string[];
          merchantOrderId?: string;
          paymentStatus?: string;
          transactionId?: string;
          amount?: string | number;
          currency?: string;
        };
      };

      const dataObj = payload.data;
      const signature = req.headers.get("x-kashier-signature") || "";
      if (!dataObj || !Array.isArray(dataObj.signatureKeys) || !signature) {
        return jsonResponse({ ok: false, error: "Invalid Kashier webhook payload" }, 400);
      }

      const requiredSigKeys = ["merchantOrderId", "paymentStatus", "amount", "currency"];
      const hasAllRequired = requiredSigKeys.every((k) => dataObj.signatureKeys?.includes(k));
      if (!hasAllRequired) {
        return jsonResponse({ ok: false, error: "Incomplete Kashier signatureKeys" }, 400);
      }

      const sortedKeys = [...dataObj.signatureKeys].sort();
      const queryParts = sortedKeys.map((k) => k + "=" + String(dataObj[k] ?? ""));
      const expectedSig = await computeHmacSha256Hex(kashierApiKey, queryParts.join("&"));

      if (!timingSafeEqual(expectedSig.toLowerCase(), signature.toLowerCase())) {
        return jsonResponse({ ok: false, error: "Invalid signature" }, 401);
      }

      if (dataObj.paymentStatus !== "SUCCESS" || !dataObj.merchantOrderId) {
        return jsonResponse({ ok: true, ignored: true });
      }

      const { data: orderRow } = await adminClient
        .from("payment_orders")
        .select("*")
        .eq("id", dataObj.merchantOrderId)
        .maybeSingle();

      if (!orderRow) {
        return jsonResponse({ ok: false, error: "Order not found" }, 404);
      }
      if (orderRow.provider !== "kashier" || orderRow.currency !== "EGP") {
        return jsonResponse({ ok: false, error: "Order provider or currency mismatch" }, 409);
      }
      if (orderRow.status !== "pending") {
        return jsonResponse({ ok: true, alreadyProcessed: true });
      }

      const webhookPiasters = Math.round(Number(dataObj.amount || 0) * 100);
      if (dataObj.currency !== "EGP" || webhookPiasters !== orderRow.amount_cents) {
        return jsonResponse({ ok: false, error: "Kashier payment amount mismatch" }, 409);
      }

      const { data: creditResult, error: creditErr } = await adminClient.rpc("credit_paid_order", {
        p_order_id: dataObj.merchantOrderId,
        p_provider_order_id: dataObj.transactionId || dataObj.merchantOrderId,
      });

      if (creditErr) {
        return jsonResponse({ ok: false, error: creditErr.message }, 500);
      }

      return jsonResponse({ ok: true, credited: true, result: creditResult });
    }

    return jsonResponse({ ok: false, error: "Unsupported provider" }, 400);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Webhook processing error";
    return jsonResponse({ ok: false, error: message }, 500);
  }
});
