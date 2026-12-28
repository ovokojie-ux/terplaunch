# TerpLaunch: an unofficial career hub for UMD grads

A website for University of Maryland, College Park students who are about to graduate or just graduated. A student enters their major, the cities they want, and the kinds of roles they're after. TerpLaunch then shows **entry-level jobs from many platforms in one place**. Each listing is **de-duplicated, re-checked to confirm it's still open, and scored for legitimacy**, and is explained in plain English: the skills you need, the experiences that make you competitive, and the requirements at a glance. Each one also notes any **ties to UMD**.

It also **scores your resume** and tells you what to fix. It ranks jobs by how well your resume fits, and recommends **UMD clubs, offices, and upcoming events** that close your gaps. Event and deadline **reminders go to your email** (texts too, once a Twilio account is added), or into your calendar.

> **Unofficial.** Not affiliated with, endorsed by, or operated by the University of Maryland. The UMD names are used only to describe who the site is for.

---

## What's included

| Requested feature | How TerpLaunch does it |
|---|---|
| Enter major, city, etc. | 4-step onboarding: major + minor (all College Park majors, grouped by college), graduation term, cities (DMV and major metros, plus remote), role interests (pre-filled from your major), salary floor, and optional eligibility (citizenship, sponsorship, clearance). Stored only in the browser. |
| Pull from Handshake, LinkedIn, Indeed, etc. | Employer ATS boards (Greenhouse, Lever, Ashby, SmartRecruiters, Workday), **USAJOBS** (official API), **The Muse**, **Adzuna**, and **JSearch**, which indexes Google for Jobs and so brings in **LinkedIn, Indeed, Glassdoor, ZipRecruiter** listings through a licensed API. **Handshake** has no public API, so it gets pre-filled deep-link searches, plus "Check a job I found" (paste) and "Add by link" (reads schema.org data from career pages). See [Platform coverage](#platform-coverage). |
| Constantly updated | A built-in scheduler re-ingests jobs every 6 h and events every 3 h, re-verifies links every 2 h, and sends due reminders every minute. All intervals are configurable. |
| Cross-checked: still available, actually exists, duplicate listings | **Liveness:** re-queries the employer's API for that exact job, or fetches the link and detects 404/410, redirects to a generic careers page, and "no longer accepting applications" text. Jobs that disappear from an employer board are closed automatically. **Existence:** company domain must resolve, apply link must go to the employer or a real ATS, employer name not hidden. **Scams:** pay-to-apply, check deposits, Telegram/WhatsApp interviews, personal-email applications, reshipping, and similar patterns. **Duplicates:** same link, same company + title + city, near-identical title + SimHash of the description, and cross-company reposts by staffing agencies. All are merged into one listing with "Listed on…" sources. Every job gets a trust level (**Verified open / Likely open / Unverified / Red flags**) with the reasons shown. |
| List skills needed; generate preferred experiences | Each posting is split into responsibilities, required, preferred, and benefits sections. Required vs. nice-to-have skills come from a ~200-skill taxonomy. "Experiences that make you competitive" combines lines from the posting with experiences generated for that role family (marked *Suggested*). Optional Claude enrichment refines these. |
| Description and everything about the job | Plain-English summary, what you'd do, requirements at a glance (education, years, GPA, clearance, citizenship, visa sponsorship, start date, federal grade), pay, work mode, deadline, and the full posting. |
| Upload resume → aligned jobs | PDF, DOCX, TXT, or paste. Parsed **in the browser**. The skills it finds rank every job by fit (skills, major, level, location, interests, eligibility), with reasons and missing skills. |
| Rate the resume, say what to improve | 100-point rubric across 7 categories (contact, education, impact, keywords, involvement, ATS format, language). Prioritized fixes, bullet rewrites, and keyword gaps compared with the jobs that match your profile. Optional AI coach (Claude). |
| UMD clubs, resources, events to improve | ~45 clubs and programs and ~20 campus offices mapped to skills and role families, skill-building ideas, and upcoming events that teach your missing skills. Recommendations appear on the resume page and on every job ("Close the gap at UMD"). |
| Apply from the website | **Apply** opens the official application (employer site or USAJOBS, never a reposter), then asks "Did you apply?" and adds the job to the **application tracker** (Saved → Applied → Interviewing → Offer). Tracked jobs are re-checked so you see if one closes. |
| Note UMD ties | Badges and details for: UMD jobs, UMD spinouts, companies founded by Terps, UMD research partners (NIST, NASA Goddard, NOAA, FDA/JIFSAN, ARL), Terp-heavy employers, postings that mention UMD, Handshake postings, and distance from campus. Each job also links to LinkedIn's UMD alumni search ("Find Terps at …"). |
| Upcoming club and org events | **TerpLink** (all registered student orgs), **calendar.umd.edu** (GraphQL, needs a token), department **WordPress** calendars, any **iCal** feed (club Google Calendars), and a moderated **"Submit an event"** form for orgs that post mostly on Instagram. Events are tagged (career, workshop, hackathon, free food…) and de-duplicated across sources. |
| Reminders by email | Verified opt-in (6-digit code) and explicit consent. Events and job deadlines: 1 week, 1 day, 3 h, 1 h or 30 min before. Dated milestones on the **Reminders** page (`/me/reminders`): UMD career fairs, registrar dates, transfer deadlines, your 90-day plan and dates of your own, 2 weeks to the morning of, at 8 a.m. College Park time. One-click unsubscribe in every message. Event reminders **move automatically when an event's time changes**, a fair reminder is cancelled if the fair moves, and you're notified if an event disappears or a job closes early. Without email settings (`SMTP_USER`, `SMTP_PASS`; see `docs/SIGN_IN_SETUP.md`) messages are written to the server's outbox log instead of sent. Texts (Twilio) are built but hidden until `TWILIO_*` keys are set. Also .ics download and Google Calendar links. |
| Central hub, user-friendly | Home dashboard, filters with live counts, mobile bottom navigation, dark mode, accessible markup, no account required. |

---

## Getting the latest version (Windows)

The newest work is on the `build` branch. Open PowerShell in the folder where you keep projects:

```bash
git clone -b build https://github.com/ovokojie-ux/terplaunch
```

```bash
cd terplaunch
```

```bash
npm.cmd install
```

```bash
npm.cmd start
```

Then open http://localhost:3000. To get later updates, run `git pull` inside the folder, then `npm.cmd install` and `npm.cmd start` again. (On Mac or Linux, type `npm` instead of `npm.cmd`.) The design style guide is at http://localhost:3000/styleguide.html, and the build plan is in `BUILD_PLAN.md`.

## Quick start

Requires **Node.js 22.13+** (uses the built-in `node:sqlite`; nothing to compile).

```bash
npm install
cp .env.example .env        # add whatever keys you have; everything is optional
npm start                   # http://localhost:3000
```

On first boot with an empty database, the server runs a full ingest → events → verification pass a few seconds after starting. You can also run it by hand:

```bash
npm run sources:check   # which configured sources respond (fix/disable FAIL rows)
npm run ingest          # jobs + verification + AI enrichment + events
npm run verify          # re-check links / recompute trust
npm test                # 315 tests: analysis, dedupe, resume, ICS, trust, connectors, reminders, HTTP API, profile, sign-in, UMD programs, courses, grades, careers, BLS pay, AP/IB credit, 4-year plans, degree requirements, prerequisites, plan builder, schedule builder and seat alerts, student reviews, appearance and holiday looks, page routes, About you game, field explorer, major matches, compare majors, first year, dream job, keyword search, tool menus, readiness, who can apply, holiday looks, course finder, this week, route map, share links and calendar dates, saved routes, AP and IB credit in plain words, what to take next in high school, a week at UMD, transfer path, recruiting calendar, internship ladder, compare two jobs, Plan B paths, project ideas, career fairs and clearance times, job outlook, 90-day plan, offer comparison (taxes, rent, commuting), check-in, milestone reminders, text helpers, club and event recommendations, job-board links, course catalog, career search with and without O*NET, application kit, ask a question, four-year plans copied from department files, reading transcripts and score reports, the Graphite look, its ink colors and event countdowns
```

### Preview the interface with fictional data

```bash
npm run demo            # works on Windows, macOS and Linux → http://localhost:3000
```

Demo mode shows a banner, and every demo employer and event is clearly fictional ("Example Orbital Systems (Demo)"). The demo set includes a cross-platform duplicate, a staffing-agency repost, and a scam-pattern listing, so you can see merging and red-flag detection work. **Never enable `DEMO` on a public deployment.**

---

## Platform coverage

| Platform | How it's included | Key needed |
|---|---|---|
| Employer career sites (Greenhouse, Lever, Ashby, SmartRecruiters, Workday) | Public job-board APIs that employers publish for exactly this purpose. Edit `config/sources.json` to add employers. Their board name is in their careers URL. | No |
| USAJOBS | Official API, Recent Graduates hiring path near College Park, remote, and nationwide. | Free: `USAJOBS_API_KEY`, `USAJOBS_EMAIL` |
| LinkedIn, Indeed, Glassdoor, ZipRecruiter, … | **JSearch** (RapidAPI) indexes Google for Jobs, which carries listings from these boards. Their "apply options" become extra **Listed on** sources. There's also an on-demand "Search LinkedIn, Indeed & more" button. | `RAPIDAPI_KEY` |
| Adzuna | Aggregates thousands of US boards. | Free: `ADZUNA_APP_ID`, `ADZUNA_APP_KEY` |
| The Muse | Public API, entry level. | No (optional key) |
| Handshake | **No public student API, and listings are behind UMD login.** TerpLaunch gives pre-filled Handshake searches on every page, plus "Check a job I found" (paste the description for a full breakdown). If Career Center staff can export postings, add a connector the same way as `server/sources/*`. | n/a |
| Any job URL | "Add by link" reads the schema.org `JobPosting` data most career sites publish, after SSRF-safe fetching. | No |

LinkedIn, Indeed, and Handshake are intentionally **not scraped**. Their terms forbid it, and scraped data breaks often. The licensed APIs above are the reliable route.

### Events

| Source | Notes |
|---|---|
| TerpLink (`terplink.umd.edu`) | Campus Labs Engage public discovery API; covers all registered student organizations. |
| calendar.umd.edu | Craft CMS / Solspace GraphQL endpoint (the same one UMD's `@universityofmaryland/calendar-feed` web component uses). Requires `UMD_CALENDAR_TOKEN`, which you request from UMD's web team. |
| Department / college sites | WordPress "The Events Calendar" REST API: add sites under `events.wordpress`. |
| Club calendars | Any public iCal feed, such as Google Calendar → Settings → "Public address in iCal format". Add under `events.ics`. |
| Instagram / TikTok | Can't be scraped within their terms (the Instagram Graph API only covers accounts that authorize an app). Orgs use **Submit an event** (moderated in `/admin.html`), or publish a Google Calendar. |

---

## How "fresh and accurate" works

```
sources ─▶ normalize ─▶ analyze (skills, level, clearance, pay…) ─▶ filter (entry-level, US, ≤60 days)
        ─▶ de-duplicate / merge (same link · same company+title+city · near-identical text · reposts)
        ─▶ store with every "listed on" source
verify (every 2h, oldest first): employer API by job ID → link check → deadline → trust score
full employer boards: anything no longer on the board is closed immediately; reminders cancelled + users told
```

Trust levels:
- **Verified open:** live on the employer's own ATS or USAJOBS within ~48 h, with consistent details.
- **Likely open:** link live and details consistent, not yet confirmed on the employer's site.
- **Unverified:** couldn't confirm. Shown with a caution.
- **Red flags:** scam patterns. Hidden by default.

Source health (last run, counts, errors) is visible in **`/admin.html`** (set `ADMIN_TOKEN`). The admin page can also trigger runs, moderate event submissions, and remove flagged jobs.

---

### Keeping data fresh

Some data refreshes itself while the server runs: open seats every 3 hours, the semester's classes weekly, PlanetTerp grades and registrar dates monthly, and a monthly check of the registrar's AP/IB charts (it only reports a change; the copy is updated by hand). The rest are files in this project, rebuilt by hand once a year when the source publishes a new version, so a person can check what changed: majors (`npm run data:programs`), four-year plan links (`data:plans`) and the plans copied from those files (`data:plan-files`, right after `data:plans`); a plan that fails a check only because of the original itself (its own arithmetic is off, or student teaching is a 1–2 class semester) is checked by hand and listed in `REVIEWED` in `scripts/data/plan-files.js`, with the exact problems it may have, degree requirements (`data:requirements`), careers (`data:careers`) and pay (`data:pay`, each spring). `npm run data:status` lists everything with its age and what to do; the admin page shows the same as "Data freshness", and the server log says once a day when something is due.

## Student reviews

Students review classes (and, if they like, the professor who taught them) on TerpLaunch: from a class's side panel on the schedule page ("Student reviews"), a professor's "Reviews" link, or a class on the four-year plan. Outside ratings come from **PlanetTerp only**; we don't link to or copy RateMyProfessors.

- **Signed in to write** (Google or email code). Reviews are **anonymous** (see below). One review per person per class + professor (posting again edits it), at most 8 new reviews a day and 80 in all, 40 to 2,000 characters, no links, email addresses, phone numbers or the writer's own name. Professors must be ones Testudo or PlanetTerp lists for that class.
- **Anonymous all the way down.** Nobody sees who wrote a review: not other students, not moderators. The database doesn't link a review to an account either: it stores a writer code (an HMAC of the account id, keyed with `REVIEW_SECRET`), which is enough for one-review-per-person, editing and limits. Public reviews show the month only, not the exact time. Set `REVIEW_SECRET` in `.env` so that someone holding only the database file can't recompute the codes; without it the server makes a key and keeps it in the database. Keep the same secret once set: changing it means people can't edit the reviews they already wrote.
- **Anyone can report** a review (one report per person; signed-out reports count once per address). Reporters are stored only as keyed codes too. After 3 reports it's hidden until a moderator looks.
- **Moderators** use the admin page (`/admin.html`, `ADMIN_TOKEN`): "Reported reviews" shows hidden and reported ones with an anonymous writer code (the same for all of one person's reviews, with how many they've written and how many were removed) and why they were reported; **Keep** shows it again and clears its reports, **Remove** takes it down for good. The newest reviews are listed there too.
- API: `GET /api/reviews?course=&professor=`, `POST /api/reviews`, `DELETE /api/reviews/:id`, `POST /api/reviews/:id/report`; admin `GET /api/admin/reviews`, `POST /api/admin/reviews/:id` (`{ action: keep|remove, note }`). Code: `server/reviews.js`, `public/js/ui/reviews.js`.

## Sign-in (optional)

The site has two looks, picked in Settings → Appearance. **Graphite** (the default) is dark and plain, themed as a student planner after dark: warm graphite, slab-serif headings, lists on ruled lines instead of boxes, one ink color you can pick (blue, pink, yellow, clay or white), and countdowns on events ("in 3 days"). It avoids the common "made by AI" design tells (listed in DESIGN.md). The site opens on the schedule builder; the home page with events and new jobs is at `/home`. **Notebook** is the original paper look, with its paper, theme, handwriting and cursor options. Graphite's styles are all in `public/css/graphite.css`; the design notes are in [DESIGN.md](DESIGN.md).

Students can sign in with Google or with a 6-digit code sent to their email. Signing in syncs their profile and Appearance settings across devices; everything else works without an account. Setup (free) is in [docs/SIGN_IN_SETUP.md](docs/SIGN_IN_SETUP.md). Without email set up, the code is printed in the server window on a developer's computer.

## Reminders and seat alerts (SMS and email)

The same verified email or phone is used for event and deadline reminders and for **seat alerts** (on the schedule page, "Alert me" on a full section). Every `SEAT_ALERTS_EVERY_MINUTES` minutes (default 10, never under 5) the server asks Testudo once for every watched class (one request covers up to 60 classes) and sends one message per alert when a seat opens; then that alert turns off. Alerts stop after 150 days, and each person can watch up to 25 sections.


- **Email:** set `SMTP_URL` (SendGrid, Mailgun, SES, Postmark, or a Gmail app password) and `EMAIL_FROM`.
- **SMS:** set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_FROM` or `TWILIO_MESSAGING_SERVICE_SID`. Sending to U.S. numbers requires a registered **A2P 10DLC** campaign or a verified toll-free number in Twilio. Twilio handles STOP/HELP automatically.
- Without credentials, messages are written to the `outbox` table and the console ("log" mode), and the UI tells users delivery isn't connected. Calendar (.ics / Google) reminders always work.
- Every contact is verified with a code. Consent time is recorded, and every message has an unsubscribe link.

## Privacy

- Profile, saved jobs, and resume results live in the student's browser (`localStorage`). There are no accounts.
- **Resume text is parsed in the browser.** Only the list of detected skill names is sent to rank jobs. The text goes to the server (and to Anthropic's API) only if the student clicks **Get AI feedback**.
- The server stores verified reminder contacts (email/phone), their reminders and seat alerts. Unsubscribing disables the contact and cancels everything.
- Reviews are anonymous: shown without names or emails, moderators see only a writer code, and the database stores a keyed code instead of the account. Deleting the account still deletes its reviews (the server recomputes the code to find them). Reviews written before this change were converted on first start, and the old account links were wiped from the file.

## Security

What the server does on every request (`server/security.js`, tested in `test/security.test.js`):

- **Browser protections:** only the site's own scripts run (Content-Security-Policy, no inline scripts), pages can't be put in a frame on another site, browsers that have visited once always use https (HSTS), and other sites' windows and pages can't reach into this one.
- **Changes only from the site's own pages:** any request that changes something (a review, a report, a reminder, a seat alert, account sync) is refused if it comes from another site, and must be JSON, which a plain form on another site can't send.
- **Limits:** about 2 API requests a second per address overall, tighter limits on sign-in, reports and reviews, and 20/60-second limits for a visitor to send a request.
- **Admin page:** 8 wrong tokens in 15 minutes locks that address out for 15 minutes. Use a long random `ADMIN_TOKEN` (30+ characters).
- **Secrets:** sign-in codes are stored only as a hash mixed with a random secret kept in the database; session cookies are HttpOnly, SameSite and Secure, and only their hash is stored.
- **Errors:** a broken request gets a short message, never a stack trace; an unexpected error is logged and the site keeps running.
- **Reporting a problem:** `/.well-known/security.txt` points to "Report an issue". `npm audit --omit=dev` should say 0 vulnerabilities before each deploy.

## Better career search (optional O*NET key)

The career search (Dream job, Compare two jobs, the four-year plan's dream job box) works without any key: it matches job names, including O*NET's list of about 58,000 names people use ("cop" finds Police officers, "vet" finds Veterinarians), and puts the jobs most people do first.

Set `ONET_API_KEY` (free from [O*NET Web Services](https://services.onetcenter.org/developer/signup)) and it also asks O*NET's own search, which understands ideas, not just names: "help animals" finds Animal Caretakers and "cybersecurity" finds Information Security Analysts. Jobs named with your words still come first, then O*NET's picks; O*NET picks that share no word with the search are left out. The pages then show O*NET's credit line under the results, as its terms require. If O*NET is slow (over about 3.5 seconds), refuses the key or reaches its daily limit (50,000 searches), the site's own search answers alone. Searches are remembered for a day, so O*NET is asked about each new search only once. Before the site is public, add its web address to your O*NET account (O*NET's terms).

## Optional AI (Claude)

Set `ANTHROPIC_API_KEY` to enable:
- **Job enrichment:** cleaner summaries, day-to-day bullets, skills, and student-specific "preferred experiences". Up to `LLM_MAX_PER_RUN` new jobs per ingest.
- **AI resume coach:** opt-in, rate-limited.

It defaults to `claude-opus-5-5` at `LLM_EFFORT=medium`, with structured JSON output and Anthropic's server-side refusal fallback (`fallbacks: "default"`) turned on. Change the model with `LLM_MODEL` and the effort with `LLM_EFFORT`. Everything works without AI, using the rule-based analysis.

---

## Deploying

Any host that runs Node 22 with a **persistent disk** for the SQLite file works: Render, Railway, Fly.io, or a small VPS.

```bash
docker build -t terplaunch .
docker run -p 3000:3000 -v terplaunch-data:/data --env-file .env terplaunch
```

Set `PUBLIC_URL` to your https address so reminder links work. Set `CRAWLER_CONTACT` so sites can reach you about the crawler, and set `ADMIN_TOKEN`.

### On Railway

`railway.json` tells Railway to build the `Dockerfile`, check `/api/meta` before switching to a new version, and restart the site if it crashes. Every push to the branch the service follows deploys by itself.

1. On railway.com, sign in with GitHub and pick the Hobby plan.
2. **New Project → Deploy from GitHub repo →** this repository. In the service's **Settings**, set the branch it follows.
3. Add a **Volume** to the service with mount path `/data` (the database lives there, so it survives updates).
4. In **Variables → Raw Editor**, paste your `.env` without the `PORT` and `PUBLIC_URL` lines (Railway sets the port, and the site reads its own address from Railway). Set `ADMIN_TOKEN` to a new long password. Never set `DEMO`.
5. **Settings → Networking → Generate Domain** gives the site its `https://….up.railway.app` address.
6. For Google sign-in, add `https://<that address>/api/auth/google/callback` under **Authorized redirect URIs** in Google Cloud (see `docs/SIGN_IN_SETUP.md`).

The first start imports this semester's classes from Testudo (about 5 minutes); the rest of the site works meanwhile.

With `PUBLIC_URL` set to your own domain, visits to the `.up.railway.app` address are sent there (301), so search engines see one address. `/robots.txt` and `/sitemap.xml` (every public page, built from the tool list and the fields) are generated from `PUBLIC_URL`; submit the sitemap in Google Search Console.

## Data stewardship (please read)

- `config/sources.json`: entries marked `"verify": true` are best-guess board names that couldn't be confirmed when written. Run `npm run sources:check`, then fix or disable failures.
- **UMD programs** (every major, minor, certificate, and pre-professional track) come from UMD Admissions' public "All programs" page. The snapshot lives in `datasets/umd/programs.json` and the site reads `shared/data/programs.js`, which is generated from it. Refresh with `npm run data:programs` (needs Playwright with Chromium, because the page builds its list in the browser), or rebuild from the saved snapshot with `npm run data:programs -- --build-only`. A test fails if the generated file and the snapshot disagree.
- **UMD courses** come from the public Schedule of Classes (app.testudo.umd.edu/soc). About 15 seconds after TerpLaunch starts, it imports the term Testudo shows by default (about 4,500 courses and 7,500 sections; roughly 5 minutes, 2 requests at a time). It then refreshes open seats every 3 hours and re-imports the term weekly, which also picks up a new term when registration opens. Run it by hand with `npm run data:courses` (`-- --term 202708` for a specific term, `-- --seats-only` for seats). Set `UMD_COURSES=0` to turn it off. The API is `/api/courses?q=&dept=&gened=&open=1`, `/api/courses/:id`, and `/api/courses/meta`.
- **Grades and professor ratings** come from PlanetTerp (planetterp.com), a student-run site, and are always labeled unofficial with a link back. Average GPAs and professor ratings are imported monthly (about 400 requests, roughly 8 minutes); a course's grade breakdown is fetched only the first time someone opens that course and kept 30 days. Run it by hand with `npm run data:grades`. API: `/api/courses/:id` includes `planetTerp.avgGpa` and each section's instructor ratings; `/api/courses/:id/grades` gives the breakdown for the last 4 years, overall and per professor.
- **Semester dates** (first and last day of classes, breaks, finals, drop and withdraw deadlines) come from the Registrar's "Standard Registration Dates & Deadlines" page, refreshed monthly; run by hand with `npm run data:dates` (also saves `datasets/umd/term-dates.json`, used when the database has none).
- **Schedule builder** (`shared/schedule.js`, page `/plan/schedule`): `GET /api/schedule/meta`, `GET /api/schedule/courses?term=&ids=` (sections with each professor's PlanetTerp rating and GPA in that class, and TerpLaunch review counts), and `POST /api/schedule/live` ("check seats now": asks Testudo for just those courses, at most once every 4 minutes per course, 30 requests per 10 minutes per visitor). `GET /api/schedule/candidates` (classes "Fill my semester" could add, ranked by the Gen Eds you need and your interests). `GET/POST/DELETE /api/seat-alerts` (needs the `X-Contact-Token` from verifying an email or phone). Outside ratings come from PlanetTerp only.
- **Careers** come from O*NET 31.0 by the U.S. Department of Labor/Employment and Training Administration (USDOL/ETA), used under the CC BY 4.0 license; TerpLaunch shortens and arranges it, and the department has not approved, endorsed or tested these changes. Majors link to careers through each major's federal program code (`datasets/umd/major-cip.json`, picked by hand) and O*NET's CIP-to-occupation crosswalk. Graduate counts and median earnings are UMD's own figures from the U.S. Department of Education's College Scorecard, reported by field family. Rebuild with `npm run data:careers` (set `SCORECARD_API_KEY` to your free api.data.gov key, or the shared demo key is used); it also writes `datasets/onet/job-titles.json`, O*NET's other names for each job, which only the search reads. With `ONET_API_KEY`, the search also uses O*NET Web Services' keyword search (see "Better career search"); its answers are used as O*NET gives them, in its order. API: `/api/careers?q=`, `/api/careers/:code`, `/api/majors/:id/careers`.
- **Fields map** (`shared/data/fields.js`): 16 fields → 45 subfields → all 104 UMD majors and typical careers (O*NET jobs, with BLS pay). The short descriptions are a draft written for TerpLaunch, not UMD's words; review copy in `docs/FIELDS.md` (`npm run docs:fields`). API: `/api/fields`, `/api/fields/:id`.
- **Where graduates work** comes from the U.S. Census Bureau's American Community Survey microdata (2020-2024, public domain): for people aged 25 to 64 with a job, the most common occupations by field of bachelor's degree. Each UMD major is matched by hand to a Census field in `datasets/umd/major-fod.json`, marked same, broader (the Census groups it with similar majors) or closest (a judgment call). Small groups are left out, not guessed. Shown as `whereGradsWork` on `/api/majors/:id/careers`. Build with `npm run data:grads` (needs a free `CENSUS_API_KEY`).
- **Pay** comes from the U.S. Bureau of Labor Statistics' Occupational Employment and Wage Statistics (OEWS, public domain): the middle (median) pay, the lowest-10% and top-10% pay and job counts for the U.S., plus the middle pay in Maryland, the Washington DC area and the Baltimore area. It's attached to each career (`pay` on `/api/careers/:code`, `medianPay` in lists) and shown under the dream job on the four-year plan. Where BLS groups a job with similar ones, the page says so; where BLS has no number, nothing is shown. Build with `npm run data:pay` into `datasets/bls/pay.json`; it needs a free BLS key in `BLS_API_KEY` (about 210 requests; BLS allows 500 a day with a key, very few without).
- **Job outlook** comes from Projections Central (projectionscentral.org, public data): jobs in 2024 and projected for 2034, the change, and average openings a year, for the U.S. (BLS Employment Projections) and Maryland (Maryland Department of Labor). Always shown next to the change for all jobs. Rebuild with `npm run data:outlook` (no key) into `datasets/projections/outlook.json`.
- **Career fairs** are copied by hand from the University Career Center's fair page into `shared/data/careerFairs.js`; `npm run data:fairs` re-reads the page and lists anything that differs. **Clearance times** come from the government's Trusted Workforce 2.0 progress report on Performance.gov (`shared/data/clearanceTimes.js`), updated by hand each quarter.
- **Offer comparison taxes** (`shared/data/taxes.js`) are copied by hand from the IRS (2027 brackets and standard deduction, the 401(k) limit, Publication 15, the mileage rate), the Comptroller of Maryland (2026 withholding guide: state brackets and every county's rate), DC's Office of Tax and Revenue and Virginia Tax, each with its link and year. Check them each January. **Typical rent** is the Census Bureau's median gross rent by bedrooms (American Community Survey 1-year, table B25031) for every county and metro area it covers: `npm run data:rent` into `datasets/census/rent.json`.
- A few links on UMD Admissions' program list are broken on UMD's side; `PROGRAM_LINK_FIXES` in `shared/umd.js` points those programs to the department's current page. Drop an entry once UMD fixes its link.
- **AP and IB credit** is copied by hand from the UMD registrar's official charts (PDFs) into `shared/data/exam-credit.js`, keeping their wording; a test checks the copy against the charts' text (`datasets/umd/exam-credit/`). `npm run data:credit` reports when the registrar posts a new or edited chart. Always labeled as an estimate: the registrar decides.
- **Reading a transcript or score report** (four-year plan, "Read my transcript or score report"): `shared/transcript.js` reads the text of a PDF, .docx or paste in the browser, so nothing is uploaded. It tells an AP/IB exam *score* (1–5 or 1–7, the only thing UMD gives credit for) apart from an AP/IB *class grade* on a high school transcript (A-, 98), and reads college classes (code, credits, grade) for dual enrollment. Students review and check each line before anything is added. Scanned picture PDFs have no text to read; the window says to paste or type instead.
- **4-year plans** are links only. `npm run data:plans` opens each college's official plan page (listed on www.4yearplans.umd.edu) in a headless browser and matches the plan links to majors (`shared/data/four-year-plans.js`, snapshot in `datasets/umd/four-year-plans.json`). Every major also links to its college's plan page.
- **The plans themselves** are copied from those files: `npm run data:plan-files` downloads each linked PDF, Google Sheet or Box file, reads its Fall/Spring grid (`scripts/data/plan-parse.js`; PDFs need `pdftotext` and `pdftoppm` from poppler, and PDFs whose text is unreadable are read with `tesseract` OCR) and writes `shared/data/plan-files.js` (snapshot in `datasets/umd/plan-files.json.gz`; `--build-only` rereads it without downloading). A plan is kept only when it is four whole years, every semester adds up to the plan's own total, and no side note leaked into a class line; the rest stay as links, and the run lists each with the reason. A PDF with a whole plan on each page (Information Systems' early BMGT301, late BMGT301 and transfer versions) becomes one plan per page, and pages with no credits at all (a blank worksheet) are left out. The four-year page shows a copied plan for a major whose requirements we haven't hand-copied.
- **Degree requirements** (`shared/data/requirements/`, so far Computer Science, Psychology, Biological Sciences, Mechanical Engineering; the Smith School's eight business majors: Accounting, Finance, Information Systems, International Business, Management, Marketing, Operations Management & Business Analytics, Supply Chain Management; Economics, Criminology and Criminal Justice, and Government and Politics; Information Science; Kinesiology and Public Health Science; Communication, Journalism, English, History, Sociology and Public Policy; Anthropology, American Studies, Philosophy, Linguistics, African American and Africana Studies, and Geographical Sciences; Art History, Classics, Cinema and Media Studies, Chinese, Japanese, Arabic Studies, Persian Studies, French, German Studies, Italian Studies, Russian, Spanish, Jewish Studies, Religions of the Ancient Middle East, Romance Languages, Women, Gender, and Sexuality Studies, Studio Art, Dance, Theatre, Immersive Media Design, Philosophy, Politics, and Economics, Global and Foreign Policy, Social Data Science, Technology and Information Design; and the rest of the Clark School: Aerospace, Bioengineering, Biocomputational, Chemical, Civil, Computer, Electrical, Cyber-Physical Systems, Fire Protection, Materials Science and Mechatronics Engineering; Astronomy, Atmospheric and Oceanic Science, Chemistry, Biochemistry, Geology and Physics; and Agricultural and Resource Economics, Agricultural Science and Technology, Animal Sciences, Environmental Science and Technology, Nutrition and Food Science, Fermentation Science, Plant Science, Landscape Architecture, Architecture, Real Estate and the Built Environment, Environmental Science and Policy, Elementary Education, Early Childhood and Early Childhood Special Education, Art Education, Middle School Education: Mathematics and Science, Elementary/Middle Special Education and Secondary Education in English, Mathematics, Science, Social Studies and World Languages, Family Health, Global Health and Public Health Practice; Hearing and Speech Sciences, Human Development and Mathematics; Music (B.A. and B.M.), Music Education and Neuroscience: 102 majors) are copied by hand from each department's own checklist and sample plan, or from the official Undergraduate Catalog where the department's own pages aren't reachable; every major lists its sources. Where a department publishes no semester-by-semester plan (Mathematics, Immersive Media Design's Computing track) or its plan page can't be reached (Neuroscience, whose site fails the certificate check), the sample is TerpLaunch's own layout of the catalog's list, with each course in a semester Testudo offers it, and the page says so. Majors we can't plan say why instead of pointing to a plan that doesn't exist (`shared/data/requirement-notices.js`): the Artificial Intelligence B.S. starts in Fall 2027 and its courses aren't on Testudo yet, and Individual Studies majors design their own. Courses a major repeats every semester, like music ensembles, are listed as `repeatable` and count each time. When a source says to pick from a list it doesn't print (Economics' courses "designated for the B.A.", Government's approved language and methods lists, Kinesiology's and Public Health Science's option courses), the plan leaves that slot for the student and says where the list is, rather than guessing. UMD's rule that one Scholarship in Practice course is outside the major is checked against each major's own subjects. `npm run data:requirements` checks every course code against our Testudo and PlanetTerp copies and saves the facts the plan checker needs to `datasets/umd/requirement-courses.json`. Codes a source names that no longer exist are kept and marked `unverified`. Without PlanetTerp in the database, it keeps the older-course list from the last build instead of dropping it. It reads every term in the database; when the semester that just ended has been dropped, import it again first (`npm run data:courses -- --term 202608`), or courses offered only in that term drop out of the list. When a department updates its sheet, re-read it and update the file by hand.
- **Plan builder** (`shared/planBuilder.js`, API `POST /api/plans/build`) only suggests courses from the data above: it never invents a course, and every suggestion carries its reason and the department's own requirement it fills. Prerequisites are read from Testudo's text by `shared/prereqs.js`. Anything it can't read (permission, placement tests) shows as "check with the department", never as met.
- `shared/umd.js` (career tags for each major, clubs, offices, employer ties) is curated reference data. Review it each semester. Where a deep link wasn't certain, it points to a TerpLink or umd.edu search instead of guessing. "Terp-heavy employer" means a large UMD alumni network or frequent campus recruiting. Students can check it with the linked LinkedIn alumni search.
- Scheduling respects sources: per-host concurrency of 2, about 350 ms spacing, retries with backoff, and an identifying User-Agent.

## Project layout

```
server/
  index.js            Express app, static files
  security.js         security headers, same-site check, admin lockout, error messages
  routes/api.js       REST API (jobs, events, reminders, resume, admin)
  scheduler.js        ingest / events / verify / reminders loops
  db.js               SQLite schema (node:sqlite)
  http.js             polite fetch + SSRF-safe fetch for user links
  sources/            ats.js (Greenhouse/Lever/Ashby/SmartRecruiters/Workday), apis.js (USAJOBS/Muse/Adzuna/JSearch), jsonld.js
  pipeline/           ingest.js, dedupe.js, verify.js, llm.js
  events/             sources.js (TerpLink/calendar.umd.edu/WordPress/iCal), ingest.js, ics.js, time.js
  notify/             providers.js (SMTP/Twilio/log), reminders.js, seatAlerts.js
shared/               runs in browser AND server: skills, roles, jobAnalysis, resume, match, recommend, umd, platforms, text
public/               index.html (the site), js/pages/*.js (one file per page), css/*.css, admin.html; no build step
config/sources.json   which employers/feeds to pull
scripts/              ingest, verify, check-sources, seed-demo
test/                 node:test suites
```
