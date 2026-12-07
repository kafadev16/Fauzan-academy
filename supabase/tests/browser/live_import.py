# Live-mode check of the spreadsheet import (run after live_flow.py on the same database).
# Uses a stand-in for the Excel library that returns the rows of a test sheet (set XLSX_SHIM to its path).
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
        await setup(pg)
        await pg.route("**/xlsx.full.min.js", lambda r: r.fulfill(path=os.environ.get("XLSX_SHIM", "/tmp/xlsx_shim.js"), content_type="application/javascript"))
        await pg.goto(U); await login(pg, "admin@fauzan.mv"); await nav(pg, "students")
        s0, p0 = int(sql("select count(*) from students")), int(sql("select count(*) from parents"))
        await pg.click('[data-a=importxl]'); await pg.wait_for_timeout(300); await pg.set_input_files('.dialog input[name=sheet]', '/tmp/import_test.xlsx')
        await pg.click('.dialog button[type=submit]'); await pg.wait_for_timeout(1200)
        await pg.click('.dialog button[type=submit]'); await pg.wait_for_timeout(1500)
        pv = await pg.inner_text(".dialog")
        check("Rows that will not be imported" in pv and sql("select count(*) from students") == str(s0), "preview shows problems and saves nothing")
        await pg.click('.dialog button[type=submit]'); await toast(pg, "import")
        s1, p1 = int(sql("select count(*) from students")), int(sql("select count(*) from parents"))
        check(s1 - s0 == 3 and p1 - p0 == 2, "students and families created", f"(+{s1 - s0} students, +{p1 - p0} parents)")
        check(sql("select count(distinct parent_id) from students where name in ('Ibrahim Shiyam','Mariyam Shiyam')") == "1", "siblings linked to one parent")
        check(sql("select dob from students where name = 'Mariyam Shiyam'") == "2017-02-15", "day/month/year date read correctly")
        check(sql("select count(*) from students s join parents p on p.id = s.parent_id where s.name = 'Ahmed Ali' and regexp_replace(p.phone, '\\D', '', 'g') like '%7771234'") == "1", "existing family recognised by phone (no duplicate)")
        # importing the same sheet again adds nothing
        await pg.click('[data-a=importxl]'); await pg.wait_for_timeout(300); await pg.set_input_files('.dialog input[name=sheet]', '/tmp/import_test.xlsx')
        await pg.click('.dialog button[type=submit]'); await pg.wait_for_timeout(1200); await pg.click('.dialog button[type=submit]'); await pg.wait_for_timeout(1500)
        check("Nothing to import" in await pg.inner_text('.dialog'), "importing the same sheet twice adds nothing")
        print("ERRORS:", errs); await b.close()
asyncio.run(main())
