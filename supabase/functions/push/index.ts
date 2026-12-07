// Supabase Edge Function: push  (optional — README step 6)
// Called by a Database Webhook whenever a row is inserted into public.notifications.
// Sends a web-push message to every device the recipient has enabled.
// Secrets: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto:you@example.com), WEBHOOK_SECRET
import { createClient } from "jsr:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

Deno.serve(async (req) => {
  if (req.headers.get("x-webhook-secret") !== Deno.env.get("WEBHOOK_SECRET")) return new Response("forbidden", { status: 403 });
  const payload = await req.json();
  const n = payload.record;
  if (!n?.recipient) return new Response("ignored");

  webpush.setVapidDetails(Deno.env.get("VAPID_SUBJECT")!, Deno.env.get("VAPID_PUBLIC_KEY")!, Deno.env.get("VAPID_PRIVATE_KEY")!);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

  const { data: prefs } = await db.from("notification_prefs").select("push").eq("profile_id", n.recipient).maybeSingle();
  if (prefs && prefs.push === false) return new Response("push off");
  const { data: subs } = await db.from("push_subscriptions").select("*").eq("profile_id", n.recipient);

  const body = JSON.stringify({ title: "Fauzan Academy", body: n.text, url: "/app/" });
  await Promise.all((subs ?? []).map(async (s) => {
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, body); }
    catch (e) { if ([404, 410].includes((e as { statusCode?: number }).statusCode ?? 0)) await db.from("push_subscriptions").delete().eq("id", s.id); }
  }));
  return new Response("sent " + (subs?.length ?? 0));
});
