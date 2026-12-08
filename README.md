# Fauzan Academy — academy management web app

- **Public website.** Cover, programs, events, history, achievements, coaches, gallery, live feed, sponsors, contact and online registration.
- **Student portal.** Profile and attendance (read-only).
- **Parent portal.** All children under one account, attendance, classes, charges, invoices, receipts and payment-slip upload.
- **Coach portal.** Attendance register (works offline), own attendance and hours.
- **Super admin.** People, logins, classes, sessions, attendance with absence reasons, monthly-fee or per-session billing, payments, income and expenses, reports, website content, announcements, settings and audit history.

```
public/                   ← PRODUCTION site: upload this folder to your host (Vercel)
                            (minified: no comments, compact code — the way live sites are shipped)
  config.js               ← your Supabase details go here (kept readable on purpose)
  vercel.json             ← browser security headers
source/public/            ← the readable source code you edit
tools/build.py            ← turns source/public into public/ after you make changes
supabase/
  schema.sql              ← database, security rules, billing, server functions
  functions/admin-users   ← creates logins (administrators only)
  functions/push          ← optional phone push notifications
  tests/                  ← automated security and flow tests
```

---

## How the app is protected

**Visitors see nothing private.**
- Without a login, nobody can read any table.
- The website receives only one safe bundle: the published text, events and photos the admin chose, program days and times, the academy's public contact details, and simple totals (number of students, coaches and so on). It never includes names of children, parents, fees or coach contacts.
- Unpublished items stay hidden.

**Every person sees only what they need.** The database enforces this on every request, so it can't be bypassed from the browser.

| Who | Can see |
|---|---|
| Parent | own family, own children, their attendance, classes, coach and payments |
| Student | own profile and attendance |
| Coach | own classes, those students and own hours. Can't edit records or see parents or money |
| Admin | everything, after password sign-in |

**Admin access**
- Administrators sign in with email and password.
- Database role checks control access; stronger account security (for example, provider-level MFA) can still be enabled separately.

**Money and records can't be faked.**
- Parents can only upload a slip marked "Pending". Only an admin can verify it.
- Nobody can change their own role, fees, discounts or attendance.
- Coaches can't change a submitted register; they ask for a correction.
- Every important change goes into an audit log.

**Registration spam is blocked.**
- Website applications use a validated database function; the table itself stays private.
- It allows at most 5 applications per phone number and 60 total per hour.
- Every field is checked.

**Logins are hard to break.**
- Nobody can sign up on their own. Only admins create accounts.
- Passwords need at least 10 characters, with letters and numbers.
- Sign-in has built-in rate limits, and the optional bot check also covers sign-in.
- Error messages never reveal whether an email exists.

**On the device:**
- Signing out wipes the data saved on that device.
- Admins are signed out after 15 minutes without activity; everyone else after 60.
- Admin data is never stored offline.

**Files:**
- Payment slips, receipts and student photos are private. They can only be opened through short-lived links (5–60 minutes) by people allowed to see them.
- Uploads are limited by type (images or PDF) and size (3–5 MB).

**Browser protection.** `vercel.json` sends strict security headers:
- It blocks injected scripts and stops other sites from embedding the app.
- It forces HTTPS and switches off camera, microphone and location access.
- The app is hidden from search engines.

**Secret keys never reach the browser.** The master (`service_role`) key exists only inside Supabase server functions. `config.js` contains only the public "anon" key, which on its own can open nothing except the public website bundle.

**Checked by tests.**
- 170 database checks cover every role, the billing rules and the protections.
- A browser "attack" suite runs as a signed-in parent with the developer console open. It tries to read finances, approve their own payment, make themselves admin and change discounts. It also spams the registration form. All unauthorized actions are blocked.

> No system is "unhackable". The settings below close the remaining doors, and most real-world break-ins come through stolen passwords and phishing, so the checklist matters.

---

## Setup (about 45 minutes, no coding)

