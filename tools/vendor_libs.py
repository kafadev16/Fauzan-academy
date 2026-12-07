"""Serve the app's code libraries from your own website instead of public CDNs.

Run once on a computer with internet, from the project folder:   python3 tools/vendor_libs.py
It downloads the exact pinned versions from the official npm registry, checks each download against the
fingerprint (sha512) that npm publishes for it, saves the files into public/vendor/ (and source/public/vendor/),
switches the app to use them, and removes the CDN sites from the security policy in vercel.json.
Then deploy the public/ folder as usual. Needs only Python 3.8+ (no extra packages).
"""
import base64, hashlib, io, json, os, re, sys, tarfile, urllib.request

LIBS = [  # (npm package, version, file inside the package, saved as)
    ("@supabase/supabase-js", "2.45.4", "package/dist/umd/supabase.js", "supabase.js"),
    ("jspdf", "2.5.1", "package/dist/jspdf.umd.min.js", "jspdf.umd.min.js"),
    ("xlsx", "0.18.5", "package/dist/xlsx.full.min.js", "xlsx.full.min.js"),
]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TARGETS = [os.path.join(ROOT, "public"), os.path.join(ROOT, "source", "public")]

def get(url):
    with urllib.request.urlopen(url, timeout=60) as r:
        return r.read()

def main():
    report = {}
    for pkg, ver, inner, name in LIBS:
        meta = json.loads(get(f"https://registry.npmjs.org/{pkg.replace('/', '%2F')}/{ver}"))
        algo, want = meta["dist"]["integrity"].split("-", 1)
        if algo != "sha512": sys.exit(f"Unexpected fingerprint type for {pkg}")
        tgz = get(meta["dist"]["tarball"])
        if base64.b64encode(hashlib.sha512(tgz).digest()).decode() != want:
            sys.exit(f"STOPPED: {pkg}@{ver} does not match npm's published fingerprint. Nothing was changed.")
        with tarfile.open(fileobj=io.BytesIO(tgz), mode="r:gz") as t:
            data = t.extractfile(inner).read()
        report[name] = "sha384-" + base64.b64encode(hashlib.sha384(data).digest()).decode()
        for d in TARGETS:
            if os.path.isdir(d):
                os.makedirs(os.path.join(d, "vendor"), exist_ok=True)
                open(os.path.join(d, "vendor", name), "wb").write(data)
        print(f"ok  {pkg}@{ver}  ({len(data):,} bytes, verified)")
    for d in TARGETS:
        if not os.path.isdir(d): continue
        cfg = os.path.join(d, "config.js")
        if os.path.exists(cfg):
            s = open(cfg).read()
            s = re.sub(r"selfHostedLibs:\s*false", "selfHostedLibs: true", s)
            open(cfg, "w").write(s)
        vj = os.path.join(d, "vercel.json")
        if os.path.exists(vj):
            s = open(vj).read()
            s = s.replace(" https://cdn.jsdelivr.net", "").replace(" https://cdnjs.cloudflare.com", "")
            open(vj, "w").write(s)
        open(os.path.join(d, "vendor", "FINGERPRINTS.txt"), "w").write("\n".join(f"{k}  {v}" for k, v in report.items()) + "\n")
    print("\nDone. The app now loads its libraries only from your own site, and the CDNs are no longer allowed to run code on it.")
    print("Deploy the public/ folder as usual.")

if __name__ == "__main__":
    main()
