"""Builds the production site: minifies source/public into public/ (run from the project folder: python3 tools/build.py)."""
import shutil
import subprocess, re, os, sys
SRC, OUT = sys.argv[1] if len(sys.argv) > 1 else "source/public", sys.argv[2] if len(sys.argv) > 2 else "public"
E = sys.argv[3] if len(sys.argv) > 3 else "esbuild"
def esb(code, loader):
    r = subprocess.run(([E] if E != "esbuild" else ["npx", "--yes", "esbuild@0.24.0"]) + [f"--loader={loader}", "--minify", "--legal-comments=none", "--target=es2020" if loader=="js" else "--target=chrome90"], input=code, capture_output=True, text=True)
    if r.returncode: raise SystemExit(r.stderr)
    return r.stdout.strip()
shutil.rmtree(OUT, ignore_errors=True)
for root, _, files in os.walk(SRC):
    for f in files:
        sp = os.path.join(root, f); op = os.path.join(OUT, os.path.relpath(sp, SRC)); os.makedirs(os.path.dirname(op), exist_ok=True)
        if f == "config.js":
            s = open(sp).read(); s = re.sub(r"/\*.*?\*/\s*", "", s, flags=re.S); open(op, "w").write(s)
        elif f.endswith(".js"):
            code = open(sp).read()
            if f == "sw.js":   # new cache version on every build, so installed apps offer "Update now"
                import time; code = re.sub(r'const VERSION = "[^"]*"', 'const VERSION = "fa-' + time.strftime("%Y%m%d%H%M%S") + '"', code)
            open(op, "w").write(esb(code, "js"))
        elif f.endswith(".html"):
            s = open(sp).read()
            s = re.sub(r"<style>(.*?)</style>", lambda m: "<style>" + esb(m.group(1), "css") + "</style>", s, flags=re.S)
            s = re.sub(r"<!--.*?-->", "", s, flags=re.S)
            s = re.sub(r">\s+<", "> <", s); s = re.sub(r"[ \t]*\n[ \t]*", "\n", s); s = re.sub(r"\n+", "\n", s)
            open(op, "w").write(s.strip())
        else:
            open(op, "wb").write(open(sp, "rb").read())
