import asyncio, re
from playwright.async_api import async_playwright
B="http://127.0.0.1:8765"
CFG='window.FA_CONFIG={supabaseUrl:"http://mock",supabaseAnonKey:"k",loginDomain:"fauzan-academy.app",vapidPublicKey:"",appPath:"/app/",allowDemo:false,selfHostedLibs:true};'
MOCK=open(__import__('os').path.join(__import__('os').path.dirname(__file__), '..', 'mock-supabase.js')).read()
warn=[]
async def setup(pg):
    await pg.route("**/config.js", lambda r: r.fulfill(body=CFG, content_type="application/javascript"))
    await pg.route("**/vendor/supabase.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
    await pg.route("**/supabase-js@*/**", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
    pg.on("pageerror", lambda e: warn.append("PAGEERROR "+str(e)))
async def toast(pg, label):
    await pg.locator("body.busy").wait_for(state="detached", timeout=45000)
    await pg.locator(".toast").wait_for(state="visible", timeout=10000)
    t = await pg.evaluate("document.querySelector('.toast')?.textContent||''")
    print(f"  {label}: {t}")
    if t.startswith("⚠"): warn.append(label+": "+t)
async def login(pg, ident):
    await pg.goto(B+"/app/"); await pg.wait_for_timeout(600)
    await pg.fill('form[data-f=login] input[name=id]', ident); await pg.fill('form[data-f=login] input[name=pw]', 'whatever1')
    await pg.click('form[data-f=login] button[type=submit]')
    await pg.wait_for_selector("form[data-f=mfa], .side, .bnav", state="attached", timeout=15000)
    if await pg.query_selector('form[data-f=mfa]'):
        print("  2-step screen:", await pg.inner_text('.formside h1'))
        await pg.fill('form[data-f=mfa] input[name=code]', '123456'); await pg.click('form[data-f=mfa] button[type=submit]')
        await pg.wait_for_selector(".side, .bnav", state="attached", timeout=15000)
        await pg.locator("form[data-f=mfa]").wait_for(state="detached", timeout=15000)
    err = await pg.evaluate("document.querySelector('.banner.c-bad')?.textContent||''")
    if err: warn.append(f"login {ident}: {err}")
    print("login", ident, "->", await pg.evaluate("document.querySelector('.t, .a-top h2')?.textContent||'(login page)'"))
async def logout(pg):
    await pg.click("[data-a=account]"); await pg.click(".dialog [data-a=logout]"); await pg.wait_for_timeout(600)
async def modal_submit(pg):
    await pg.click('.dialog button[type=submit]')
    await pg.locator("#modal").wait_for(state="hidden", timeout=45000)
async def nav(pg, v): await pg.click(f'.side [data-v={v}]'); await pg.wait_for_timeout(500)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=__import__("os").environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width":1366,"height":900}, service_workers="block"); pg = await ctx.new_page(); await setup(pg)
        # ---- admin builds the academy
        await login(pg, "admin@fauzan.mv")
        await nav(pg,"coaches"); await pg.click('[data-a=editcoach]'); await pg.fill('.dialog input[name=name]','Hassan Rasheed'); await pg.fill('.dialog input[name=email]','hassan@x.mv'); await pg.fill('.dialog input[name=quals]','Licensed coach, First aid'); await pg.set_input_files('.dialog input[name=photo]','/tmp/coach.jpg'); await modal_submit(pg); await toast(pg,"add coach")
        await nav(pg,"programs"); await pg.click('[data-a=editclass]'); await pg.fill('.dialog input[name=name]','Football U12')
        await pg.select_option('.dialog select[name=prog]', label='Football'); await pg.fill('.dialog input[name=loc]','Football Ground'); await pg.fill('.dialog input[name=start]','06:00'); await pg.fill('.dialog input[name=end]','07:30')
        for i in range(7): await pg.check(f'.dialog input[name=days][value="{i}"]')
        await modal_submit(pg); await toast(pg,"add class")
        await nav(pg,"parents"); await pg.click('[data-a=editparent]'); await pg.fill('.dialog input[name=name]','Ali Hassan'); await pg.fill('.dialog input[name=phone]','+960 777 1234'); await modal_submit(pg); await toast(pg,"add parent")
        await nav(pg,"students"); await pg.click('.filters [data-a=addstudent]'); await pg.fill('.dialog input[name=name]','Ahmed Ali'); await pg.fill('.dialog input[name=dob]','2014-05-12')
        await pg.select_option('.dialog select[name=parent]', label='Ali Hassan'); await pg.set_input_files('.dialog input[name=photo]','/tmp/photo.jpg'); await modal_submit(pg); await toast(pg,"add student")
        print("  students table:", (await pg.inner_text('main .card')).replace("\n"," | ")[:160])
        await nav(pg,"logins")
        for kind, pw in [("coach","Coach12345"),("parent","Parent12345"),("student","Student1234")]:
            await pg.click(f'[data-a=login][data-kind={kind}]'); await pg.fill('.dialog input[name=password]', pw); await modal_submit(pg); await toast(pg, "login for "+kind)
        await nav(pg,"sessions"); print("  sessions rows this week:", await pg.evaluate("document.querySelectorAll('main tbody tr').length"))
        # ---- coach marks attendance
        await logout(pg); await login(pg, "hassan@x.mv")
        await pg.click("[data-a=account]"); await pg.set_input_files('.dialog form[data-f=myphoto] input[name=photo]','/tmp/coach.jpg'); await pg.click('.dialog form[data-f=myphoto] button[type=submit]'); await toast(pg,"coach own photo")
        await pg.click('.card [data-a=register]'); await pg.wait_for_timeout(400); await pg.click('[data-a=allp]'); await pg.click('[data-a=submitatt]'); await toast(pg,"coach submit")
        # ---- parent sees charge, uploads slip
        await logout(pg); await login(pg, "+960 777 1234")
        print("  parent home photo shown:", await pg.evaluate("!!document.querySelector('main .av img')"))
        print("  parent home:", (await pg.inner_text('main')).replace("\n"," | ")[:220])
        await pg.click('.bnav [data-v=pay]'); await pg.wait_for_timeout(400); await pg.click('.card [data-a=upload]'); await pg.fill('.dialog input[name=ref]','BML777'); await pg.set_input_files('.dialog input[name=slip]','/tmp/photo.jpg'); await modal_submit(pg); await toast(pg,"parent upload")
        await pg.click('.bnav [data-v=notes]'); await pg.wait_for_timeout(400); print("  parent notes:", (await pg.inner_text('main .card')).replace("\n"," | ")[:200])
        # ---- student
        await logout(pg); await login(pg, "STU-001")
        print("  student home:", (await pg.inner_text('main')).replace("\n"," | ")[:160])
        # ---- admin verifies, invoices, finance, reports, website, announce, settings, coach attendance, cancel
        await logout(pg); await login(pg, "admin@fauzan.mv")
        await nav(pg,"payments"); await pg.click('[data-a=verify]'); await toast(pg,"verify payment")
        await nav(pg,"billing"); await pg.click('[data-a=sendinv]'); await toast(pg,"send invoices")
        await nav(pg,"coachatt"); await pg.click('[data-a=approveca]'); await toast(pg,"approve coach att")
        await nav(pg,"finance"); await pg.click('[data-a=addexpense]'); await pg.fill('.dialog input[name=amount]','300'); await pg.fill('.dialog input[name=desc]','Cones'); await pg.set_input_files('.dialog input[name=file]','/tmp/photo.jpg'); await modal_submit(pg); await toast(pg,"add expense")
        print("  finance kpis:", (await pg.inner_text('main .kpi')).replace("\n"," "))
        await nav(pg,"website"); await pg.fill('form[data-f=website] input[name=slogan]','Lets bring the best in you'); await pg.click('form[data-f=website] button[type=submit]'); await toast(pg,"save website")
        await pg.click('[data-a=filt][data-k=wt][data-v=content]'); await pg.wait_for_timeout(300); await pg.click('[data-a=filt][data-v=gallery]'); await pg.wait_for_timeout(400); await pg.check('form[data-f=fb] input[name=enabled]'); await pg.click('form[data-f=fb] button[type=submit]'); await toast(pg,"save Facebook sync"); await pg.click("[data-a=filt][data-v=event]"); await pg.wait_for_timeout(300)
        await pg.click('[data-a=siteitem]'); await pg.fill('.dialog input[name=title]','Inter-Academy Cup'); await pg.fill('.dialog input[name=date]','2026-12-12'); await modal_submit(pg); await toast(pg,"add event")
        await nav(pg,"announce"); await pg.fill('input[name=msg]','No training Friday'); await pg.click('form[data-f=announce] button[type=submit]'); await toast(pg,"announce")
        await nav(pg,"settings"); await pg.fill('form[data-f=settings] input[name=phone]','+960 700 0000'); await pg.click('form[data-f=settings] button[type=submit]'); await toast(pg,"save settings")
        # ---- SMS: switch on, test, announcement by SMS, fee reminders
        await pg.check('form[data-f=sms] input[name=enabled]'); await pg.fill('form[data-f=sms] input[name=adminPhones]','7000001, bad'); await pg.fill('form[data-f=sms] input[name=qs]','23:59'); await pg.fill('form[data-f=sms] input[name=qe]','00:00'); await pg.fill('form[data-f=sms] input[name=cost]','0.25')
        await pg.click('form[data-f=sms] button[type=submit]'); await toast(pg,"save SMS settings")
        print("  office phones after save:", await pg.input_value('form[data-f=sms] input[name=adminPhones]'))
        await pg.fill('form[data-f=testsms] input[name=phone]','7123456'); await pg.click('form[data-f=testsms] button[type=submit]'); await toast(pg,"test SMS")
        await nav(pg,"announce"); await pg.fill('input[name=msg]','Sports day on Saturday'); await pg.check('form[data-f=announce] input[name=sms]'); await pg.click('form[data-f=announce] button[type=submit]'); await toast(pg,"announce with SMS")
        await nav(pg,"billing"); await pg.click('[data-a=feeremind]'); await modal_submit(pg); await toast(pg,"fee reminders")
        await nav(pg,"sessions"); await pg.click('[data-a=week][data-d="1"]'); await pg.click('[data-a=cancelses]'); await pg.fill('.dialog input[name=reason]','Rain'); await modal_submit(pg); await toast(pg,"cancel session")
        await pg.click('[data-a=addsession]'); await pg.select_option('.dialog select[name=cls]', label='Football U12'); await pg.fill('.dialog input[name=start]','09:00'); await modal_submit(pg); await toast(pg,"create session")
        await nav(pg,"programs"); await pg.click('tr.click'); await pg.fill('.dialog input[name=fee]','60'); await modal_submit(pg); await toast(pg,"change fee")
        await nav(pg,"sms"); print("  SMS log:", (await pg.inner_text('main')).replace("\n"," | ")[:900])
        await nav(pg,"overview"); print("  overview kpis:", (await pg.inner_text('main .kpi')).replace("\n"," "))
        await nav(pg,"audit"); print("  audit rows:", await pg.evaluate("document.querySelectorAll('main tbody tr').length"))
        for v in ["inbox","regs","attendance","reports"]: await nav(pg, v)
        await pg.screenshot(path="/tmp/live_admin.png")
        print("WARNINGS:", warn)
        await b.close()
if __name__ == "__main__": asyncio.run(main())
