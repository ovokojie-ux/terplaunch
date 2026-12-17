# DMV New-Grad Job Comparison Tool (NewGradJobs), now TerpLaunch — Project Context File
_Last updated: 2026-12-07 · Team: Victor Okojie, Matt Strahan, Morgan Kushner · Verified by: [name(s) who checked this file]_

Earlier snapshot: [2026-11-14](2026-11-14_NewGradJobs_Context.md). The running log of every step is [BUILD_PLAN.md](../BUILD_PLAN.md).

## Goal and intended outcome
One free route through the University of Maryland, College Park, from choosing a major to landing a first job, in three modes:
- **Find it** (high schoolers and transfer students): fields and UMD majors that fit them, AP/IB credit, a first-year plan
- **Plan it** (current students): a four-year plan with a live requirement checklist, a semester schedule synced with Testudo, a dream job with its pay and outlook, and the skills still missing
- **Launch** (seniors and new grads): jobs and internships filtered by who can apply, resume check, application kit, offer comparison, reminders

Every number comes from a named public source with a date. When the site doesn't know, it says so. The site is unofficial and not affiliated with UMD.

## What changed since Nov 14
- **Direction:** from a job hub for seniors (Nov 14) to a route that starts in high school (decided Dec 3). The job hub is now the Launch mode.
- **Data:** the job and event sources were blocked from the cloud workspace, so the build turned to sources it could reach: UMD's course and program data, Testudo, PlanetTerp, the registrar, O*NET, BLS, Projections Central and the Census.
- **Status:** from 21 tests and demo data on a laptop to 269 tests and a public site at https://terplaunch.com.

## Current scope and constraints
- **Requirements as data:** 12 of 104 majors (Computer Science, Psychology, Biology, Mechanical Engineering, Finance and seven more Smith School majors). UMD's academic catalog blocks the workspace, so each is copied by hand from the department's own checklist, with the link and the date read. The other majors link to the department's own plan.
- **No paid services for now (Dec 5):** no Anthropic API, no Twilio texts, no JSearch. The application kit and "Ask a question" are free versions built from the site's own data (Dec 7).
- **Legal/ToS:** still no scraping of LinkedIn, Indeed, Handshake or Instagram.
- **Skipped for now:** accessibility and phone review.

## Key decisions and reasoning
- **No fake data.** Demo jobs say "(Demo)"; courses a department lists but Testudo doesn't offer are marked "unverified", not dropped or invented.
- **Ask a question never guesses.** When nothing in the site's data fits, it says "No direct answer in this site's data".
- **PlanetTerp only for outside ratings**, plus TerpLaunch's own student reviews, anonymous even to moderators (Dec 5).
- **One step at a time.** Each step is built, shown, used by a person, and stays marked `[review]` until approved.
- **Hosting on Railway** (Dec 7): pushes to `main` deploy automatically; the database lives on a Railway volume.

## Human and AI roles
- **Humans (Victor Okojie, Matt Strahan, Morgan Kushner):**
  - set the direction and the rules (no fake data, privacy, free first)
  - test as real students and report concrete problems (class year ignored in job matching; resume tense advice wrong for current roles)
  - make the value calls (anonymous reviews, which paid services to skip)
  - own the accounts: domain, GitHub access, Google sign-in, keys
- **AI (Claude Code):**
  - writes the code, tests, importers and docs; keeps the build plan up to date
  - reads source documents (department PDFs, registrar charts) and copies them as data with sources
  - flags what it cannot reach or verify instead of guessing

## Current status
- Live at https://terplaunch.com (custom domain, HTTPS).
- 269 of 269 automated tests pass. A fresh install works with no database and no keys.
- Every page opened and 466 buttons clicked on a new install and on demo data: no script errors, no blank pages (Dec 6).
- Links: 326 work, 3 broken UMD links replaced, 163 not reachable from the workspace and so not checked (Dec 6).
- BLS pay for 818 of 867 careers.

## Unresolved questions and risks
- No real students have used it yet, and no advisor has reviewed a generated plan.
- Hand-copied data (requirements, fair dates, tax rules) must be re-checked each semester.
- PlanetTerp is student-run and unofficial.

## Next tasks
1. Have 5–10 UMD students plan their own major and note where they get stuck.
2. Ask an academic advisor to review three generated plans.
3. Add the remaining majors college by college.
4. Accessibility and phone review.

## Lessons that prevent repeat mistakes
- Passing tests is not the same as working for a student: a person tries every step before it's approved.
- Never paste keys or passwords into a chat or screenshot; they go only in Railway Variables or `.env`.
- A choice line in a requirement ("BMGT485 or INST453") counts once.
- On Windows PowerShell, type `npm.cmd` instead of `npm`.

## Links to working files
- Live site: https://terplaunch.com · Code: https://github.com/ovokojie-ux/terplaunch (start with `README.md`)
- Build plan: `BUILD_PLAN.md` · Requirements: `shared/data/requirements/` · Screenshots: `docs/design/`
- Proposal: [link]; Progress Reports: [link]
