/* Test-only stand-in for supabase-js v2: same method shapes the app uses, backed by tests/bridge.py. */
(function () {
  const post = b => fetch("/__q", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then(r => r.json());
  let session = JSON.parse(sessionStorage.getItem("mock-session") || "null");
  const uid = () => session && session.user.id;
  const aal = () => (session && session.aal) || "aal1";
  const save = () => sessionStorage.setItem("mock-session", JSON.stringify(session));
  const fkey = () => "mock-factors-" + uid();
  const factors = () => JSON.parse(localStorage.getItem(fkey()) || "[]");
  const setFactors = f => localStorage.setItem(fkey(), JSON.stringify(f));
  class Q {
    constructor(table) { this.q = { op: "table", table, action: "select", filters: [], order: [] }; }
    select(cols) { if (this.q.action === "select") this.q.cols = cols || "*"; else this.q.returning = cols; return this; }
    insert(row) { this.q.action = "insert"; this.q.row = row; return this; }
    upsert(row, o) { this.q.action = "upsert"; this.q.row = row; this.q.onConflict = o && o.onConflict; return this; }
    update(row) { this.q.action = "update"; this.q.row = row; return this; }
    delete() { this.q.action = "delete"; return this; }
    eq(c, v) { this.q.filters.push(["eq", c, v]); return this; }
    neq(c, v) { this.q.filters.push(["neq", c, v]); return this; }
    in(c, v) { this.q.filters.push(["in", c, v]); return this; }
    gte(c, v) { this.q.filters.push(["gte", c, v]); return this; }
    lte(c, v) { this.q.filters.push(["lte", c, v]); return this; }
    or(expr) { this.q.filters.push(["or", expr, null]); return this; }
    order(c, o) { this.q.order.push([c, !(o && o.ascending === false)]); return this; }
    range(a, b) { this.q.range = [a, b]; return this; }
    limit(n) { this.q.limit = n; return this; }
    single() { this.q.single = "single"; return this; }
    maybeSingle() { this.q.single = "maybe"; return this; }
    then(res, rej) { return post({ ...this.q, uid: uid(), aal: aal() }).then(r => ({ data: r.data ?? null, error: r.error || null })).then(res, rej); }
  }
  window.supabase = {
    createClient() {
      return {
        from: t => new Q(t),
        rpc: (fn, args) => post({ op: "rpc", fn, args, uid: uid(), aal: aal() }).then(r => ({ data: r.data ?? null, error: r.error || null })),
        auth: {
          async signInWithPassword({ email }) { const r = await post({ op: "login", email }); if (r.error) return { data: null, error: r.error }; session = { user: { id: r.data.id, email }, aal: "aal1" }; save(); return { data: { session }, error: null }; },
          async getSession() { return { data: { session } }; },
          async getUser() { return { data: { user: session && session.user } }; },
          async signOut() { session = null; sessionStorage.removeItem("mock-session"); return {}; },
          async resetPasswordForEmail() { return { data: {}, error: null }; },
          async updateUser() { return { data: {}, error: null }; },
          mfa: {
            async getAuthenticatorAssuranceLevel() { return { data: { currentLevel: aal(), nextLevel: factors().some(f => f.status === "verified") ? "aal2" : "aal1" } }; },
            async listFactors() { const f = factors(); return { data: { all: f, totp: f.filter(x => x.status === "verified") } }; },
            async unenroll({ factorId }) { setFactors(factors().filter(f => f.id !== factorId)); return { data: {}, error: null }; },
            async enroll() { const id = "f-" + Math.random().toString(36).slice(2); setFactors([...factors(), { id, status: "unverified" }]); return { data: { id, totp: { qr_code: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='10' height='10'/>", secret: "JBSWY3DPEHPK3PXP" } }, error: null }; },
            async challenge() { return { data: { id: "c1" }, error: null }; },
            async verify({ factorId, code }) { if (code !== "123456") return { data: null, error: { message: "Invalid TOTP code" } }; setFactors(factors().map(f => f.id === factorId ? { ...f, status: "verified" } : f)); session.aal = "aal2"; save(); return { data: {}, error: null }; }
          },
          onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; }
        },
        storage: { from: b => ({
          upload: (path) => post({ op: "upload", bucket: b, path, uid: uid(), aal: aal() }).then(r => ({ data: r.data, error: r.error || null })),
          createSignedUrls: async paths => ({ data: paths.map(p => ({ signedUrl: "/assets/logo.jpg?" + p })) }),
          createSignedUrl: async p => ({ data: { signedUrl: "/assets/logo.jpg?" + p } }),
          getPublicUrl: p => ({ data: { publicUrl: "/assets/" + p } }) }) },
        functions: { invoke: (name, { body }) => post({ op: "edge", name, body, uid: uid(), aal: aal() }).then(r => ({ data: r.data, error: r.error || null })) },
        channel: () => ({ on() { return this; }, subscribe() { return this; } })
      };
    }
  };
})();