### 1. Create the database
1. At **supabase.com**, click **New project**. Choose the **Singapore** region and a long database password, and store it in a password manager.
2. Open **SQL Editor** → **New query**, paste all of `supabase/schema.sql` and click **Run**. The script is safe to run again later.

### 2. Lock down sign-in
Under **Authentication → Sign In / Providers → Email**:
- Turn **off** "Allow new users to sign up".
- Set the minimum password length to **10** and require **letters and digits**.

Under **Authentication → Attack Protection**:
- Turn on **CAPTCHA protection** → **Cloudflare Turnstile**.
  1. Create a free Turnstile widget at dash.cloudflare.com → Turnstile.
  2. Put its **secret key** here.
  3. Put its **site key** in `config.js` (step 5).
- On a paid plan, turn on **Leaked password protection**.

Under **Authentication → URL Configuration**:
- **Site URL**: `https://your-domain`
- **Redirect URLs**: `https://your-domain/app/`

### 3. Your administrator account
1. Go to **Authentication → Users → Add user**. Enter your email and a strong password, and tick "Auto confirm".
2. Run in **SQL Editor**:
   ```sql
   insert into profiles (id, role, full_name, email)
   select id, 'admin', 'Your Name', email from auth.users where email = 'you@example.com';
   ```
3. Sign in with the email and password. Two-factor authentication is not required by the app.
4. **Create a second administrator** (App logins → Add administrator) in case the first account is unavailable.

### 4. Install the server functions
Go to **Edge Functions → Deploy a new function → Via Editor**, once for each:
- `admin-users`: paste `supabase/functions/admin-users/index.ts`

This function uses Deno. For local editing in VS Code, install the recommended Deno extension; this workspace enables it only for `supabase/functions`.

Public registration does not need an Edge Function. It calls the `submit_registration` database function directly; rerun `supabase/schema.sql` before deploying the updated website.

Under **Edge Functions → Secrets**, add:
- `ALLOWED_ORIGIN` = `https://your-domain`. This means only your website can call these functions.
- Optional: `LOGIN_DOMAIN`, if you change `loginDomain` in `config.js`.

### 5. Connect the app
Edit `public/config.js` using **Project Settings → API**:
```js
supabaseUrl: "https://YOUR-PROJECT.supabase.co",
supabaseAnonKey: "eyJ...",        // the "anon public" key ONLY, never service_role
turnstileSiteKey: "0x4AAAA...",   // from step 2
allowDemo: false,                 // keep false on the real site
```

### 6. Publish
At **vercel.com**, go to **Add New → Project**. Set the root directory to `public`, leave the build command empty and deploy. Then add your domain.

`vercel.json` applies the security headers automatically. On another host, copy its headers into that host's settings.

### 7. First steps in the admin portal
1. **Settings:** academy details.
2. Add **Coaches**, then classes under **Programs & classes**.
   - Use **Remove** to archive a program from the public website or stop generating sessions for a class. These actions keep existing students, sessions and history; use **Restore** to undo them.
   - After deploying this update to an existing Supabase project, run `supabase/schema.sql` again so the database also blocks creating sessions for removed classes.
3. Add **Parents** and **Students**, or approve **Registrations**.
4. Create **App logins**:
   - With an email, the person gets an invitation to set their own password.
   - Without email, set a starting password and give it to them privately.
5. **Website:** four tabs.
   - **Home page:** cover name, slogan, mission, button text, values line, announcement banner, and editable headings and introductory text for homepage sections.
   - **Look & layout:** colour theme, which sections show and in what order, gallery slideshow speed.
   - **Contact & social:** opening hours, Google Maps link, social media links, footer text. Only real links to those services are accepted.
   - **Content:** events, news, achievements, history, coaches, sponsors, gallery, values and programs. Edit each item and use **Show** or **Hide** to control whether it appears on the public website. Program descriptions, age ranges and features are stored with the database program; schedule details come from its active classes.

   Published coach cards use the coach's profile photo unless a separate website image is uploaded for that card.
   All public lists are read from their database tables; the website does not substitute sample records when Supabase is configured. Only add gallery photos of children whose parents gave consent; the registration form records this choice.
   When website or program fields or photo-access rules change in `supabase/schema.sql`, rerun the updated script in Supabase SQL Editor so those database fields, public photo access and website functions are installed.

