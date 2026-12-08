# Live-mode checks for the slip viewer and coach photo tools (run after live_flow.py on the same database)
import asyncio, os, subprocess
from live_flow import setup, toast, login, logout, nav
from playwright.async_api import async_playwright
U = "http://127.0.0.1:8765/app/"
DB = os.environ.get("FA_DB", "fl")
def sql(q): return subprocess.run(["psql", "-h", "/tmp/pg", "-p", "5544", "-U", "postgres", "-d", DB, "-Atc", q], capture_output=True, text=True).stdout.strip()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 900}, service_workers="block"); pg = await ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await setup(pg); await pg.goto(U)
        await login(pg, "admin@fauzan.mv"); await nav(pg, "payments")
        await pg.click('[data-a=viewslip] >> nth=0'); await pg.wait_for_timeout(1200)
        src = await pg.evaluate("document.querySelector('#slipimg')?.src || document.querySelector('.dialog')?.innerText")
        print("PASS" if "photo.jpg" in src or "/slips/" in src else "FAIL", " admin opens the uploaded slip in the viewer:", src[:90])
        await pg.click('.dialog [data-a=close] >> nth=0'); await logout(pg)
        await login(pg, "hassan@x.mv"); await pg.click('.bnav [data-v=kids]'); await pg.wait_for_timeout(700)
        n = await pg.locator('.kid .avcam').count(); print("PASS" if n >= 1 else "FAIL", " coach sees camera buttons on own students:", n)
        await pg.locator('.kid', has_text="Ahmed Ali").locator('.avcam').click(); await pg.wait_for_timeout(300); await pg.set_input_files('.dialog input[name=photo]', '/tmp/kid.jpg'); await pg.click('.dialog button[type=submit]'); await toast(pg, "coach child photo")
        path = sql("select photo_path from students where name='Ahmed Ali'"); note = sql("select count(*) from notifications where text like 'A coach added a new profile photo%'")
        print("PASS" if path.endswith(".jpg") and note != "0" else "FAIL", " photo saved for the child and parent notified:", path, note)
        print("ERRORS:", errs); await b.close()
asyncio.run(main())
