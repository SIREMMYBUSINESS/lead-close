import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { createRemoteJwkSet, jwtVerify } from "npm:jose@5.9.6";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

// Auth0 domain/audience are public values (also shipped in the frontend
// bundle); secrets are not required to verify tokens — Auth0's public keys are.
const AUTH0_DOMAIN = Deno.env.get("AUTH0_DOMAIN") ?? "dev-0xjbxjcxahd1fxhq.us.auth0.com";
const AUTH0_AUDIENCE = Deno.env.get("AUTH0_AUDIENCE") ?? "https://api.leadtoclose.ai";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

const JWKS = createRemoteJwkSet(new URL(`https://${AUTH0_DOMAIN}/.well-known/jwks.json`));

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (!AUTH0_DOMAIN || !AUTH0_AUDIENCE) {
      return json({ error: "Auth0 is not configured for this project" }, 500);
    }

    if (req.method !== "POST") {
      return json({ error: "Method not allowed" }, 405);
    }

    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      return json({ error: "Missing bearer token" }, 401);
    }

    let subject: string;
    let email: string | undefined;
    try {
      const { payload } = await jwtVerify(token, JWKS, {
        issuer: `https://${AUTH0_DOMAIN}/`,
        audience: AUTH0_AUDIENCE,
      });
      subject = payload.sub ?? "";
      email = typeof payload.email === "string" ? payload.email : undefined;
    } catch {
      return json({ error: "Invalid Auth0 token" }, 401);
    }

    if (!subject) {
      return json({ error: "Invalid Auth0 token" }, 401);
    }

    const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Mirror the Auth0 user into Supabase auth so the same person exists on
    // both sides. signInWithIdToken-style provisioning needs a full profile;
    // here we upsert by email (or a synthetic address when none is present).
    const emailForAuth = email ?? `${subject.replace("|", "_").replace(/[^a-zA-Z0-9_.-]/g, "_")}@auth0.bridge`;
    const { data: userData, error: userError } = await adminClient.auth.admin.listUsers();
    if (userError) {
      return json({ error: "Failed to look up user" }, 500);
    }
    const existing = userData.users.find((u) => u.email === emailForAuth);

    const supabaseUserId = existing?.id
      ?? (
        await adminClient.auth.admin.createUser({
          email: emailForAuth,
          email_confirm: true,
          user_metadata: { auth0_sub: subject, full_name: undefined },
        })
      ).data?.id;

    if (!supabaseUserId) {
      return json({ error: "Failed to provision user" }, 500);
    }

    const { data: sessionData, error: sessionError } = await adminClient.auth.admin.generateLink({
      type: "magiclink",
      email: emailForAuth,
    });
    if (sessionError || !sessionData) {
      return json({ error: "Failed to create session" }, 500);
    }

    const { data: signInData, error: signInError } = await adminClient.auth.verifyOtp({
      type: "magiclink",
      token_hash: sessionData.properties?.hashed_token ?? "",
    });
    if (signInError || !signInData.session) {
      return json({ error: "Failed to create session" }, 500);
    }

    return json({
      supabaseUserId,
      access_token: signInData.session.access_token,
      refresh_token: signInData.session.refresh_token,
      expires_at: signInData.session.expires_at,
    });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Unexpected error" }, 500);
  }
});