6. **Profile photos:** tap the camera on any picture. Admins can change every child's and coach's photo. Coaches can change photos of children in their own classes (**Students** tab), and the parent is told. Photos are resized and cleaned of hidden location data before upload.
7. **Payment slips:** in **Payments**, **View slip** opens the slip next to the payment details, with rotate and zoom. You can verify or reject from the same window.

### Adding sponsors to the website
Add sponsors in the admin app, not in the code:
1. Open **Website → Content → Sponsors**.
2. Click **Add sponsor** and enter the sponsor name, level (in **Category**, for example *Main sponsor*, *Gold partner* or *Supporter*), and display order. Lower order numbers appear first.
3. Upload the sponsor's logo if available. Without one, the card displays the sponsor's initials. Leave **Show on the website** ticked, then click **Save**.
4. Refresh the public home page. Published sponsors appear as cards in the **Our sponsors** band. Use **Edit** to change a sponsor, **Delete** to remove it, or untick **Show on the website** to hide it.

To hide the whole sponsors band, go to **Website → Look & layout → Sections** and untick **Sponsors banner**. Sample sponsors appear only in demo mode; the live website shows sponsors you add.

**Keeping schedules filled:** press **Generate sessions (8 weeks)** once a month, or run this once in the SQL Editor:
```sql
create extension if not exists pg_cron;
select cron.schedule('extend-schedules', '0 21 * * 0', $$ select public.extend_schedules(8) $$);
```

### Importing students and parents from Excel
If you keep everyone in one spreadsheet, with one row per student and the parent's details on the same row, import it in one go:
1. Go to **Students → Import from Excel** and choose your `.xlsx`, `.xls` or `.csv` file. Only the first sheet is read. There's also a **Download a template** link.
2. **Match the columns.** The app guesses them from your headings (e.g. "Child's Name", "DOB", "Sex", "Sport", "Father / Mother Name", "Contact No"). Check each one, and pick the app's class for each class or sport name in your sheet.
3. **Check the preview.** It shows how many students and new families will be added, which parents are already in the app, and any rows with problems (missing name, wrong date, bad phone number). Nothing is saved yet.
4. Press **Import**.

How the rows are treated:
- **Families:** rows with the same parent phone number become one family, even if the number is written differently (`7781001`, `778 1001`, `+960 778 1001`).
- **Parents already in the app:** if the phone is already there, the children are added to that parent.
- **Importing again is safe:** a child already under the same parent is skipped.
- **Dates:** day/month/year (`12/05/2015`) or `2015-05-12`, or real Excel dates.
- **Gender:** M/F, Male/Female or Boy/Girl.
- **Limits:** up to 3,000 rows at a time. Columns the app doesn't store (e.g. address) are ignored.

After importing, create parents' logins under **App logins**.

### Adding and removing people
**Add** buttons are at the top of **Students**, **Parents** and **Coaches**.

The red **Remove** button (🗑) is on each row or card, and inside each edit window. A confirmation window first says exactly what will happen:
- **No history** (never on a register, no payments, no sessions taught), e.g. someone added by mistake: they are **deleted permanently**.
- **Has history:** they are **archived**. They disappear from lists, registers, logins and new bills, but past attendance, payments, receipts and reports stay correct.
- **A parent:** their children are removed with them.
- **A coach:** their classes are left without a coach until you assign a new one.
- **Logins:** in every case, the person's app login stops working immediately. Administrators can never be removed this way.

To see removed people, choose **Archived** in the Students status filter, or press **Show removed** on Parents or Coaches. Press **Restore** to bring someone back, then create a new login for them under **App logins**.

