import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store",
};

const PIXEL_CODE_RE = /^EGY-PX-[A-Z0-9_-]{4,24}$/i;
const EVENT_NAME_RE = /^[A-Za-z][A-Za-z0-9_]{1,48}$/;
const EVENT_ID_RE = /^[A-Za-z0-9_.:-]{4,128}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function sanitizeText(raw: unknown, maxLen = 400): string {
  return String(raw ?? "")
    .replace(/[<>]/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
  }

  try {
    const rawBody = await req.text();
    if (rawBody.length > 16384) {
      return jsonResponse({ ok: false, error: "Payload exceeds 16KB limit" }, 413);
    }

    const body = JSON.parse(rawBody) as {
      pixelCode?: string;
      eventName?: string;
      eventId?: string;
      egclid?: string | null;
      valueCents?: number;
      currency?: string;
      pageUrl?: string;
      consentGranted?: boolean;
      source?: "browser" | "server_capi" | "diagnostic_test";
      metadata?: Record<string, unknown>;
    };

    const pixelCode = String(body.pixelCode || "").trim().toUpperCase();
    const eventName = String(body.eventName || "").trim();
    const eventId = String(body.eventId || "").trim();

    if (!PIXEL_CODE_RE.test(pixelCode)) {
      return jsonResponse({ ok: false, reason: "INVALID_PIXEL_CODE" }, 400);
    }
    if (!EVENT_NAME_RE.test(eventName)) {
      return jsonResponse({ ok: false, reason: "INVALID_EVENT_NAME" }, 400);
    }
    if (!EVENT_ID_RE.test(eventId)) {
      return jsonResponse({ ok: false, reason: "INVALID_EVENT_ID" }, 400);
    }

    const rawEgclid = String(body.egclid || "").trim();
    const validEgclid = UUID_RE.test(rawEgclid) ? rawEgclid : null;

    const rawValue = Number(body.valueCents ?? 0);
    const valueCents =
      Number.isFinite(rawValue) && rawValue >= 0
        ? Math.min(1000000000, Math.round(rawValue))
        : 0;

    const rawCurrency = String(body.currency || "EGP").trim().toUpperCase();
    const currency = /^[A-Z]{3}$/.test(rawCurrency) ? rawCurrency : "EGP";

    const cleanPageUrl = sanitizeText(body.pageUrl, 500);
    let domain = "";
    if (cleanPageUrl) {
      try {
        domain = new URL(cleanPageUrl).hostname.toLowerCase().slice(0, 180);
      } catch {
        domain = "";
      }
    }
    if (!domain) {
      const originHeader = req.headers.get("origin") || req.headers.get("referer") || "";
      try {
        domain = originHeader ? new URL(originHeader).hostname.toLowerCase().slice(0, 180) : "";
      } catch {
        domain = "";
      }
    }

    const safeMeta: Record<string, string | number | boolean> = {};
    if (body.metadata && typeof body.metadata === "object" && !Array.isArray(body.metadata)) {
      let keysCount = 0;
      for (const [k, v] of Object.entries(body.metadata)) {
        if (keysCount >= 15) break;
        const cleanKey = sanitizeText(k, 40);
        if (!cleanKey) continue;
        if (typeof v === "number" && Number.isFinite(v)) {
          safeMeta[cleanKey] = v;
        } else if (typeof v === "boolean") {
          safeMeta[cleanKey] = v;
        } else if (typeof v === "string") {
          safeMeta[cleanKey] = sanitizeText(v, 200);
        }
        keysCount += 1;
      }
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const clientIp =
      req.headers.get("cf-connecting-ip") ||
      (req.headers.get("x-forwarded-for") || "").split(",")[0]?.trim() ||
      "0.0.0.0";
    const userAgent = sanitizeText(req.headers.get("user-agent") || "", 250);
    const salt = serviceRoleKey.slice(0, 16);
    const ipHash = (await sha256Hex(`${salt}:pxip:${clientIp}`)).slice(0, 32);
    const uaHash = (await sha256Hex(`${salt}:pxua:${userAgent}`)).slice(0, 32);

    const source =
      body.source === "server_capi" || body.source === "diagnostic_test"
        ? body.source
        : "browser";

    const { data: result, error: rpcErr } = await adminClient.rpc("ingest_pixel_event_service", {
      p_pixel_code: pixelCode,
      p_event_name: eventName,
      p_event_id: eventId,
      p_egclid: validEgclid,
      p_value_cents: valueCents,
      p_currency: currency,
      p_page_url: cleanPageUrl,
      p_domain: domain,
      p_consent_granted: body.consentGranted !== false,
      p_source: source,
      p_ip_hash: ipHash,
      p_ua_hash: uaHash,
      p_metadata: safeMeta,
    });

    if (rpcErr) {
      return jsonResponse({ ok: false, error: rpcErr.message }, 400);
    }

    return jsonResponse(
      typeof result === "object" && result !== null
        ? (result as Record<string, unknown>)
        : { ok: true, result }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid Pixel payload";
    return jsonResponse({ ok: false, error: message }, 400);
  }
});
