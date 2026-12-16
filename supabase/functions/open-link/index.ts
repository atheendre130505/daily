// Swaps a private link's key for a one-time sign-in token. Called before sign-in, so it checks the key itself
// (verify_jwt is off). The key is 256 random bits; only its hash is in the database.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "https://atheendre130505.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "POST only" });
  const key = (await req.json().catch(() => null))?.key;
  if (typeof key !== "string" || !/^[\w-]{43}$/.test(key)) return reply(401, { error: "invalid link" });

  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  const hash = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: link, error } = await sb.from("device_links").select("user_id").eq("key_hash", hash).maybeSingle();
  if (error) return reply(500, { error: "lookup failed" });
  if (!link) return reply(401, { error: "invalid link" });

  const { data: u } = await sb.auth.admin.getUserById(link.user_id);
  if (!u?.user?.email) return reply(500, { error: "no account" });
  // makes a one-time token; no email is sent
  const { data, error: ge } = await sb.auth.admin.generateLink({ type: "magiclink", email: u.user.email });
  if (ge) return reply(500, { error: "could not sign in" });
  return reply(200, { token_hash: data.properties.hashed_token });
});
