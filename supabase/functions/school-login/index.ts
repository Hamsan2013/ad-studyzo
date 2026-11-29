import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { login_id, password } = await req.json();

    if (!login_id || !password) {
      return new Response(
        JSON.stringify({ error: "School ID and password are required." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const cleanId = String(login_id).trim().toUpperCase();
    const internalEmail = `${cleanId.toLowerCase()}@studyzo.local`;

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const publishableKey = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!;
    const secretKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_SECRET_KEY")!;

    // 1. Authenticate via Supabase Auth
    const authClient = createClient(supabaseUrl, publishableKey);
    const { data: authData, error: authError } = await authClient.auth.signInWithPassword({
      email: internalEmail,
      password,
    });

    if (authError || !authData.session) {
      return new Response(
        JSON.stringify({ error: "Invalid School ID or password." }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 2. Fetch trusted role, badge, and EN balance from public.users
    const adminClient = createClient(supabaseUrl, secretKey);
    const { data: profile, error: profileError } = await adminClient
      .from("users")
      .select("id, school_id, login_id, full_name, role, can_act_as_student, en_balance, is_infinite_en, badge_tier, is_banned")
      .eq("login_id", cleanId)
      .single();

    if (profileError || !profile) {
      return new Response(
        JSON.stringify({ error: "Account profile not linked yet." }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (profile.is_banned) {
      return new Response(
        JSON.stringify({ error: "This account is suspended. Contact your School Admin." }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        session: authData.session,
        profile,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: String(err) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
