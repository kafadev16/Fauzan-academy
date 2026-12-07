"""Test-only bridge: serves the app and answers a mock supabase-js client by running SQL on a local
Postgres through psql, with the caller's role and JWT claims applied so RLS is enforced. Not for production."""
import json, subprocess, sys, uuid, re
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial

PSQL = ["psql", "-h", "/tmp/pg", "-p", "5544", "-U", "postgres", "-d", sys.argv[2] if len(sys.argv) > 2 else "fa", "-tAq", "-v", "ON_ERROR_STOP=1"]
ROOT = sys.argv[1]

def lit(v):
    if v is None: return "null"
    if isinstance(v, bool): return "true" if v else "false"
    if isinstance(v, (int, float)): return repr(v)
    if isinstance(v, list) and any(isinstance(x, (dict, list)) for x in v): return "'" + json.dumps(v).replace("'", "''") + "'"  # JSON array (like PostgREST)
    if isinstance(v, list): return "'{" + ",".join(str(x).replace("'", "''") for x in v) + "}'"
    if isinstance(v, dict): return "'" + json.dumps(v).replace("'", "''") + "'"
    return "'" + str(v).replace("'", "''") + "'"
ident = lambda s: '"' + re.sub(r'[^\w]', '', s) + '"'

def run(sql, uid=None, role="authenticated", aal="aal1"):
    claims = json.dumps({"sub": uid, "role": role, "aal": aal or "aal1"} if uid else {"role": "anon"})
    r = role if role in ("postgres", "service_role") else ("anon" if not uid else role)
    full = f"begin; set local role {r}; select set_config('request.jwt.claims', {lit(claims)}, true);\n{sql};\ncommit;"
    p = subprocess.run(PSQL, input=full, capture_output=True, text=True)
    if p.returncode:
        m = re.search(r"ERROR:\s+(.*)", p.stderr); return None, (m.group(1) if m else p.stderr.strip())
    out = p.stdout.split("\n", 1)[1] if "\n" in p.stdout else ""   # drop the set_config() output line
    out = "\n".join(l for l in out.split("\n") if l.strip()).strip()
    return (json.loads(out) if out else None), None

def where(filters):
    out = []
    for op, col, val in filters:
        if op == "or":   # PostgREST style: "col.op.value,col.op.value"
            parts = []
            for term in col.split(","):
                cc, o, v = term.split(".", 2)
                parts.append(f"{ident(cc)} {dict(eq='=', gte='>=', lte='<=', neq='<>')[o]} {lit(v)}")
            out.append("(" + " or ".join(parts) + ")"); continue
        c = ".".join(ident(x) for x in col.split("."))
        if op == "in": out.append(f"{c} in ({','.join(lit(v) for v in val) or 'null'})")
        else: out.append(f"{c} {dict(eq='=', gte='>=', lte='<=', neq='<>')[op]} {lit(val)}")
    return (" where " + " and ".join(out)) if out else ""

def table(q, uid):
    aal = q.get("aal")
    t, act = ident(q["table"]), q["action"]
    if act == "select":
        cols = q.get("cols") or "*"; join = ""
        m = re.search(r"(\w+)!inner\(([^)]*)\)", cols)
        if m:
            cols = cols.replace(m.group(0), "").strip(", ")
            join = f" join public.{ident(m.group(1))} on {ident(m.group(1))}.id = {t}.session_id"
            cols = ",".join(f"{t}.*" if c.strip() == "*" else f"{t}.{ident(c.strip())}" for c in cols.split(","))
        elif cols != "*": cols = ",".join(ident(c.strip()) for c in cols.split(","))
        order = (" order by " + ",".join(f"{t + '.' if join else ''}{ident(c)} {'asc' if a else 'desc'}" for c, a in q["order"])) if q.get("order") else ""
        lim = f" limit {int(q['range'][1]) - int(q['range'][0]) + 1} offset {int(q['range'][0])}" if q.get("range") else (f" limit {int(q['limit'])}" if q.get("limit") else "")
        sql = f"select coalesce(json_agg(x), '[]') from (select {cols} from public.{t}{join}{where(q.get('filters', []))}{order}{lim}) x"
    elif act in ("insert", "upsert"):
        rows = q["row"] if isinstance(q["row"], list) else [q["row"]]
        cols = list(rows[0].keys())
        vals = ",".join("(" + ",".join(lit(r.get(c)) for c in cols) + ")" for r in rows)
        conflict = ""
        if act == "upsert":
            key = q.get("onConflict") or {"notification_prefs": "profile_id"}.get(q["table"], "id")
            conflict = f" on conflict ({ident(key)}) do update set " + ",".join(f"{ident(c)} = excluded.{ident(c)}" for c in cols)
        sql = f"with r as (insert into public.{t} ({','.join(ident(c) for c in cols)}) values {vals}{conflict} returning *) select coalesce(json_agg(r), '[]') from r"
        if not q.get("returning") and not q.get("single"):  # supabase-js default: return=minimal (no SELECT needed)
            sql = f"insert into public.{t} ({','.join(ident(c) for c in cols)}) values {vals}{conflict}; select '[]'"
    elif act == "update":
        sets = ",".join(f"{ident(k)} = {lit(v)}" for k, v in q["row"].items())
        sql = f"with r as (update public.{t} set {sets}{where(q.get('filters', []))} returning *) select coalesce(json_agg(r), '[]') from r"
        if not q.get("returning") and not q.get("single"):  # supabase-js default: return=minimal
            sql = f"update public.{t} set {sets}{where(q.get('filters', []))}; select '[]'"
    elif act == "delete":
        sql = f"with r as (delete from public.{t}{where(q.get('filters', []))} returning *) select coalesce(json_agg(r), '[]') from r"
    data, err = run(sql, uid, aal=aal)
    if err: return {"error": {"message": err}}
    if q.get("single") in ("single", "maybe"):
        if not data and q["single"] == "single": return {"error": {"message": "JSON object requested, multiple (or no) rows returned"}}
        data = data[0] if data else None
    return {"data": data}

