// Supabase Edge Function: admin-users
// Lets an administrator create app logins (invite by email, or set a starting password)
// and reset passwords. Runs with the service-role key, which never reaches the browser.
// Deploy:  supabase functions deploy admin-users
import { createClient } from "jsr:@supabase/supabase-js@2";

const allowed = Deno.env.get("ALLOWED_ORIGIN") ?? "*";   // set to your site, e.g. https://fauzanacademy.mv
const cors = {
  "Access-Control-Allow-Origin": allowed,
  "Vary": "Origin",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
// at least 10 characters with letters and numbers
const strong = (p: unknown) => typeof p === "string" && p.length >= 10 && /[A-Za-z]/.test(p) && /\d/.test(p);
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (allowed !== "*" && req.headers.get("origin") !== allowed) return json({ error: "Not allowed" }, 403);
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const domain = Deno.env.get("LOGIN_DOMAIN") ?? "fauzan-academy.app";

    // 1. who is calling? must be an administrator
    const caller = createClient(url, anon, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
    const { data: { user } } = await caller.auth.getUser();
    if (!user) return json({ error: "Please sign in again" }, 401);
    const { data: isAdmin } = await caller.rpc("is_admin");
    if (!isAdmin) return json({ error: "Only administrators (signed in with 2-step verification) can manage logins" }, 403);

    const admin = createClient(url, service, { auth: { persistSession: false } });
    const { data: me } = await admin.from("profiles").select("full_name").eq("id", user.id).single();
    const audit = (action: string) => admin.from("audit_log").insert({ actor: user.id, actor_name: me?.full_name ?? "Admin", action });
    const b = await req.json();

    // 2a. reset someone's password
    if (b.action === "set_password") {
      if (!b.profile_id || !strong(b.password)) return json({ error: "Password must be at least 10 characters with letters and numbers" }, 400);
      const { error } = await admin.auth.admin.updateUserById(b.profile_id, { password: b.password });
      if (error) return json({ error: error.message }, 400);
      await audit("Reset a user's password");
      return json({ ok: true });
    }

    // 2b. create a login for a parent, coach, student or another admin
    if (b.action !== "create_login") return json({ error: "Unknown action" }, 400);
    const kind = String(b.kind);
    const table = ({ parent: "parents", coach: "coaches", student: "students" } as Record<string, string>)[kind];
    if (!table && kind !== "admin") return json({ error: "Unknown account type" }, 400);

    let entity: Record<string, any> | null = null;
    if (table) {
      const { data, error } = await admin.from(table).select("*").eq("id", b.entity_id).single();
      if (error || !data) return json({ error: "Record not found" }, 404);
      if (data.profile_id) return json({ error: "This person already has a login" }, 409);
      entity = data;
    }

    let email = String(b.email ?? "").trim().toLowerCase();
    const realEmail = !!email && kind !== "student";
    if (kind === "student") email = `${String(entity!.code).toLowerCase()}@students.${domain}`;
    else if (!email) {
      if (!b.password) return json({ error: "Enter an email (to send an invitation) or a starting password" }, 400);
      const digits = String(b.phone ?? entity?.phone ?? "").replace(/\D/g, "");
      if (!digits) return json({ error: "Add a phone number or email first" }, 400);
      email = `p${digits}@parents.${domain}`;
    }

    let userId: string;
    let invited = false;
    if (b.password) {
      if (!strong(b.password)) return json({ error: "Password must be at least 10 characters with letters and numbers" }, 400);
      const { data, error } = await admin.auth.admin.createUser({ email, password: b.password, email_confirm: true, app_metadata: { role: kind } });
      if (error) return json({ error: error.message }, 400);
      userId = data.user.id;
    } else {
      const { data, error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: b.redirectTo });
      if (error) return json({ error: error.message }, 400);
      userId = data.user.id;
      invited = true;
    }

    const { error: pErr } = await admin.from("profiles").upsert({
      id: userId, role: kind, full_name: b.name || entity?.name || "", email: realEmail ? email : null, phone: entity?.phone ?? null,
    });
    if (pErr) { await admin.auth.admin.deleteUser(userId); return json({ error: pErr.message }, 400); }
    if (table) {
      const patch: Record<string, unknown> = { profile_id: userId };
      if (realEmail && !entity?.email) patch.email = email;
      await admin.from(table).update(patch).eq("id", b.entity_id);
    }
    await audit(`Created ${kind} login for ${b.name || entity?.name || email}`);
    return json({ login: kind === "student" ? entity!.code : realEmail ? email : (b.phone ?? entity?.phone ?? email), invited });
  } catch (e) {
    console.error(e);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
});
