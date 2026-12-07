// Supabase Edge Function: sms-send
// Sends text messages waiting in the sms_queue table. A scheduled job calls it every minute.
// It never takes phone numbers or text from the caller: it only sends what the database queued.
//
// Secrets:
//   SMS_CRON_SECRET          long random string; the scheduled job sends it in the x-cron-secret header
//   SMS_PROVIDER             ooredoo (default) | twilio | http | log
//   Ooredoo (Maldives bulk SMS):
//     OOREDOO_SMS_USERNAME, OOREDOO_SMS_ACCESS_KEY, OOREDOO_SMS_BEARER_TOKEN
//     OOREDOO_SMS_ENDPOINT   optional, default https://o-papi1-lb01.ooredoo.mv/bulk_sms/v2
//   Twilio: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM
//   http (any other gateway): SMS_HTTP_URL, SMS_HTTP_AUTH (optional header value),
//     SMS_HTTP_BODY  JSON template using {to}, {to_local} and {message}, e.g. {"to":"{to}","text":"{message}"}
//   log: marks messages as sent without sending (for trying the system before buying SMS credit)
import { createClient } from "jsr:@supabase/supabase-js@2";

const env = (k: string) => Deno.env.get(k) ?? "";
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });

type Msg = { id: string; phone: string; body: string };
type Result = { ok: boolean; ref?: string; error?: string };

function sameText(a: string, b: string) {          // constant-time compare
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  if (x.length !== y.length || x.length === 0) return false;
  let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

function digits(phone: string) {                    // 9607XXXXXX for local numbers, country code + number otherwise
  const d = phone.replace(/\D/g, "");
  return d.length === 7 ? "960" + d : d;
}

async function post(url: string, init: RequestInit) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 15_000);
  try { return await fetch(url, { ...init, signal: ctl.signal }); } finally { clearTimeout(t); }
}

async function viaOoredoo(m: Msg): Promise<Result> {
  const user = env("OOREDOO_SMS_USERNAME"), key = env("OOREDOO_SMS_ACCESS_KEY"), token = env("OOREDOO_SMS_BEARER_TOKEN");
  if (!user || !key || !token) return { ok: false, error: "Ooredoo SMS details are not set" };
  const form = new URLSearchParams({ username: user, access_key: btoa(key), message: m.body, batch: digits(m.phone) });
  const r = await post(env("OOREDOO_SMS_ENDPOINT") || "https://o-papi1-lb01.ooredoo.mv/bulk_sms/v2", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: `Bearer ${token}` }, body: form,
  });
  const data = await r.json().catch(() => ({} as Record<string, unknown>));
  // the gateway answers 200 even when it refuses; response_code 0 means accepted
  if (r.ok && String(data.response_code) === "0") return { ok: true, ref: String(data.batch_id ?? data.message_id ?? data.reference ?? "") || undefined };
  return { ok: false, error: `Ooredoo ${r.status}: ${data.response_message ?? data.response_code ?? "no answer"}` };
}

async function viaTwilio(m: Msg): Promise<Result> {
  const sid = env("TWILIO_ACCOUNT_SID"), tok = env("TWILIO_AUTH_TOKEN"), from = env("TWILIO_FROM");
  if (!sid || !tok || !from) return { ok: false, error: "Twilio details are not set" };
  const r = await post(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST", headers: { Authorization: "Basic " + btoa(`${sid}:${tok}`), "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ To: "+" + digits(m.phone), From: from, Body: m.body }),
  });
  const data = await r.json().catch(() => ({} as Record<string, unknown>));
  return r.ok ? { ok: true, ref: String(data.sid ?? "") } : { ok: false, error: `Twilio ${r.status}: ${data.message ?? ""}` };
}

async function viaHttp(m: Msg): Promise<Result> {
  const url = env("SMS_HTTP_URL"), tpl = env("SMS_HTTP_BODY");
  if (!url || !tpl) return { ok: false, error: "SMS gateway details are not set" };
  const esc = (s: string) => JSON.stringify(s).slice(1, -1);
  const full = digits(m.phone);
  const body = tpl.replaceAll("{to}", esc(full)).replaceAll("{to_local}", esc(full.replace(/^960/, ""))).replaceAll("{message}", esc(m.body));
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (env("SMS_HTTP_AUTH")) headers.Authorization = env("SMS_HTTP_AUTH");
  const r = await post(url, { method: "POST", headers, body });
  return r.ok ? { ok: true } : { ok: false, error: `Gateway ${r.status}: ${(await r.text().catch(() => "")).slice(0, 200)}` };
}

const providers: Record<string, (m: Msg) => Promise<Result>> = {
  ooredoo: viaOoredoo, twilio: viaTwilio, http: viaHttp,
  log: async () => ({ ok: true, ref: "log-only" }),
};

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Not allowed" }, 405);
  const secret = env("SMS_CRON_SECRET");
  if (secret.length < 24 || !sameText(req.headers.get("x-cron-secret") ?? "", secret)) return json({ error: "Not allowed" }, 403);

  const send = providers[(env("SMS_PROVIDER") || "ooredoo").toLowerCase()];
  if (!send) return json({ error: "Unknown SMS_PROVIDER" }, 500);

  const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
  const { data, error } = await db.rpc("claim_sms", { p_limit: 50 });
  if (error) return json({ error: "Could not read the queue" }, 500);

  let sent = 0, failed = 0;
  for (const m of (data ?? []) as Msg[]) {
    let res: Result;
    try { res = await send(m); } catch (e) { res = { ok: false, error: e instanceof Error ? e.message : "Send failed" }; }
    await db.rpc("finish_sms", { p_id: m.id, p_ok: res.ok, p_ref: res.ref ?? null, p_error: res.error ?? null });
    res.ok ? sent++ : failed++;
  }
  return json({ sent, failed });
});
