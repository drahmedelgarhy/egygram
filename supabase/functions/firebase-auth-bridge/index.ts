import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store",
};

const FIREBASE_PROJECT_ID = "egygram-78eab";
const DEFAULT_FIREBASE_WEB_API_KEY = "AIzaSyAYCkJJxvHBZ8A4DEvMGQW24bekPXwyyz8";
const FOUNDER_EMAIL = "ahmed.elgarhy10@gmail.com";

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const json = atob(padded);
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function sanitizeHandle(raw: string, fallbackUid: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^@/, "")
    .replace(/[^a-z0-9._]/g, "");
  if (cleaned.length >= 3 && cleaned.length <= 24) {
    return cleaned;
  }
  return ("eg_" + fallbackUid.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 10)).slice(0, 20);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
  }

  try {
    const body = (await req.json()) as {
      idToken?: string;
      fullName?: string;
      handle?: string;
      bio?: string;
    };

    const idToken = (body.idToken || "").trim();
    if (!idToken) {
      return jsonResponse({ ok: false, error: "Missing Firebase idToken" }, 400);
    }

    const claims = decodeJwtPayload(idToken);
    const expectedIss = "https://securetoken.google.com/" + FIREBASE_PROJECT_ID;
    if (
      !claims ||
      claims.aud !== FIREBASE_PROJECT_ID ||
      claims.iss !== expectedIss ||
      typeof claims.exp !== "number" ||
      claims.exp * 1000 <= Date.now()
    ) {
      return jsonResponse({ ok: false, error: "Invalid or expired Firebase token claims" }, 401);
    }

    const firebaseApiKey =
      Deno.env.get("FIREBASE_WEB_API_KEY")?.trim() || DEFAULT_FIREBASE_WEB_API_KEY;

    const lookupRes = await fetch(
      "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" +
        encodeURIComponent(firebaseApiKey),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      }
    );

    if (!lookupRes.ok) {
      return jsonResponse({ ok: false, error: "Firebase token verification failed" }, 401);
    }

    const lookupJson = (await lookupRes.json()) as {
      users?: {
        localId?: string;
        email?: string;
        emailVerified?: boolean;
        phoneNumber?: string;
        displayName?: string;
        photoUrl?: string;
      }[];
    };

    const fbUser = lookupJson.users?.[0];
    if (!fbUser || !fbUser.localId) {
      return jsonResponse({ ok: false, error: "Firebase user not found" }, 401);
    }

    const email = (fbUser.email || "").trim().toLowerCase();
    const phoneDigits = (fbUser.phoneNumber || "").replace(/[^0-9]/g, "");
    const resolvedEmail = email || (phoneDigits ? "phone_" + phoneDigits + "@phone.egygram.app" : "");
    if (!resolvedEmail) {
      return jsonResponse(
        { ok: false, error: "Firebase account must have a verified email or phone number" },
        400
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const displayName =
      (body.fullName || fbUser.displayName || (email ? email.split("@")[0] : "عضو إيجي غرام"))
        .trim()
        .slice(0, 80);
    const bio = (body.bio || "عضو على منصة Egygram").trim().slice(0, 240);

    const handleBase = sanitizeHandle(
      body.handle || (email ? email.split("@")[0] : "user_" + phoneDigits.slice(-6)),
      fbUser.localId
    );
    let finalHandle = handleBase;
    const { data: availableCheck } = await adminClient.rpc("check_handle_available", {
      p_handle: finalHandle,
    });
    if (availableCheck === false) {
      finalHandle =
        handleBase.slice(0, 17) + "_" + Math.floor(1000 + Math.random() * 8999).toString();
    }

    // Create user cleanly if first-time Firebase sign-in; ignore already-exists
    const { error: createErr } = await adminClient.auth.admin.createUser({
      email: resolvedEmail,
      email_confirm: true,
      user_metadata: {
        full_name: displayName,
        handle: finalHandle,
        bio,
        avatar_url: fbUser.photoUrl || "",
        firebase_uid: fbUser.localId,
        phone: fbUser.phoneNumber || null,
      },
    });

    if (
      createErr &&
      !createErr.message.toLowerCase().includes("already") &&
      !createErr.message.toLowerCase().includes("registered")
    ) {
      return jsonResponse({ ok: false, error: createErr.message }, 500);
    }

    const { data: linkData, error: linkErr } = await adminClient.auth.admin.generateLink({
      type: "magiclink",
      email: resolvedEmail,
    });

    if (linkErr || !linkData?.properties?.hashed_token || !linkData?.user?.id) {
      return jsonResponse(
        { ok: false, error: linkErr?.message || "Failed to generate Supabase session token" },
        500
      );
    }

    const { data: existingProfile } = await adminClient
      .from("profiles")
      .select("is_deleted")
      .eq("id", linkData.user.id)
      .maybeSingle();

    if (existingProfile?.is_deleted) {
      return jsonResponse(
        { ok: false, error: "This account has been permanently deleted." },
        403
      );
    }

    const isFounderAdmin = resolvedEmail === FOUNDER_EMAIL && Boolean(fbUser.emailVerified);
    if (isFounderAdmin) {
      await adminClient
        .from("profiles")
        .update({
          platform_role: "super_admin",
          verified: true,
        })
        .eq("id", linkData.user.id);
    }

    return jsonResponse({
      ok: true,
      email: resolvedEmail,
      tokenHash: linkData.properties.hashed_token,
      userId: linkData.user.id,
      isFounderAdmin,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Bridge error";
    return jsonResponse({ ok: false, error: message }, 500);
  }
});
