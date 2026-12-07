// Supabase Edge Function: fb-sync
// Copies new photos from the academy's Facebook page into the website gallery.
// Called every hour by a scheduled job (x-cron-secret header), and by an administrator
// from the admin portal ("Sync now", "Load albums").
// Photos are copied into the site's own storage, so the website never loads anything from Facebook.
//
// Secrets:
//   FB_PAGE_TOKEN       Page access token for the academy page (never sent to the browser)
//   CRON_SECRET         same long random text used by the scheduled job (SMS_CRON_SECRET also accepted)
//   ALLOWED_ORIGIN      your site, e.g. https://fauzanacademy.mv
//   FB_GRAPH_VERSION    optional, default v25.0
import { createClient } from "jsr:@supabase/supabase-js@2";

const env = (k: string) => Deno.env.get(k) ?? "";
const allowed = env("ALLOWED_ORIGIN") || "*";
const cors = {
  "Access-Control-Allow-Origin": allowed, "Vary": "Origin",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const MAX_NEW = 20;                       // photos copied per run; the rest follow next hour
const MAX_BYTES = 5 * 1024 * 1024;

function sameText(a: string, b: string) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  if (x.length !== y.length || x.length === 0) return false;
  let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

async function timed(url: string, init: RequestInit = {}) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20_000);
  try { return await fetch(url, { ...init, signal: ctl.signal }); } finally { clearTimeout(t); }
}

type Img = { source: string; width: number; height: number };
type Photo = { id: string; name?: string; created_time?: string; images?: Img[]; album?: { name?: string } };

async function graph(path: string, params: Record<string, string>) {
  const token = env("FB_PAGE_TOKEN");
  if (!token) throw new Error("Facebook page token is not set (FB_PAGE_TOKEN)");
  const u = new URL(`https://graph.facebook.com/${env("FB_GRAPH_VERSION") || "v25.0"}/${path}`);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  // token in the Authorization header, so it never appears in logged URLs
  const r = await timed(u.toString(), { headers: { Authorization: `Bearer ${token}` } });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || data.error) throw new Error(`Facebook: ${data.error?.message ?? r.status}`);
  return data;
}

function pick(images: Img[] = []) {               // largest copy not wider than 1600 px
  const ok = images.filter(i => i.width <= 1600).sort((a, b) => b.width - a.width);
  return ok[0] ?? [...images].sort((a, b) => a.width - b.width)[0];
}

function fbHost(u: string) {
  try { const h = new URL(u).hostname; return h.endsWith(".fbcdn.net") || h.endsWith(".facebook.com"); } catch { return false; }
}

async function sync(db: ReturnType<typeof createClient>) {
  const { data: row } = await db.from("settings").select("fb").eq("id", 1).single();
  const cfg = (row?.fb ?? {}) as Record<string, unknown>;
  if (!cfg.enabled) return { added: 0, skipped: "Facebook sync is off" };
  const save = (extra: Record<string, unknown>) => db.from("settings").update({ fb: { ...cfg, ...extra } }).eq("id", 1);
  try {
    const page = await graph("me", { fields: "name" });
    const album = typeof cfg.album === "string" && /^\d+$/.test(cfg.album) ? cfg.album : "";
    const list = await graph(album ? `${album}/photos` : "me/photos", { fields: "id,name,created_time,images,album{name}", limit: "50", ...(album ? {} : { type: "uploaded" }) });
    const photos = (list.data ?? []) as Photo[];
    const ids = photos.map(p => String(p.id)).filter(id => /^\d+$/.test(id));
    const [{ data: have }, { data: gone }] = await Promise.all([
      db.from("site_items").select("fb_id").in("fb_id", ids.length ? ids : ["-"]),
      db.from("fb_ignored").select("fb_id").in("fb_id", ids.length ? ids : ["-"]),
    ]);
    const known = new Set([...(have ?? []), ...(gone ?? [])].map(r => r.fb_id));
    let added = 0;
    for (const p of photos.reverse()) {                     // oldest first, so the newest ends up on top
      if (added >= MAX_NEW) break;
      if (!/^\d+$/.test(String(p.id)) || known.has(String(p.id))) continue;
      const img = pick(p.images);
      if (!img || !fbHost(img.source)) continue;
      const r = await timed(img.source);
      const type = r.headers.get("content-type") ?? "";
      if (!r.ok || !/^image\/(jpeg|png|webp)$/.test(type)) continue;
      const bytes = new Uint8Array(await r.arrayBuffer());
      if (bytes.length > MAX_BYTES) continue;
      const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
      const path = `gallery/fb-${p.id}.${ext}`;
      const up = await db.storage.from("site").upload(path, bytes, { contentType: type, upsert: true });
      if (up.error) throw new Error("Could not save a photo: " + up.error.message);
      const caption = (p.name ?? "").replace(/\s+/g, " ").trim();
      const { error } = await db.from("site_items").insert({
        kind: "gallery", fb_id: String(p.id), image_path: path,
        title: caption.slice(0, 80) || "Academy photo", body: caption.length > 80 ? caption.slice(0, 300) : null,
        date: (p.created_time ?? "").slice(0, 10) || null,
        category: (p.album?.name ?? cfg.album_name ?? "") as string || "Academy",
        published: cfg.approve === false, sort: 0,
      });
      if (error && !String(error.message).includes("duplicate")) throw new Error("Could not add a photo: " + error.message);
      if (!error) added++;
    }
    await save({ page_name: page.name ?? "", last_sync: new Date().toISOString(), last_error: "", last_added: added });
    return { added, page: page.name ?? "" };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Sync failed";
    await save({ last_sync: new Date().toISOString(), last_error: msg.slice(0, 300) });
    return { added: 0, error: msg };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Not allowed" }, 405);
  const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });

  // scheduled run
  const cron = req.headers.get("x-cron-secret");
  if (cron !== null) {
    const secret = env("CRON_SECRET") || env("SMS_CRON_SECRET");
    if (secret.length < 24 || !sameText(cron, secret)) return json({ error: "Not allowed" }, 403);
    return json(await sync(db));
  }

  // administrator in the admin portal
  if (allowed !== "*" && req.headers.get("origin") !== allowed) return json({ error: "Not allowed" }, 403);
  const caller = createClient(env("SUPABASE_URL"), env("SUPABASE_ANON_KEY"), { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
  const { data: { user } } = await caller.auth.getUser();
  if (!user) return json({ error: "Please sign in again" }, 401);
  const { data: isAdmin } = await caller.rpc("is_admin");
  if (!isAdmin) return json({ error: "Only administrators can do this" }, 403);

  const b = await req.json().catch(() => ({}));
  if (b.action === "albums") {
    try {
      const page = await graph("me", { fields: "name" });
      const a = await graph("me/albums", { fields: "id,name,count", limit: "100" });
      return json({ page: page.name ?? "", albums: (a.data ?? []).map((x: { id: string; name: string; count?: number }) => ({ id: String(x.id), name: x.name, count: x.count ?? 0 })) });
    } catch (e) { return json({ error: e instanceof Error ? e.message : "Could not reach Facebook" }, 502); }
  }
  if (b.action === "sync") {
    const r = await sync(db);
    await db.from("audit_log").insert({ actor: user.id, actor_name: "Admin", action: `Synced Facebook photos (${r.added} new)` });
    return json(r, r.error ? 502 : 200);
  }
  return json({ error: "Unknown action" }, 400);
});