### Fees, attendance and absences (how it works)
**Two kinds of class fee.** Choose one per class under **Programs & classes → Add/Edit class**:
- **Fixed monthly fee** (the default), e.g. MVR 200 a month for a class that trains 4 times a week. Families pay this every month, whether the child attends or not.
  - The fee is shared equally over that month's sessions. A session the academy cancels comes off by its share. For example, with 16 sessions and 1 cancelled: 200 × 15/16 = MVR 187.50.
  - Children who join or leave mid-month pay only for the sessions while they were enrolled.
- **Per attended session:** families pay the session fee for each session the child attends.

**Attendance.** The coach marks every session: P (present), A (absent), L (late) or E (excused). For every absent or excused child, the coach must pick a reason from the list: Sick, Injury, Family matter, Travel, School / exams, Transport, Weather, No reason given, Other. A short note is optional.

**Parents report absences in advance.** In the parent portal, under **Classes**, a parent taps **Can't attend** on an upcoming session and picks a reason. The coach and the admin are notified, and the coach's register shows the reason already filled in.

**The admin decides whether an absence is charged.** In a monthly-fee class, an absence is charged until you review it. Open **Absences** in the admin menu; the number shows how many are waiting. For each absence you see the reason and its share of the fee:
- **Charge:** nothing changes.
- **Don't charge:** that session's share comes off the bill, and the parent is told.

You can change your decision later. Every decision is recorded in the audit history.

### 8. Optional: phone push notifications
1. Run `npx web-push generate-vapid-keys`.
2. Add these secrets:
   - `VAPID_PUBLIC_KEY`
   - `VAPID_PRIVATE_KEY`
   - `VAPID_SUBJECT` (`mailto:you@example.com`)
   - `WEBHOOK_SECRET` (long random text)
3. Deploy `functions/push`.
4. Go to **Database → Webhooks → Create**: table `notifications`, Insert, Edge Function `push`. Add the header `x-webhook-secret`.
5. Put the public key in `config.js` → `vapidPublicKey`.

### 9. SMS text messages (Ooredoo)
The app writes every SMS into a queue first. The `sms-send` server function then delivers it through Ooredoo's bulk SMS service. Nothing is sent until you switch SMS on in **Settings**.

**What gets sent** (each can be switched off in Settings → SMS text messages):

| Event | Who gets it |
| --- | --- |
| Fee reminder | Families with a balance due, on the day you choose (default the 1st) and again a few days before month end (default 3). Also from **Billing → Send reminders now**. |
| Session cancelled | Every family in the class (one SMS per family, even with two children) |
| Class time, place or day changed | Every family in the class |
| Child absent | That child's parent, once per session |
| Registration approved | The parent, with class days, time and place |
| Payment slip rejected | The parent |
| Announcement | Families in the chosen group (and coaches if included). Only when you tick **Also send as SMS**. |
| New registration | The office phones you list in Settings |

The app also applies these rules:
- Parents can turn SMS off in their **Alerts**.
- Messages created in quiet hours (default 21:00–08:00) wait until morning.
- A monthly limit (default 1,000) protects your credit. Messages over the limit are logged as *skipped*.
- **SMS messages** in the admin menu shows every message, its status and an estimated cost. You can retry failed messages there.

**Setup:**
1. **Get an Ooredoo bulk SMS account.** Ask Ooredoo Business for *Bulk SMS / SMS Caster API* access. They give you a **username**, an **access key** and a **bearer token**. They can also register your sender name, e.g. *FauzanAcad*.
2. **Deploy the function.** Under **Edge Functions → Deploy a new function**, deploy `sms-send` from `supabase/functions/sms-send/index.ts`. Turn **off** "Verify JWT" for this function; it checks its own secret instead.
3. **Add secrets** under **Edge Functions → Secrets**:
   - `SMS_PROVIDER` = `ooredoo`
   - `OOREDOO_SMS_USERNAME`, `OOREDOO_SMS_ACCESS_KEY`, `OOREDOO_SMS_BEARER_TOKEN`: the three values from Ooredoo. Paste the access key as given; the function encodes it.
   - `SMS_CRON_SECRET`: a long random text of at least 24 characters, such as a password generator's output.
   - Optional: `OOREDOO_SMS_ENDPOINT`, only if Ooredoo gives you a different address. The default is `https://o-papi1-lb01.ooredoo.mv/bulk_sms/v2`.
