import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store",
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BOT_UA_RE =
  /(HeadlessChrome|PhantomJS|Scrapy|python-requests|curl\/|wget\/|sqlmap|nikto|Go-http-client)/i;

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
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
    const userAgent = (req.headers.get("user-agent") || "").trim();
    if (userAgent.length < 10 || BOT_UA_RE.test(userAgent)) {
      return jsonResponse({ ok: false, reason: "BOT_USER_AGENT_BLOCKED" }, 403);
    }

    const rawText = await req.text();
    if (rawText.length > 4096) {
      return jsonResponse({ ok: false, error: "Payload too large" }, 413);
    }

    const body = JSON.parse(rawText) as {
      deliveryTokenId?: string;
      deliveryTokenSecret?: string;
      eventType?: "impression" | "click";
      sandboxSelfTest?: boolean;
    };

    const tokenId = String(body.deliveryTokenId || "").trim();
    const tokenSecret = String(body.deliveryTokenSecret || "").trim();
    const eventType = body.eventType;

    if (!UUID_RE.test(tokenId) || tokenSecret.length < 16) {
      return jsonResponse({ ok: false, reason: "INVALID_TOKEN_PARAMETERS" }, 400);
    }
    if (eventType !== "impression" && eventType !== "click") {
      return jsonResponse({ ok: false, reason: "INVALID_EVENT_TYPE" }, 400);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    let viewerId: string | null = null;
    const authHeader = req.headers.get("Authorization") || "";
    const bearer = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (bearer && bearer !== supabaseAnonKey) {
      const userClient = createClient(supabaseUrl, supabaseAnonKey, {
        global: { headers: { Authorization: authHeader } },
      });
      const {
        data: { user },
      } = await userClient.auth.getUser();
      if (user?.id) {
        viewerId = user.id;
      }
    }

    const clientIp =
      req.headers.get("cf-connecting-ip") ||
      (req.headers.get("x-forwarded-for") || "").split(",")[0]?.trim() ||
      "0.0.0.0";

    const salt = serviceRoleKey.slice(0, 16);
    const ipHash = (await sha256Hex(`${salt}:ip:${clientIp}`)).slice(0, 32);
    const uaHash = (await sha256Hex(`${salt}:ua:${userAgent}`)).slice(0, 32);

    let allowSandboxSelf = false;
    if (body.sandboxSelfTest === true && viewerId) {
      const { data: tokRow } = await adminClient
        .from("ad_delivery_tokens")
        .select("ad_account_id")
        .eq("id", tokenId)
        .maybeSingle();

      if (tokRow?.ad_account_id) {
        const { data: canRead } = await adminClient.rpc("can_read_ad_account", {
          p_account_id: tokRow.ad_account_id,
          p_user_id: viewerId,
        });
        allowSandboxSelf = Boolean(canRead);
      }
    }

    const { data: result, error: rpcErr } = await adminClient.rpc(
      "settle_ad_delivery_event_service",
      {
        p_token_id: tokenId,
        p_token_secret: tokenSecret,
        p_viewer_id: viewerId,
        p_event_type: eventType,
        p_ip_hash: ipHash,
        p_ua_hash: uaHash,
        p_allow_sandbox_self: allowSandboxSelf,
      }
    );

    if (rpcErr) {
      return jsonResponse({ ok: false, error: rpcErr.message }, 400);
    }

    return jsonResponse(
      typeof result === "object" && result !== null
        ? (result as Record<string, unknown>)
        : { ok: true, result }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Event ingest error";
    return jsonResponse({ ok: false, error: message }, 400);
  }
});
