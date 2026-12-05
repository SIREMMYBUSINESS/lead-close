import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface SecureCookieRequest {
  tokenName: string;
  tokenValue: string;
  maxAge?: number;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const body: SecureCookieRequest = await req.json();
    const { tokenName, tokenValue, maxAge = 3600 } = body;

    // Validate inputs
    if (!tokenName || !tokenValue) {
      return new Response(
        JSON.stringify({ error: "tokenName and tokenValue are required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Sanitize cookie name to prevent injection
    const sanitizedName = tokenName.replace(/[^a-zA-Z0-9_-]/g, "_");

    // Build secure cookie with httpOnly flag
    const cookieValue = encodeURIComponent(tokenValue);
    const expirationDate = new Date(Date.now() + maxAge * 1000).toUTCString();

    const setCookieHeader = `${sanitizedName}=${cookieValue}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}; Expires=${expirationDate}`;

    return new Response(
      JSON.stringify({
        success: true,
        message: "Secure cookie set successfully",
        cookieName: sanitizedName,
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
          "Set-Cookie": setCookieHeader,
        },
      }
    );
  } catch (error) {
    console.error("Error in set-secure-cookie function:", error);
    return new Response(
      JSON.stringify({
        error: "Internal server error",
        details: error instanceof Error ? error.message : String(error),
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
