// Supabase Edge Function: register
// The only way into the registrations table from the public website.
// Checks: allowed origin, request size, hidden bot trap, optional Cloudflare Turnstile bot check,
// then the database function validates fields and limits submissions per connection.
// Secrets: ALLOWED_ORIGIN (e.g. https://fauzanacademy.mv), TURNSTILE_SECRET (optional)
import { createClient } from "jsr:@supabase/supabase-js@2";

const origin = Deno.env.get("ALLOWED_ORIGIN") ?? "*";
const cors = { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Not allowed" }, 405);
  if (origin !== "*" && req.headers.get("origin") !== origin) return json({ error: "Not allowed" }, 403);
  if (Number(req.headers.get("content-length") ?? 0) > 10_000) return json({ error: "Application too large" }, 413);

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return json({ error: "Invalid request" }, 400); }
  if (b.website) return json({ ok: true });                 // hidden field only bots fill in: pretend success, store nothing

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const secret = Deno.env.get("TURNSTILE_SECRET");
  if (secret) {
    const form = new FormData(); form.append("secret", secret); form.append("response", String(b.captcha ?? "")); form.append("remoteip", ip);
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form }).then((x) => x.json()).catch(() => ({ success: false }));
    if (!r.success) return json({ error: "Please complete the security check and try again" }, 400);
  }

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const p = { student_name: b.student_name, dob: b.dob, gender: b.gender, program: b.program, parent_name: b.parent_name, phone: b.phone, email: b.email, notes: b.notes, photo_consent: !!b.photo_consent };
  const { error } = await db.rpc("submit_registration", { p, p_ip: ip });
  if (error) return json({ error: error.code === "P0001" ? error.message : "Could not save your application. Please try again later." }, 400);
  return json({ ok: true });
});
