# Live-mode checks for removing and restoring people (run after live_flow.py on the same database)
import asyncio, os, subprocess
from live_flow import setup, toast, login, nav
from playwright.async_api import async_playwright
U = "http://127.0.0.1:8765/app/"
DB = os.environ.get("FA_DB", "fl")
def sql(q): return subprocess.run(["psql", "-h", "/tmp/pg", "-p", "5544", "-U", "postgres", "-d", DB, "-Atc", q], capture_output=True, text=True).stdout.strip()
def check(ok, label, extra=""): print("PASS" if ok else "FAIL", "", label, extra)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 1366, "height": 900}, service_workers="block"); pg = await ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await setup(pg); await pg.goto(U); await login(pg, "admin@fauzan.mv")
        logins_before = int(sql("select count(*) from auth.users"))
        await nav(pg, "students"); await pg.locator('main tbody tr', has_text="Ahmed Ali").locator('[data-a=remove]').click(); await pg.wait_for_timeout(800)
        txt = await pg.inner_text('.dialog'); await pg.click('.dialog button[type=submit]'); await toast(pg, "remove student")
        check("archived" in txt and sql("select status from students where name = 'Ahmed Ali'") == "Archived", "student with attendance is archived, not deleted")
        check(sql("select count(*) from attendance") != "0", "their attendance is kept")
        check(int(sql("select count(*) from auth.users")) == logins_before - 1, "their app login was closed")
        await nav(pg, "coaches"); await pg.click('[data-a=remove] >> nth=0'); await pg.wait_for_timeout(800); await pg.click('.dialog button[type=submit]'); await toast(pg, "remove coach")
        check(sql("select status from coaches limit 1") == "Archived" and sql("select count(*) from classes where coach_id is not null") == "0", "coach archived and taken off their classes")
        await pg.click('[data-a=filt][data-k=carch]'); await pg.wait_for_timeout(500); await pg.click('[data-a=restore] >> nth=0'); await toast(pg, "restore coach")
        check(sql("select status from coaches limit 1") == "Active", "coach restored")
        check(sql("select count(*) from auth.users where id = '00000000-0000-0000-0000-00000000ad01'") == "1", "admin login untouched")
        print("ERRORS:", errs); await b.close()
asyncio.run(main())