4. **Schedule the sender and the daily job.** In the SQL Editor, replace the two capitalised values and run:
```sql
create extension if not exists pg_cron;
create extension if not exists pg_net;
-- deliver waiting SMS every minute
select cron.schedule('sms-send', '* * * * *', $$
  select net.http_post(url := 'https://YOUR-PROJECT.supabase.co/functions/v1/sms-send',
    headers := '{"Content-Type":"application/json","x-cron-secret":"YOUR_SMS_CRON_SECRET"}'::jsonb, body := '{}'::jsonb) $$);
-- fee reminders on the chosen days + new sessions every Monday, at 09:00 Maldives time
select cron.schedule('daily-jobs', '0 4 * * *', $$ select public.daily_jobs() $$);
```
   The daily job also extends class schedules every Monday, so you no longer need the `extend-schedules` job from step 7. Remove it with `select cron.unschedule('extend-schedules');` if you added it.
5. **Switch it on.** Go to **Settings → SMS text messages**:
   - tick **SMS on**
   - add the office phones
   - set the cost per SMS from your Ooredoo price list
   - save, then use **Send a test SMS** to your own phone

   It should show as *sent* in **SMS messages** within a minute.

**Trying it before buying credit:** set `SMS_PROVIDER` = `log`. Messages are marked sent without leaving the server, so you can check the log and the wording first.

**Other providers:** `SMS_PROVIDER` = `twilio` uses `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` and `TWILIO_FROM`. `SMS_PROVIDER` = `http` works with most other gateways:
- `SMS_HTTP_URL`: the gateway address
- `SMS_HTTP_AUTH`: optional authorization header
- `SMS_HTTP_BODY`: a JSON template, e.g. `{"to":"{to}","text":"{message}"}`. `{to_local}` gives the 7-digit number.

**If messages stay "waiting":**
- In **Edge Functions → sms-send → Logs**, check that the function runs every minute.
- A `403` there means the secret in the cron job doesn't match `SMS_CRON_SECRET`.

**If messages show "failed":** the error column shows Ooredoo's reason, for example a wrong access key or no credit left.

### 10. Facebook photos in the gallery slideshow
New photos posted on the academy's Facebook page are copied into the website gallery every hour. They are copied into your own storage, so the website never loads anything from Facebook, and the Facebook key never reaches the browser.

**Get a Page token** (about 10 minutes, done once):
1. Go to **developers.facebook.com** and log in with the Facebook account that is an admin of the academy page. Go to **My Apps → Create app**, choose **Other → Business**, and name it e.g. *Fauzan Website*. You don't need to submit it for review; it reads only your own page.
2. Open **Tools → Graph API Explorer**:
   - pick your app
   - **Get Token → Get User Access Token**, tick `pages_show_list` and `pages_read_engagement`, then **Generate**
   - approve the academy page
3. Open **Tools → Access Token Debugger**:
   - paste that token and press **Extend Access Token** to get a long-lived user token
   - back in Graph API Explorer, run `me/accounts` with the long-lived token
   - copy the `access_token` shown next to the academy page. This **Page token** normally doesn't expire. It stops working only if you change your Facebook password or are removed as page admin; if that happens, repeat these steps.

**Install:**
1. Deploy `supabase/functions/fb-sync/index.ts` as an Edge Function named `fb-sync`, with "Verify JWT" **off**. The function checks the caller itself: either the scheduled job's secret or a signed-in administrator.
2. Add the secrets:
   - `FB_PAGE_TOKEN` = the Page token
   - `CRON_SECRET` = the same long random text as `SMS_CRON_SECRET`, or a new one
   - `ALLOWED_ORIGIN` is already set from step 4
