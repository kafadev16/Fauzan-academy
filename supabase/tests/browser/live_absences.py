# Live-mode checks for absence reasons, parent absence reports and the admin's charge decision
# (run after live_flow.py on the same database)
import asyncio, os, subprocess
from live_flow import setup, toast, login, logout, nav
from playwright.async_api import async_playwright
U = "http://127.0.0.1:8765/app/"
DB = os.environ.get("FA_DB", "fl")
def sql(q): return subprocess.run(["psql", "-h", "/tmp/pg", "-p", "5544", "-U", "postgres", "-d", DB, "-Atc", q], capture_output=True, text=True).stdout.strip()
def check(ok, label, extra=""): print("PASS" if ok else "FAIL", "", label, extra)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 900}, service_workers="block"); pg = await ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await setup(pg); await pg.goto(U)
        # parent reports an upcoming absence
        await login(pg, "+960 777 1234"); await pg.click('.bnav [data-v=classes]'); await pg.wait_for_timeout(700)
        await pg.click('[data-a=report] >> nth=0'); await pg.wait_for_timeout(300)
        await pg.select_option('.dialog select[name=reason]', 'Sick'); await pg.fill('.dialog input[name=note]', 'Fever'); await pg.click('.dialog button[type=submit]'); await toast(pg, "parent report")
        check(sql("select reason || '/' || note from absence_notices") == "Sick/Fever", "parent's absence report saved")
        check(sql("select count(*) from notifications where text like '%will miss%Sick'") != "0", "coach notified of the reported absence")
        await logout(pg)
        # admin corrects today's register: absent with a reason
        await login(pg, "admin@fauzan.mv"); await nav(pg, "attendance"); await pg.wait_for_timeout(500)
        await pg.click('[data-a=aregister]:not([disabled]) >> nth=0'); await pg.wait_for_timeout(700)
        await pg.click('[data-a=mark][data-s=A] >> nth=0'); await pg.wait_for_timeout(300)
        pre = await pg.input_value('select[data-reason] >> nth=0'); dis = await pg.is_disabled('[data-a=submitatt]')
        check((pre == "" and dis) or (pre == "Sick" and not dis), "absence needs a reason; a parent's reported reason is filled in", f"(pre-filled: {pre or 'none'}, submit blocked: {dis})")
        await pg.select_option('select[data-reason] >> nth=0', 'Injury'); await pg.wait_for_timeout(300)
        await pg.click('[data-a=submitatt]'); await toast(pg, "save correction")
        check(sql("select reason from attendance where status = 'A'") == "Injury", "absence reason stored")
        before = sql("select coalesce(sum(gross),0) from v_monthly_fees where month = to_char(now(), 'YYYY-MM')")
        await nav(pg, "absences"); await pg.wait_for_timeout(600)
        await pg.click('[data-a=absdec][data-c=""] >> nth=0'); await toast(pg, "don't charge")
        after = sql("select coalesce(sum(gross),0) from v_monthly_fees where month = to_char(now(), 'YYYY-MM')")
        check(sql("select decision from attendance where status = 'A'") == "waive" and float(after) < float(before), "admin's 'don't charge' lowers the month's fee", f"({before} -> {after})")
        print("ERRORS:", errs); await b.close()
asyncio.run(main())