def rpc(q, uid):
    args = ",".join(f"{ident(k)} => {lit(v)}" for k, v in (q.get("args") or {}).items())
    data, err = run(f"select to_json(x.r) from (select public.{ident(q['fn'])}({args}) as r) x", uid, aal=q.get("aal"))
    if err and "could not identify" in err:  # void result
        data, err = run(f"select public.{ident(q['fn'])}({args}); select 'null'", uid, aal=q.get("aal"))
    return {"error": {"message": err}} if err else {"data": data}

def edge(q, uid):
    """Mirrors supabase/functions/admin-users for tests: create a login and link it."""
    b = q["body"]
    if q.get("name") == "register":   # mirrors functions/register: bot trap, then the validated, rate-limited database function
        if b.get("website"): return {"data": {"ok": True}}
        p = {k: b.get(k) for k in ["student_name","dob","gender","program","parent_name","phone","email","notes","photo_consent"]}
        _, err = run(f"select public.submit_registration({lit(p)}::jsonb, '127.0.0.1'); select '1'", None, "service_role")
        return {"data": {"error": err}} if err else {"data": {"ok": True}}
    role, _ = run("select to_json(role) from profiles where id = " + lit(uid), "00000000-0000-0000-0000-000000000000", "postgres") if False else (None, None)
    me, err = run("select to_json(public.is_admin())", uid, aal=q.get("aal"))
    if not me: return {"data": {"error": "Only administrators can manage logins"}}
    kind = b["kind"]
    if b.get("action") == "set_password": return {"data": {"ok": True}}
    tbl = {"parent": "parents", "coach": "coaches", "student": "students"}.get(kind)
    ent = None
    if tbl:
        ent, _ = run(f"select row_to_json(x) from public.{tbl} x where id = {lit(b['entity_id'])}", None, "postgres")
    email = (b.get("email") or "").lower() or None
    if kind == "student": email = ent["code"].lower() + "@students.fauzan-academy.app"
    elif not email: email = "p" + re.sub(r"\D", "", b.get("phone") or "") + "@parents.fauzan-academy.app"
    uidn = str(uuid.uuid4())
    sql = (f"insert into auth.users(id,email) values ({lit(uidn)},{lit(email)}); "
           f"insert into public.profiles(id,role,full_name,email) values ({lit(uidn)},{lit(kind)},{lit(b.get('name') or (ent or {}).get('name') or '')},{lit(email)})")
    if tbl: sql += f"; update public.{tbl} set profile_id = {lit(uidn)} where id = {lit(b['entity_id'])}"
    _, err = run(sql + "; select '1'", None, "postgres")
    if err: return {"data": {"error": err}}
    return {"data": {"login": email, "invited": bool(b.get("email") and not b.get("password"))}}

CSP = json.load(open(ROOT + "/vercel.json"))["headers"][0]["headers"][0]["value"]
class H(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self):   # serve pages with the production Content-Security-Policy so the tests catch anything it would block
        if self.command == "GET": self.send_header("Content-Security-Policy", CSP.replace(" upgrade-insecure-requests", ""))
        super().end_headers()
    def do_POST(self):
        q = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        uid = q.get("uid")
        if q["op"] == "login":
            d, e = run(f"select to_json(id) from auth.users where email = {lit(q['email'].lower())}", None, "postgres")
            out = {"data": {"id": d}} if d else {"error": {"message": "Invalid login credentials"}}
        elif q["op"] == "table": out = table(q, uid)
        elif q["op"] == "rpc": out = rpc(q, uid)
        elif q["op"] == "upload":
            _, e = run(f"insert into storage.objects(bucket_id, name) values ({lit(q['bucket'])}, {lit(q['path'])}); select '1'", uid, aal=q.get("aal"))
            out = {"error": {"message": e}} if e else {"data": {"path": q["path"]}}
        elif q["op"] == "edge": out = edge(q, uid)
        else: out = {"error": {"message": "unknown op"}}
        b = json.dumps(out).encode(); self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)

if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 8765), partial(H, directory=ROOT)).serve_forever()