3. Schedule it hourly in the SQL Editor:
```sql
select cron.schedule('fb-sync', '15 * * * *', $$
  select net.http_post(url := 'https://YOUR-PROJECT.supabase.co/functions/v1/fb-sync',
    headers := '{"Content-Type":"application/json","x-cron-secret":"YOUR_CRON_SECRET"}'::jsonb, body := '{}'::jsonb) $$);
```
4. In the admin portal, go to **Website → Gallery → Facebook photo sync**:
   - tick **Sync on**
   - press **Load albums** and choose an album (or *All photos the page posts*)
   - **Save**, then **Sync now**

**Day to day:**
- New photos arrive marked *Waiting for approval*. Press **Show** to put one on the website, or **Delete** to drop it. Deleted photos are never copied again.
- To skip approval, untick *New photos wait for my approval*. Only do this if the album never shows children whose parents haven't given consent.
- Tip: create a **"Website"** album on Facebook and sync only that. You then decide what goes to the website just by choosing which album you post to.
- Each run copies up to 20 new photos. A big album fills in over a few hours.

If the card shows **"Last sync failed"**, the message comes from Facebook. *Session has expired* or *invalid token* means the Page token needs renewing (repeat the token steps).

---

## Go-live security checklist
- [ ] Sign-ups turned off, password rule set to 10+ characters with letters and digits
- [ ] CAPTCHA (Turnstile) on in Supabase Auth and site key in `config.js` (if using sign-in CAPTCHA)
- [ ] `ALLOWED_ORIGIN` set to your exact domain
- [ ] `allowDemo: false` in `config.js`
- [ ] Only the **anon** key in `config.js`. The `service_role` key is never pasted anywhere else.
- [ ] Your **Supabase account** (the dashboard login) has 2-step verification on: Account → Security
- [ ] Your **Vercel** and **domain registrar** accounts have 2-step verification on
- [ ] Code libraries served from your own site: run `python3 tools/vendor_libs.py` once on a computer with internet, then deploy `public/` (see below)
- [ ] Supabase **Pro plan** (see *Keeping it running*): free projects pause when idle and have no daily backups
- [ ] Backups: daily backups on the Pro plan. Add **Point-in-time recovery** if you want to undo mistakes to the minute.
- [ ] Monthly: check **Audit history** and **App logins**. Suspend people who left by setting the parent or coach to Suspended/Inactive. Remove their login under Authentication → Users.
- [ ] If Facebook sync is used: approval left on unless the album is checked, and the Page token is only in Supabase secrets
- [ ] If SMS is used: `SMS_CRON_SECRET` is long and random, the monthly SMS limit is set, and Verify JWT is off only for `sms-send`
- [ ] Never share passwords by chat. The academy will never ask for a password.

**Serving the code libraries from your own site.** The app uses three well-known libraries: the Supabase database client, jsPDF for PDFs and SheetJS for Excel. Out of the box they load from public CDNs (jsDelivr, cdnjs). Run this once:
```
python3 tools/vendor_libs.py
```
It needs Python 3 and internet, and takes about 10 seconds. It:
- downloads the exact pinned versions from the official npm registry
- checks each download against npm's published fingerprint, and stops if anything doesn't match
- saves the files in `public/vendor/`
- switches the app to use them, and removes the CDNs from the security policy

After that, no outside server can run code on your site. Deploy `public/` as usual.

**Extra hardening (optional, for a developer):** turn on Supabase **network restrictions** for direct database connections.

## Keeping it running (stable and scalable)
**Use the Supabase Pro plan** (about US$25 a month) when you go live:
- Free projects **pause after a week without visits**, and the app then stops working until you unpause it.
- Pro never pauses, includes **daily backups** kept for 7 days, and has room for many thousands of students.

**Tested at scale.** The database was load-tested with an academy about 8 times a typical size: 2,000 students, 1,600 families, 80 classes, 13 months of history (343,000 attendance records) and 150,000 notifications. With the security rules on:

| Action | Time |
| --- | --- |
| Admin's app loading its data | about 1 second in total |
| A family's balance | 0.05 s |
| Coach saving a 25-child register | 0.02 s |
| Fee reminders to all 1,600 families | 1 s |
| Announcement with SMS to everyone | 1.8 s |

