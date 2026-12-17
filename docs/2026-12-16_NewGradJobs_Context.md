# DMV New-Grad Job Comparison Tool (NewGradJobs), now TerpLaunch — Project Context File
_Last updated: 2026-12-16 · Team: Victor Okojie, Matt Strahan, Morgan Kushner · Verified by: [name(s) who checked this file]_

Earlier snapshots: [2026-11-14](2026-11-14_NewGradJobs_Context.md) (progress report 1, which also compares with the Oct 16 proposal), [2026-12-07](2026-12-07_NewGradJobs_Context.md). The running log of every step is [BUILD_PLAN.md](../BUILD_PLAN.md).

## Goal and intended outcome
One free site that follows a University of Maryland, College Park student from choosing a major to landing a first job. The top bar has tabs for Jobs, Schedule, Four-year plan, Majors, Events and Other features. They cover:
- high schoolers and transfer students: fields and UMD majors that fit them, AP/IB credit, a first-year plan
- current students: a four-year plan with a live requirement checklist, a semester schedule synced with Testudo, a dream job with its pay and outlook
- seniors and new grads: jobs and internships filtered by who can apply, resume check, application kit, offer comparison, reminders

Every number comes from a named public source with a date. When the site doesn't know, it says so. The site is unofficial and not affiliated with UMD.

## What changed since progress report 1 (Nov 14)
- **Direction:** from a job hub for seniors on a laptop with demo data, to one site for majors, classes, four-year plans and jobs (decided Dec 3). The job hub is still part of it.
- **Why:** job listings stayed out of reach, but UMD's own data (Testudo classes, department four-year plans, PlanetTerp) and federal career data (O*NET, BLS) were open. Students also get stuck long before the job search, when they pick a major and plan classes.
- **Status:** from 21 tests and demo data on a laptop to 304 tests and a public site at https://terplaunch.com.

## What changed since Dec 7
- **Official four-year plans:** 183 department plans for 91 majors are read into the site semester by semester, not just linked (Dec 11–12).
- **Full requirement checks:** 24 of 104 majors, up from 12. New: Economics, Criminology and Criminal Justice, Government and Politics, Information Science, Kinesiology, Public Health Science, then Communication, Journalism, English, History, Sociology and Public Policy (Dec 16).
- **Transcript reader:** a student uploads a transcript or score report; the site tells AP/IB exam scores apart from class grades, because UMD gives credit only for the scores.
- **Phones:** measured on a phone, two always-on animations took about a sixth of the phone's time with nothing touched; both fixed with the same look. Bigger tap areas, faster taps.
- **Fixes from testing as students:** panels and tutorials no longer overlap; a picked schedule stays when its panel closes; seats update by themselves; "Report an issue" on every page.
- **Security hardening** (Dec 12).

## Current scope and constraints
- **Requirements as data:** 24 of 104 majors. At first Claude couldn't open UMD's online catalog, so each major is copied from the department's own documents, with the link and the date read. Courses it can't confirm are marked "unverified". The other majors show the department's official plan.
- **No paid services for now:** no Anthropic API, no Twilio texts, no JSearch.
- **Legal/ToS:** still no scraping of LinkedIn, Indeed, Handshake or Instagram.

## Key decisions and reasoning
- **No made-up data.** Demo jobs say "(Demo)"; unconfirmed courses are marked "unverified", not dropped or invented. When a source says "pick from a list" it doesn't print, the plan leaves that slot to the student and says where the list is.
- **Free first** (Dec 5): build free versions from the site's own data before paying for any service.
- **Measure before fixing:** "make it faster on phones" got vague changes; naming the exact screen and measuring first got real fixes.
- **Hosting on Railway:** pushes to `main` deploy automatically; the database lives on a Railway volume.

## Human and AI roles
- **Humans (Victor Okojie, Matt Strahan, Morgan Kushner):**
  - set the direction and the rules (no made-up data, privacy, free first)
  - test as real students and report exact problems (a tutorial covering a menu, a picked schedule disappearing)
  - make the value calls and own the accounts (domain, GitHub, Google sign-in, keys)
- **AI (Claude Code):**
  - writes the code, tests, importers and docs; keeps the build plan up to date
  - copies department documents as data with their sources
  - flags what it cannot reach or verify instead of guessing

## Current status
- Live at https://terplaunch.com.
- 304 of 304 automated tests pass. Every major with requirement data builds a valid plan for every option and for 8 sample interests.
- The tests are run before each update goes online; nothing blocks a deploy automatically if they fail.

## Unresolved questions and risks
- **Would an academic advisor sign off on a plan TerpLaunch builds?** No advisor has reviewed one yet.
- No group of real students has used it yet.
- Hand-copied data (requirements, plans, fair dates, tax rules) must be re-checked each semester.
- PlanetTerp is student-run and unofficial.

## Next tasks
1. Ask an academic advisor to review three generated plans.
2. Have 5–10 UMD students plan their own major and note where they get stuck.
3. Add the remaining majors college by college.
4. Run the tests automatically before every deploy.

## Lessons that prevent repeat mistakes
- Passing tests is not the same as working for a student: a person tries every step before it's approved.
- Name the exact screen and measure before asking for a fix.
- Never paste keys or passwords into a chat or screenshot; they go only in Railway Variables or `.env`.
- A choice line in a requirement ("BMGT485 or INST453") counts once.
- On Windows PowerShell, type `npm.cmd` instead of `npm`.

## Links to working files
- Live site: https://terplaunch.com · Code: https://github.com/ovokojie-ux/terplaunch (start with `README.md`)
- Build plan: `BUILD_PLAN.md` · Requirements: `shared/data/requirements/`
- Proposal: [link]; Progress Reports: [link]
