# DMV New-Grad Job Comparison Tool (NewGradJobs), now TerpLaunch — Project Context File
_Last updated: 2026-11-14 · Team: Victor Okojie, Matt Strahan, Morgan Kushner · Verified by: [name(s) who checked this file]_

Earlier snapshot: 2026-10-16_NewGradJobs_Context.md (the proposal, submitted separately; not in this folder).

## What changed since the proposal (Oct 16)
- **Output:** the proposal planned a research report, then a neutral page comparing 5–6 DC/Maryland/Virginia entry-level jobs on more than salary. By Nov 14 it had become a working website, TerpLaunch, that runs on our laptop: a job hub for UMD seniors and new grads.
- **AI roles:** under the proposal's "adapting" rule (swap or reassign an AI if a task needs a capability neither has, such as building the site), we added Claude Code to write and test the site.
- **Sources:** the proposal listed "which sources we're allowed to reuse" as an open question. The answer: LinkedIn, Indeed and Handshake can't be scraped, so we use licensed APIs and deep links instead (see below).
- **Kept from the proposal:** no fake data.
- **Not done yet:** testing with students.

## Goal and intended outcome
A central job hub for University of Maryland, College Park seniors and new grads. A student enters their major, target cities and role interests and gets:
- entry-level jobs from many platforms in one list, de-duplicated and checked to make sure they are still open and legitimate
- a plain-English breakdown of each job (skills needed, experiences that help, requirements, UMD ties)
- a resume score with specific fixes and jobs ranked by fit
- UMD clubs, offices and upcoming events that close their skill gaps, with text/email reminders

The site is unofficial and not affiliated with UMD.

## Current scope and constraints
- **Legal/ToS:** LinkedIn, Indeed and Handshake cannot be scraped. Handshake is behind UMD login and has no public API. Instagram can't be scraped either.
- **What we use instead:**
  - Public employer job-board APIs: Greenhouse, Lever, Ashby, SmartRecruiters, Workday.
  - USAJOBS, The Muse, Adzuna, and JSearch (a licensed source that carries LinkedIn and Indeed listings).
  - Handshake: deep links only.
  - Events: TerpLink, department calendars, club iCal feeds, and a moderated "Submit an event" form.
- **Paid/keyed sources:** USAJOBS and Adzuna keys are free; JSearch (LinkedIn/Indeed coverage) costs money. Text reminders need Twilio plus U.S. carrier registration (A2P 10DLC); email needs an SMTP service.
- **"Apply from the website"** means opening the official application and tracking it. True one-click apply isn't possible because employers only accept applications on their own systems.
- **Privacy:** profiles, saved jobs and resume results stay in the student's browser. Resume text never leaves the browser unless the student opts into the AI review.

## Key decisions and reasoning
- **No fake listings.** The cloud workspace could not reach any job/event site. Instead of filling the site with realistic-looking jobs, we built real connectors and tested with obviously fictional demo data (every company says "(Demo)", plus a site-wide banner). Reason: a jobs site with fake jobs would mislead students.
- **Licensed APIs and deep links, not scraping.** Reason: terms of service, plus scrapers break often.
- **Resume checker is rule-based by default** (a 100-point rubric across 7 categories), with an optional AI review that uses Claude only if an API key is set. Reason: runs free, privately, in the browser.
- **City matching uses a 15-mile radius.** Choosing "College Park" now includes nearby towns such as Greenbelt and Hyattsville. Reason: an exact-city match showed 0 College Park jobs.
- **Duplicate merging.** Duplicates are matched by link; by company + title + city; by near-identical text; and as staffing-agency reposts. The employer's own link is always the one used to apply.

## Terminology and working assumptions
- **Trust levels:**
  - *Verified open*: confirmed on the employer's own site or USAJOBS within ~48 h.
  - *Likely open*: link live, not yet confirmed on the employer's site.
  - *Unverified*: could not confirm.
  - *Red flags*: scam patterns; hidden by default.
- **UMD ties:**
  - UMD job, UMD spinout, founded by a Terp, research partner.
  - "Terp-heavy employer": a curated list, our judgment.
  - Mentions UMD, on UMD Handshake, or within 12 miles of campus.
- **"Entry level"** means new grad, entry or early career. Senior and mid-level roles are filtered out.

## Human and AI roles
- **Humans (Victor Okojie, Matt Strahan, Morgan Kushner):**
  - set the requirements and the target user (UMD grads)
  - ran the site on our own Windows laptop
  - questioned how the resume checker works
  - decide what counts as accurate and verify this file
- **AI (Claude Code):**
  - wrote the code, tests and README
  - tested the site in a headless browser, using screenshots to find bugs
  - flagged its own limits (blocked network, can't verify board names) instead of guessing

## Current status
- Working website that runs locally (`npm.cmd install`, then `npm.cmd run demo` or `npm.cmd start` on Windows).
- 21 of 21 automated tests pass. They cover job analysis, de-duplication, resume scoring, calendars, trust scoring, source parsing, reminders and the API.
- Demo run: 15 fictional postings became 12 jobs. It merged 2 duplicates (a LinkedIn copy and a staffing-agency repost), filtered out 1 senior role, and flagged 1 scam posting.
- Bugs found and fixed through testing:
  - College Park filter went from 3 jobs to 8 after the radius fix.
  - Resume parser went from 5 of 7 bullets to 7 of 7 on a test PDF.
  - "Staff Accountant" was wrongly treated as senior.
  - The server would not start on Windows.
- **Not yet done:** no real job or event data has been loaded or verified, because the cloud workspace's network blocked all 37 sources.

## Unresolved questions and risks
- Does live ingestion work on a normal connection? Several employer board names in `config/sources.json` are best guesses, marked `"verify": true`.
- Does our resume rubric match the UMD Career Center's guidance? Its point weights are our judgment, not an official rubric.
- The UMD reference data (clubs, offices, employer ties) came from the AI's knowledge and needs checking against TerpLink and umd.edu.
- Cost of JSearch, and SMS registration requirements.

## Next tasks
1. Run `npm.cmd start` and `npm.cmd run sources:check` on a normal connection. Fix or disable failing sources and record how many real jobs load.
2. Get the UMD Career Center's resume guidelines and compare them with our rubric.
3. Check a sample of the clubs and offices in `shared/umd.js` against TerpLink and umd.edu.
4. Decide whether to pay for JSearch, the only legal route to LinkedIn and Indeed listings.

## Lessons that prevent repeat mistakes
- On Windows PowerShell, type `npm.cmd` instead of `npm` (scripts are blocked by default).
- Don't scrape LinkedIn, Indeed, Handshake or Instagram. Use the licensed APIs, deep links and the submission form.
- Never present demo data as real. Keep the "(Demo)" labels and the banner.

## Links to working files
- Code: `terplaunch.zip` (start with `README.md`)
- Source list: `config/sources.json`; UMD reference data: `shared/umd.js`; resume rubric: `shared/resume.js`
- Screenshots: `docs/screenshots/`
- Proposal: [link]; Progress Report recording: [link]
