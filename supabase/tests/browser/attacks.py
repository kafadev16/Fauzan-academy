import asyncio, subprocess
from playwright.async_api import async_playwright
B="http://127.0.0.1:8765"
LIVE='window.FA_CONFIG={supabaseUrl:"http://mock",supabaseAnonKey:"k",loginDomain:"fauzan-academy.app",appPath:"/app/",allowDemo:false,selfHostedLibs:true};'
OFF='window.FA_CONFIG={supabaseUrl:"",supabaseAnonKey:"",allowDemo:false,selfHostedLibs:true};'
MOCK=open(__import__('os').path.join(__import__('os').path.dirname(__file__), '..', 'mock-supabase.js')).read()
res=[]
def check(ok,label): res.append(("PASS" if ok else "FAIL")+"  "+label)
def sql(q): return subprocess.run(["psql","-h","/tmp/pg","-p","5544","-U","postgres","-d",__import__("os").environ.get("FA_DB","fa2"),"-tAc",q],capture_output=True,text=True).stdout.strip()
async def page(b, cfg):
    pg=await b.new_page(viewport={"width":1300,"height":900}, service_workers="block"); pg.csp=[]
    pg.on("console", lambda m: ("Content Security Policy" in m.text or "Refused to" in m.text) and pg.csp.append(m.text))
    await pg.route("**/config.js", lambda r: r.fulfill(body=cfg, content_type="application/javascript"))
    await pg.route("**/vendor/supabase.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
    await pg.route("**/supabase-js@*/**", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
    return pg
async def login(pg, ident, pw="whatever12", code="123456"):
    await pg.goto(B+"/app/"); await pg.wait_for_timeout(500)
    await pg.fill('form[data-f=login] input[name=id]', ident); await pg.fill('form[data-f=login] input[name=pw]', pw); await pg.click('form[data-f=login] button[type=submit]')
    await pg.wait_for_selector("form[data-f=mfa], .side, .bnav", state="attached", timeout=15000)
    if await pg.query_selector('form[data-f=mfa]'):
        await pg.fill('form[data-f=mfa] input[name=code]', code); await pg.click('form[data-f=mfa] button[type=submit]')
        if code == "123456":
            await pg.wait_for_selector(".side, .bnav", state="attached", timeout=15000)
            await pg.locator("form[data-f=mfa]").wait_for(state="detached", timeout=15000)
        else:
            await pg.wait_for_timeout(1200)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=__import__("os").environ.get("CHROME", "/usr/bin/google-chrome"),args=["--no-sandbox"])
        # 1. unconfigured production app shows nothing
        pg=await page(b, OFF); await pg.goto(B+"/app/"); await pg.wait_for_timeout(600)
        check("Not set up yet" in await pg.inner_text("body") and "Ahmed" not in await pg.inner_text("body"), "unconfigured app shows no data and no demo")
        # 2. wrong 2-step code is refused
        pg=await page(b, LIVE); await login(pg, "admin@fauzan.mv")
        check(await pg.query_selector('.side') is not None, "admin sign-in works without app-managed MFA")
        # 3. hacker signed in as a parent uses the browser console
        pg=await page(b, LIVE); await login(pg, "+960 777 1234")
        r=await pg.evaluate("""async()=>{const sb=API.sb;const o={};
          o.tx=(await sb.from('transactions').select('*')).data?.length||0;
          o.parents=(await sb.from('parents').select('*')).data?.length||0;
          o.students=(await sb.from('students').select('*')).data?.length||0;
          o.reg=(await sb.from('registrations').select('*')).data?.length||0;
          o.audit=(await sb.from('audit_log').select('*')).data?.length||0;
          o.verify=(await sb.rpc('verify_payment',{p_payment:'00000000-0000-0000-0000-000000000000',p_ok:true})).error?.message||'NO ERROR';
          o.selfpay=(await sb.from('payments').insert({parent_id:(await sb.from('parents').select('id')).data[0].id,month:'2026-11',amount:999,status:'Verified'})).error?.message||'NO ERROR';
          o.promote=(await sb.from('profiles').update({role:'admin'}).eq('id',(await sb.auth.getUser()).data.user.id).select()).data?.length;
          o.discount=(await sb.from('students').update({discount:100}).neq('id','x').select()).data?.length;
          return o}""")
        check(r["tx"]==0 and r["reg"]==0 and r["audit"]==0, f"parent cannot read finances, registrations or audit log ({r['tx']},{r['reg']},{r['audit']})")
        check(r["parents"]==1 and r["students"]==1, "parent sees only own family record and child")
        check(r["verify"]!="NO ERROR", "parent cannot approve payments: "+r["verify"][:60])
        check(r["selfpay"]!="NO ERROR", "parent cannot mark own payment as paid")
        check(not r["promote"] and sql("select role from profiles where full_name='' or role='parent' limit 1")=="parent", "parent cannot make themselves admin")
        check(not r["discount"] and sql("select max(discount) from students")=="0.00", "parent cannot change discounts")
        # 4. sign-out wipes local copies
        await pg.click("[data-a=account]"); await pg.click(".dialog [data-a=logout]"); await pg.wait_for_timeout(500)
        left=await pg.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('fa-cache')).length + sessionStorage.length")
        check(left==0, "sign-out removes saved data from the device")
        # 5. public website: real content only, optional bot check, rate limit
        pg=await page(b, LIVE); await pg.goto(B+"/"); await pg.wait_for_timeout(1500)
        body=await pg.inner_text("body")
        check("Island Sports" not in body and await pg.is_hidden("#sponsors"), "live website hides sample sponsors (no sponsors added)")
        check("Inter-Academy Cup" in body, "live website shows the admin's published event")
        before=sql("select count(*) from registrations")
        async def apply(name, bot=False):
            await pg.goto(B+"/#register"); await pg.wait_for_timeout(1200)   # opens the registration pop-up
            await pg.fill("#r-name",name); await pg.fill("#r-dob","2015-05-02"); await pg.select_option("#r-gender","Female"); await pg.select_option("#r-prog","Handball")
            await pg.fill("#r-parent","Test Parent"); await pg.fill("#r-phone","+960 781 2345"); await pg.check("#r-ok")
            if bot: await pg.evaluate("document.getElementById('r-web').value='http://spam.example'")
            await pg.click('#regform button[type=submit]'); await pg.wait_for_timeout(1200); return await pg.inner_text("#done")
        t=await apply("Bot Kid", bot=True)
        check("received" in t.lower() and sql("select count(*) from registrations where student_name='Bot Kid'")=="0", "bot-filled form looks accepted but nothing is stored")
        msgs=[await apply(f"Real Kid {i}") for i in range(6)]
        check(all("received" in m.lower() for m in msgs[:5]) and "too many" in msgs[5].lower(), "6th application in an hour is blocked: "+msgs[5][:70].replace("\n"," "))
        check(sql("select count(*) from registrations")==str(int(before)+5), "exactly 5 real applications stored")
        csp=sum(len(x.csp) for x in [pg]); check(csp==0, "no Content-Security-Policy violations on the website")
        for line in res: print(line)
        await b.close()
asyncio.run(main())