The load-test scripts are in `supabase/tests/load/`.

**What keeps it stable:**
- **Security checks:** worked out once per request, not once per row, so pages stay fast as numbers grow.
- **Data the admin app downloads:** the current month and 4 before it. Twelve-month report totals and every balance are added up by the database, so the browser never has to download years of records.
- **Retries:** a dropped connection or a busy server is retried automatically. If something unexpected fails, the person sees a clear message and the screen keeps working; nothing freezes.
- **Nightly housekeeping** (part of the daily job): removes notifications already read after 6 months, all notifications after 13 months, the SMS log after 13 months, legacy registration-attempt records after a week, and the audit history after 3 years. Payments, charges, attendance and receipts are never removed.
- **Double charging is impossible:** one attendance record per student per session (enforced by the database), and each session keeps its fee from the day it was created.
- **Running numbers:** student IDs and receipt numbers keep counting correctly past STU-999 and RCP-9999.
- **The website and app files:** served from Vercel's global network, which handles traffic spikes without any setup.

**Watch it** (5 minutes a month):
- Supabase → **Reports**: database size and slow queries. The Pro plan includes 8 GB, enough for many years.
- Supabase → **Edge Functions → Logs** for `sms-send` and `fb-sync` errors. **SMS messages** in the admin portal shows failed texts.
- Optional: a free uptime monitor (e.g. UptimeRobot) checking your website address every 5 minutes, which emails you if it goes down.

**Restoring a backup:** Supabase → Database → Backups → choose a day → Restore. Practise once on a test project, so you know the steps before you ever need them.

## Installing the app on phones and computers
Fauzan Academy installs like a normal app (a "PWA"), with no app store needed:
- **Android (Chrome) and computers (Chrome/Edge):** tap **Get the app** on the website or **Install the app on this device** on the sign-in page. Or use the browser menu → *Install app*.
- **iPhone/iPad:** open the site in **Safari** → **Share** → **Add to Home Screen**. The app shows these steps when you tap *Add to iPhone home screen*.

Once installed, the app:
- opens full-screen from its own icon
- has shortcuts (press and hold the icon) for *Today's training* and *Payments*
- keeps working offline with the last saved information. The coach's attendance register syncs when back online.
- can receive push notifications (setup step 8)

**Updates:** every time you run `tools/build.py` and upload the new `public` folder, installed apps show *"A new version of the app is ready — Update now"*.

The website must be on **https** (Vercel does this automatically) for installing to work.

## Making changes later
1. Edit files in `source/public/`.
2. Rebuild by running this from the project folder: `python3 tools/build.py`. It needs Python and Node.js, and it downloads the esbuild minifier automatically the first time.
3. Upload the new `public/` folder. Remember to copy your filled-in `config.js` across, or edit `source/public/config.js` before building.

## Known limits
- **Email copies of notifications:** the preference is saved, but sending email isn't built. In-app and push notifications work.
- **Dhivehi:** covers navigation only. PDFs are in English.
- **History in app screens:** parents and coaches see about the last 13 months, and the admin portal the current month plus 4 before it. Twelve-month report totals and all balances always use the full history.
- **Offline use:** only the coach's register works offline.
- **SMS language:** messages are sent in English. Dhivehi SMS (Thaana) uses Unicode, and each message would then hold about 70 characters instead of 160, which costs more.

## For developers: tests
- **Database:** `00_supabase_stub.sql` + `schema.sql` + `01_role_tests.sql` on Postgres 15+ (170 checks).
- **Load test:** `tests/load/seed_big.sql` (large academy), then `timing.sql` and `writes.sql` show how long each role's queries take.
- **Browser:** `tests/browser/live_flow.py`, `live_absences.py`, `live_import.py`, `live_remove.py`, `live_photos_slips.py` and `attacks.py` run the real screens against that database through `bridge.py` + `mock-supabase.js`, with the production security headers applied.
