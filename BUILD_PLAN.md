# TerpLaunch — Build Plan (running list)

**Purpose in a few words:** _Find it. Plan it. Launch._ (decided Dec 3)

One route through UMD, in three modes:

| Mode | Who it's for | What they get |
|---|---|---|
| **Find it** | High schoolers (and transfer students) | Find fields and UMD majors that fit them, plus a plan to get there |
| **Plan it** | Current UMD students | A Dream Job Roadmap from now to graduation |
| **Launch** | Seniors and new grads | Land the job: listings, application kits, offers |

## Where we are (checklist)

**Round 0, Foundations**
- [x] 0.1 Data-source check · [x] 0.2 Name and purpose line · [x] 0.3 Design system, UMD touches, Appearance settings · [review] notebook drop-downs
- [x] 0.4 App shell, shared profile, optional sign-in · [x] 0.5 Guided tour (with animations)
- [~] 0.6 Data layer: [review] programs · [review] courses · [review] grades · [review] careers · [review] AP/IB chart · [review] 4-year plans · [review] requirements as data (12 majors) · [review] pay data (BLS) · [review] outlook data (Projections Central, no key needed; see S5) · [review] refresh schedule
- [~] 0.7 Fields → subfields map ([review] part 1: the map; [review] part 2: where grads work; [review] part 3: major summaries) · [review] 0.8 Jobs, tracker, resume check, campus calendar, clubs moved into the new design

**Pulled ahead (you asked Dec 4):** [review] P3 plan builder: engine + API, page + advisor export · [review] P11 schedule builder (synced with Testudo, PlanetTerp; RateMyProfessors as links)

**Redesign (you asked Dec 4):** [review] D1 new header: section drop-downs, settings menu, About page, rocket logo, rocket loading screen, cursors, holiday looks · [review] D2 one main feature per page, extras in side panels and menus (plus: custom cursor kept over links and buttons) · [review] D3 schedule generator from your constraints (plus: pick professors, credits coming in, schedule previews, unlimited plans, class info, seat alerts) · [review] D4 PlanetTerp only, plus TerpLaunch's own reviews (anonymous, even to moderators)

**Asked Dec 6:** [review] D5 search as you type everywhere, and topic search for events ("accounting or sales") · [review] "N more" text made into real buttons · [review] D6 popular tools in the header and on home, All tools page, About redo

**Round 1, Find it core:** [review] E1 About you · [review] E2 field explorer · [review] E3 major matches · [review] E4 compare majors · [review] E7 first-year plan (Round 1 built Dec 5)

**On the backburner (you asked Dec 5: they cost money):** Twilio texts (email reminders still work), the Anthropic API (AI coach, L2, S2), JSearch job search through RapidAPI, hosting and a domain. Built pieces keep working without them; we come back to these after the free work is done. On Dec 6 you asked for no keys for now: L2 and S2 wait for the Anthropic key, and reminders are email-only (the text option stays hidden until Twilio is set up). On Dec 7 you asked for free versions of L2 and S2: they're built from the site's own data and rules, with no AI and no key.

**Rounds 2–5:** built (see each round below, marked [review]).

**Round 6, Launch (Dec 6):** [review] L1 90-day plan · [review] L2 application kit (free version, Dec 7) · [review] L3 offer comparison · [review] L4 Am I on track?

**Round 7, AI and alerts (Dec 6):** [review] S2 Ask-a-Terp (free version, Dec 7) · [review] S4 milestone reminders by email · [review] S5 career outlook · [review] P5 additions: UMD's own career fairs and clearance times

**Round 8, Polish (Dec 6):** [review] tests for every feature, fresh install, speed, UMD facts and links · skipped as you asked: phones and accessibility · hosting on the backburner

**Your to-dos (only you can do these)**
- [x] Gmail app password (Dec 6): a TerpLaunch Gmail just for the site sends every email (sign-in codes, reminders, seat alerts). It's in `.env` on your computer only.
- [ ] Optional: "Sign in with Google" keys (`docs/SIGN_IN_SETUP.md` part A), made in the same TerpLaunch Gmail account
- [x] BLS free API key (for 0.6g pay): saved on the cloud environment as `BLS_API_KEY` (Dec 5). CareerOneStop stopped taking new sign-ups, so pay comes straight from BLS.
- [ ] Later (backburner): an Anthropic API key for the AI features (Rounds 6–7)

---

Status key: `[ ]` to do · `[~]` in progress · `[review]` built, waiting for your feedback · `[x]` done (you approved it)

How we work: I build one step, show it to you, you give feedback, and we perfect it before moving on. Every step lists the questions I need answered first.

---

## Site map (after the reorganization)

- **Start**: mode picker ("I'm in high school / at UMD / graduating") and the guided tour
- **Find it**
  - About you (E1)
  - Fields → subfields → careers (E2)
  - Major matches (E3)
  - Compare majors (E4)
  - AP/IB credit (E5)
  - What to take next in high school (E6)
  - Your first year at UMD (E7)
  - A week at UMD (E8)
  - Transfer path (E9)
- **Plan it**
  - Dream job (P1)
  - Readiness (P2)
  - Timeline (P3)
  - Course finder (P4)
  - Recruiting calendar (P5)
  - Internship ladder (P6)
  - Compare jobs (P7)
  - Plan B (P8)
  - Projects (P9)
  - Progress (P10)
  - Resume check (moved here)
  - Campus calendar (the old Events page)
  - Clubs & offices (the old Resources page)
- **Launch**
  - Jobs (existing)
  - 90-day search plan (L1)
  - Application kit (L2)
  - Offer compare (L3)
  - Check-in (L4)
  - Tracker (existing)
- **Everywhere**
  - Route map (S1)
  - Ask-a-Terp (S2)
  - Share/export (S3)
  - Reminders (S4)
  - Career outlook (S5)
  - My routes (S6)
  - Guided tour (T)

### Changes so the site makes sense as one thing
- **Home becomes "My Route":** your next three steps, wherever you are. It replaces the jobs-first dashboard, so the site no longer looks like a job board.
- **The "UMD resources" tab is removed.** Clubs and offices now show up inside the step they help with, plus a "Clubs & offices" library under Plan it.
- **Events move under Plan it** as "Campus calendar." Every event links to the roadmap step it helps.
- **Resume check moves to Plan it.** Launch links to it.
- **Added: transfer-student path (E9).** Many UMD students transfer in. Built in Round 4 (see E9 below).
- **Added: advisor-ready export (part of S3).** UMD requires each student to build an advisor-approved four-year plan, so the export is formatted to bring to that meeting.

---

## Data sources (checked Dec 3)

| Source | Used for | Status |
|---|---|---|
| api.umd.io | All 123 UMD majors (with college); every course with description, Gen Ed, prerequisites | Works |
| app.testudo.umd.edu | Current sections and open seats | Works |
| planetterp.com | Course average GPA, professor ratings | Works (student-run, unofficial) |
| www.4yearplans.umd.edu | Official 4-year plan templates per major | Index works; the plans live on each college's site. 0.6f: 11 college sites added to the environment by name; Behavioral and Social Sciences (fellercenter.umd.edu) has a broken certificate chain. |
| registrar.umd.edu | AP/IB credit charts (PDF) | Works |
| academiccatalog.umd.edu | Official major requirements | **Blocked:** the site resets connections from this workspace. It may work from your laptop; otherwise we link to it. |
| www.onetcenter.org | ~900 careers: tasks, skills, education, related careers, major-to-career crosswalk (free, CC BY 4.0) | Works |
| BLS (bls.gov) | Pay | Works with the free key (question Q4). Its outlook pages still turn away automated requests, so outlook comes from Projections Central (below) |
| Greenhouse, TerpLink | Jobs, events | Works |
| The Muse | Jobs | Refuses requests from this workspace (403); may work elsewhere |
| projectionscentral.org | Job outlook: jobs now and in ten years, yearly openings, for the U.S. (BLS Employment Projections) and Maryland (Maryland Department of Labor) | Works, no key (added Dec 6 for S5) |
| careers.umd.edu | UMD's career fair dates, times and places | Works (added Dec 6); copied by hand, `npm run data:fairs` reports changes |
| performance.gov | How long clearance investigations take (Trusted Workforce 2.0 progress report) | Works (added Dec 6) |
| irs.gov, marylandcomptroller.gov, otr.cfo.dc.gov, tax.virginia.gov | Income tax and payroll tax rules for the offer comparison | Works (added Dec 6); copied by hand, checked once a year |
| api.census.gov (ACS table B25031) | Typical rent by number of bedrooms, by county and metro area | Works (added Dec 6); `npm run data:rent` |
| huduser.gov, ssa.gov, dcsa.mil | Fair market rents, the Social Security wage limit, clearance times | **Blocked:** these sites turn away automated requests. We used the Census, IRS Publication 15 and Performance.gov instead |

---

## Round 0 — Foundations

- [x] **0.1 Network access and data-source check.** Done; see the table above.
- [x] **0.2 Identity and purpose line.** Name stays TerpLaunch; purpose line "Find it. Plan it. Launch."; modes renamed Find it / Plan it / Launch.
- [x] **0.3 Design system.** Look approved Dec 3 (version 4 in `docs/design/v4/`). Built into the site code (`public/css/notebook.css`, fonts served by the site itself) with a style guide page at `/styleguide.html`. Screenshots are in `docs/design/styleguide/`. Checked in light, dark, and phone sizes with no errors. Approved Dec 3.
  - **Typed by default:** page titles, card titles, route stop names, sticky-note text, tabs, and buttons (Atkinson Hyperlegible, made for easy reading); small labels, dates, and course codes in a typewriter font (Courier Prime).
  - **Still handwritten, to keep the vibe:** the logo, red-pen notes ("you are here," teacher-style comments, "why this fits you"), and the circled grade.
  - **School objects:** grid paper with a red margin line, index cards with a red header rule, sticky notes with tape, gold-star skill stickers, dashed pencil outlines for missing skills, a highlighter on the one next step, folder tabs for Find it / Plan it / Launch, and the squiggly road map with numbered stops.
  - **Motion rules:** nothing animates when a page loads. Checking a box draws a red-pen check and crosses the task off; cards lift slightly under the pointer; a quick sticky-note loader ("Opening Find it…") shows only when switching sections. The "Motion: Off" setting or the device's reduce-motion setting turns it all off.
- [x] **0.3c UMD touches (decoration only, Dec 3).** A small Maryland-flag sticker next to the logo, and a pen doodle of a diamondback terrapin in the notebook margin (hidden on phones). No official UMD logos or marks, since the site is unofficial.
- [review] **0.3d Drop-downs (your ask, Dec 3).** The browser's plain menus are replaced with notebook ones that follow Appearance (paper or chalkboard, color palette, text size).
  - Opens with a quick unroll (upward when there's no room below); none when Motion is off.
  - The current choice has a red pen check; the hovered or arrowed-to choice is highlighted.
  - Long lists (majors, minors, graduation terms) have a filter box: type "engineering" to see that college, or part of a name. Limited Enrollment majors carry a small note.
  - Keyboard: Enter, Space, or arrows open; arrows, Home/End, Page Up/Down move; Enter picks; Esc closes. Screen readers hear it as a standard combo box. On phones the keyboard doesn't pop up until you tap the filter.
  - The real menu stays underneath, so saving works exactly as before. Screenshots: `docs/design/dropdown/`.
- [x] **0.3b Appearance settings.** Built (`public/js/appearance-boot.js`, `public/js/ui/appearance.js`); the theme is set before the page draws, so it never flashes the wrong one. List approved Dec 3, no additions. First-time visitors get **Match system** (chalkboard if their device is in dark mode). Opened from an "Appearance" button in the header; changes apply instantly; saved on the device, and synced when signed in.
  - Paper: grid / lined / dots / plain
  - Theme: paper (light) / chalkboard (dark) / match device (default)
  - Handwriting: more / some (default) / none
  - Colors for tabs and sticky notes: classic / Terps / highlighter
  - Text size: smaller / normal / bigger
  - Tilted cards: on / straight
  - Motion: on / off
  - Reset to default
  - To fix when building: at "bigger" text, the circled grade can overlap its card's label.
- [x] **0.4 App shell**, split into three parts:
  - [x] **0.4a Site structure.** Built, tested, and approved Dec 3 (screenshots in `docs/design/shell/`).
    - Find it / Plan it / Launch tabs with real page addresses (/find, /plan, /launch), so the browser's back button works.
    - The sticky-note loader shows only when switching sections.
    - A first-visit "Where are you right now?" picker that sends people to the right section.
    - A "My Route" home page and section pages listing every planned feature with its round.
    - The jobs, resume, events, and tracker pages stayed in the old design until 0.8 (Dec 5), which moved them in.
  - [x] **0.4b Shared profile.** One "My Route" profile used by all three sections (stage, school, majors, interests, cities, eligibility, saved routes), with export and import.
    - After picking where you are: one quick question for high schoolers (grade), two for UMD students and grads (major, graduation). Both skippable.
    - New **Me** page (header button): about you, school, goals, optional eligibility. Saves as you go. Download your profile, load it in another browser, or erase everything.
    - "About you" card on My route with an Edit link.
    - The jobs board and resume check (older pages) read and write the same profile.
    - On phones, the long interest and city lists show the first few plus anything you picked, with "Show all".
    - Screenshots: `docs/design/profile/`. Saved routes get added when Plan it's road map is built (Round 2).
  - [x] **0.4c Optional sign-in.** "Sign in with Google" or an emailed 6-digit code. Syncs the profile, appearance settings, and routes across devices, and carries a high schooler's plan into college. Needs your one-time free setup for each method (walkthrough provided).
    - Header button reads **Sign in**, then **Account** once signed in. The Me page has an Account card: sign out, or delete the account.
    - Email codes: 6 digits, expire in 10 minutes, 5 tries, one new code every 30 seconds. Until email is set up, the code prints in the PowerShell window.
    - Google: standard redirect sign-in (no Google scripts on our pages). A Google account with the same email joins the same TerpLaunch account.
    - Syncing: the profile and Appearance settings. Right after sign-in the account's copy wins; after that the newest change wins. Routes join when Plan it's road map exists (Round 2).
    - Signing out asks whether to also remove the profile from this browser (for shared or school computers).
    - **Your setup:** `docs/SIGN_IN_SETUP.md` (Google keys + a Gmail app password, both free).
    - Screenshots: `docs/design/signin/`.
- [x] **0.5 Guided tour engine.** Approved Dec 3.
  - Spotlight walkthrough of every section on first visit, skippable, replayable from Help.
  - A short tour on each page the first time you open it.
  - Built so every later feature adds its own tour steps.
  - Look (your pick): a sticky note with a red pen circle and arrow, plus a light dim around the circled item.
  - First visit: a welcome note, 6 tips about the header, then this page's tips (10 total on a section page). Starts after "Where are you right now?", never on that page itself.
  - Each other page (My route, Me, each section) gets its own 3-tip tour the first time it's opened.
  - **Not now / Skip tour / Esc** close it for good; **Help** (new header button and footer link) replays the full tour or this page's, and has a switch to turn first-visit tours off.
  - Steps whose item isn't on screen (for example on a phone) are skipped automatically.
  - Motion (your ask): on the same page the spotlight glides from one item to the next (scrolling along when needed), then the pen circle draws itself, then the note pops up. About 0.9 seconds per step. The first tip opens out from the middle of the screen.
  - With Motion off in Appearance, or "reduce motion" on the device, every step appears at once.
  - Tour wording lives in `public/js/tours.js`; new features add their tips there.
  - Screenshots: `docs/design/tour/`.
- [~] **0.6 Data layer**, split into parts. Every import keeps a dated snapshot in `datasets/` and can be re-run.
  - [review] **0.6a UMD programs.** All 203 undergraduate programs from UMD Admissions' "All programs" page (Dec 3): 104 majors, 104 minors, 8 certificates, 13 pre-professional tracks.
    - Each has its college, Limited Enrollment flag, whether it's offered at the Universities at Shady Grove, UMD's interest areas, link, and UMD's short description.
    - The major menus now list all 104 majors by college, marking Limited Enrollment majors. The minor menu is a real list of minors and certificates.
    - Saved profiles keep their major when its name changed (for example Family Science is now Family Health).
    - Refresh: `npm run data:programs` (opens the page in a headless browser and reads it; about a minute).
    - Programs without a college on UMD's page are grouped under "Other programs" (pre-professional tracks, ROTC, ACES, Individual Studies, Asian American Studies).
    - Not used yet: the interest areas and descriptions; they feed Find it (E2, E3) in Round 1.
  - [review] **0.6b Courses.** UMD's Schedule of Classes from Testudo (the official source; umd.io doesn't have Spring 2027 sections yet).
    - Spring 2027 test import: 4,583 courses and 7,568 sections in 206 departments, about 5 minutes.
    - Each course: title, credits, Gen Ed codes, grading, every requirement line (prerequisite, corequisite, restriction, credit-only, cross-listed…), the course codes its prerequisites name, and the description. Each section: instructors, total and open seats, waitlist, in person / blended / online, and meeting times and rooms (or notes like "Class time/details on ELMS").
    - What a course unlocks (later courses that list it as a prerequisite), for the prerequisite chains in P4.
    - Search: by code, title or description (title matches first), department, Gen Ed, level, and open seats only. Graduate courses are hidden unless asked for.
    - Stays fresh on its own: imported about 15 seconds after TerpLaunch starts, open seats refreshed daily, the term re-imported weekly (which also picks up a new term when Testudo switches).
    - About 1 in 5 courses has no description on Testudo (mostly special-topics and research courses). Those show the title and requirements only.
  - [review] **0.6c Grades.** From PlanetTerp (student-run, unofficial; always labeled that way, with a link).
    - Average GPA for every course and the average review rating for every professor: 25,759 courses and 14,274 professors. 82% of this term's undergraduate courses have a GPA; 94% of this term's instructors are on PlanetTerp.
    - Grade breakdown per course (A rate, W rate, GPA, letter counts) for the last 4 years, overall and per professor, most recent first. Fetched the first time someone opens that course, then kept 30 days, so we don't load a student-run site with thousands of requests. If PlanetTerp is down, the last copy is shown.
    - Refreshed monthly on its own (about 8 minutes in the background).
  - [review] **0.6d Careers.** 1,016 jobs from O*NET 31.0 (U.S. Department of Labor, CC BY 4.0): what each job involves, top skills and knowledge, typical education, interests, in-demand software, other job titles, related jobs.
    - Each UMD major has its federal program code (CIP) in `datasets/umd/major-cip.json`, picked by hand and checked against the codes UMD reports. O*NET's crosswalk turns that into jobs: 103 of 104 majors link to at least one (Individual Studies has no fixed code).
    - UMD's own numbers from College Scorecard: bachelor's graduates and median pay 1 and 4 years after graduating, per field (e.g. Computer Science: 956 grads, $104,712 after 1 year, $137,931 after 4). Scorecard groups by field family, so some majors share numbers (the page will say so); 9 majors have no numbers (new programs: AI, Social Data Science, Mechatronics, Global & Foreign Policy; Bioengineering, Information Systems, Landscape Architecture and PPE, which UMD reports under a code we can't pin down; and Individual Studies).
    - Weak spot: for many humanities majors the official crosswalk lists only "teach it in college" (Philosophy, English, Kinesiology get 1 to 3 jobs). 0.7 should add a sourced "where grads actually work" view (Census data on field of degree and occupation) instead of guessing.
    - Review in 0.7: a few program codes are judgment calls (Bioengineering, Information Systems, Technology & Information Design, Human Development, Global & Foreign Policy).
    - `npm run data:careers` (about 30 seconds). API: `/api/careers?q=`, `/api/careers/:code`, `/api/majors/:id/careers`.
  - [review] **0.6e AP/IB credit chart** from the registrar's official charts: 43 AP exams (May 2023 to May 2026) and 52 IB exams (November 2023 to May 2026), each score's credits, UMD courses and General Education credit, in the chart's own wording.
    - The charts are PDFs with merged cells, so I copied them by hand (`shared/data/exam-credit.js`). A test checks all 92 AP rows line by line against the PDF's text, and every IB exam and course code; it caught nothing wrong, but it would.
    - Built-in rules: Calculus AB/BC counts once, the 60-credit cap, and a warning when two exams give the same UMD course. Older charts (2018 to 2022) are linked, not copied.
    - `npm run data:credit` checks whether the registrar posted a new or edited chart and says what changed (charts for May 2027 exams should appear in 2027).
  - [review] **0.6f 4-year plan links.** UMD's hub (4yearplans.umd.edu) only links to each college's page, and each college lists plans its own way, so the importer reads all 12 college pages in a headless browser and matches every plan link to its major.
    - 101 of 104 majors link straight to their official plan files, labeled by degree, track or start term (e.g. Economics: B.A. and B.S.; Animal Science: "Science/Pre-professional · Entered Fall 2024 and later"; Accounting: CPA and Advisory tracks). Superseded plans the Smith School keeps on its page are left out. Science majors link to their department's plan page, which is how that college does it. No plan posted yet: AI, Fermentation Science, Individual Studies.
    - Every major also gets its college's 4-year plan page.
    - Behavioral and Social Sciences: its site (fellercenter.umd.edu) sends its security certificate without the "intermediate" certificate that proves it's genuine. Desktop browsers fetch that piece on their own; our importer now does the same (the public InCommon certificate is saved in `datasets/certs/`), and the certificate is still fully checked.
    - `npm run data:plans` (about a minute). It lists any major with no plan found and any plan link it couldn't place.
  - [review] **0.6i Requirements and sample plans as data** (for the plan builder, P3). First 5 majors: Computer Science (General Track), Psychology (B.A. and B.S.), Finance, Biological Sciences (General Biology), Mechanical Engineering.
    - Copied by hand from each department's own pages and PDFs (links saved with each major), into `shared/data/requirements/`: required courses, "pick N from this list" groups (themes, CS areas, Biology categories, finance electives), labs, Gen Ed, credit rules, gateway deadlines, and the department's semester-by-semester sample plan.
    - A plan checker (`shared/requirements.js`) that works in the browser and on the server. It checks every requirement group, all of UMD's Gen Ed (including which courses can double count), credit rules (120 total, upper-level credits, 3 PSYC courses per semester, 2 labs per semester, 17-credit CMNS limit), and the 45/75-credit gateway deadlines. Each line is "done", "planned (course still to pick)", or "missing".
    - Course facts for every course these majors name (title, credits, Gen Ed, prerequisites, terms offered) from our Testudo copy of Fall 2026 and Spring 2027: `npm run data:requirements`. It also flags any course code that doesn't exist.
    - 13 codes the sources list aren't in Testudo or PlanetTerp at all (12 on Psychology's 2022 B.S. list, plus COMM100 on Finance's sheet). They're kept as written and marked "unverified".
    - Tests: each department's own sample plan passes its checklist and adds up to the department's total (CS 120, PSYC 120, FIN 120, BSCI 121, ME 124); broken plans get caught (only 2 CS areas, a STAT course without the MATH141 prerequisite, CMSC131 too late, Theme II missing, 4 PSYC courses in a semester, B.S. without a lab, two ECON electives, 3 labs in a semester, too few Biology area credits, no Academic Writing).
    - Dec 7: the Smith School's other seven majors (Accounting with both tracks, Information Systems, International Business, Management, Marketing, Operations Management & Business Analytics, Supply Chain Management), from Smith's curriculum checklists and four-year plans. Each passes its own sample plan at 120 credits. Codes Smith lists that aren't in Testudo are marked unverified (BMGT357, 373, 374, 424, 455, 469, ARAB304, GERS301).
    - Fixes found on the way: a line with choices ("BMGT485 or INST453", "BMGT321 or BMGT428 topics") counts once, in both the checker and the builder; the builder keeps Smith's 45 BMGT credits; and a Scholarship in Practice Gen Ed slot is never filled from the major's own subject (each major now names its `subjects`).
    - Next: the remaining majors, college by college.
  - [~] **0.6g Pay and outlook.** CareerOneStop no longer accepts sign-ups (Dec 5), so pay comes straight from its source, the U.S. Bureau of Labor Statistics (OEWS survey, public domain).
    - Built: `npm run data:pay` (BLS's data service; your free key), pay on every career in the API, and "Typical pay" under the dream job on the four-year plan: U.S. middle pay with the lowest-10% and top-10% range, plus Maryland, DC-area and Baltimore middle pay, with BLS's own notes (for example, jobs paid by the hour).
    - Imported Dec 5 (BLS May 2025 survey): pay for 818 of the 867 job codes behind our 1,016 careers; 716 have a Maryland figure and 692 a DC-area one. The other 49 codes BLS doesn't publish separately (it groups them or holds the estimate back), so no pay is shown for them. Checked: software developers match BLS ($135,980 U.S., $138,680 Maryland, $154,930 DC area), and the low-to-high pay range is in order for all 813 jobs that have it.
    - Still to find: job outlook (10-year growth, openings). BLS's projections live on its website, which blocks automated downloads; O*NET's web service is the next thing to check.
  - [review] **0.6h Refresh schedule.** What refreshes itself: open seats every 3 hours, the semester's classes weekly (and a new semester as soon as Testudo shows it), PlanetTerp and registrar dates monthly, and now a monthly read-only check of the registrar's AP/IB charts. What's rebuilt by hand once a year, because a new version can change what the site says: majors (catalog), four-year plan links, degree requirements, careers and graduate earnings, and pay (BLS publishes each spring).
    - The admin page has a "Data freshness" card: each kind of data, when it was last updated, how often, and Fresh / Due soon / Due, with the exact step when something's due. `npm run data:status` prints the same list, and the server log says once a day when a yearly item is due.
    - Pay is "due" by BLS's calendar, not just age: from June, last May's survey should be out.
- [~] **0.7 Fields → subfields map for all majors.** Plain-English write-ups for every field, subfield, and major: what you study, what people do, related careers. I draft; you or a reviewer check the UMD-specific parts.
  - [review] **Part 1: the map** (`shared/data/fields.js`). 16 fields and 45 subfields, each with a short "what you study" and "what people do" (general descriptions, marked as a draft). All 104 UMD majors placed, each exactly once; 4 to 6 typical careers per subfield, all real O*NET jobs with BLS pay. API: `/api/fields`, `/api/fields/:id`. **To review: [docs/FIELDS.md](docs/FIELDS.md)** (regenerate with `npm run docs:fields`). Tests check no major is missing or doubled and every career exists.
  - [review] **Part 2: where grads actually work.** Built: each of the 104 majors matched by hand to one of the Census's 175 college majors (`datasets/umd/major-fod.json`: 58 same subject, 29 in a broader Census group, 17 judgment calls to review), and `npm run data:grads`, which counts the jobs of working 25 to 64 year olds by college major from the American Community Survey (2020-2024), leaving out groups too small to trust. Imported Dec 5: 76 Census fields from 2020-2024 survey data; only Data Science (a new Census category, 102 people in the sample) was too small to show. Spot checks: Computer Science grads most often work as software developers (31%); English, History and Philosophy grads most often teach or practice law. In the API as `whereGradsWork` on `/api/majors/:id/careers`; shown on the site with the Find it pages (E2, E3).
  - [review] **Part 3:** a plain-English summary per major, next to UMD’s own description. Draft in `shared/data/major-summaries.js` (one or two sentences each, checked against UMD’s description, no UMD requirement or admission claims); in the API (`/api/fields`, `/api/majors/:id/careers`) and in `docs/FIELDS.md` for review.
- [review] **0.8 Move existing features into the new structure** (Dec 5). Every page now uses the notebook look; the old design is gone, and old links (`classic.html#/jobs` and so on) open the new page.
  - **Launch → Jobs** (`/launch/jobs`): search, sort, and the list, best fit first. Filters (places, kind of job, remote, how sure we are it's open, UMD ties, clearance, pay listed, posted within) open in a side panel. **More** has "Check a job I found", "Add a job by link", and pre-filled searches on Handshake, LinkedIn, Indeed and others. The match score is circled in red pen; skills you have are gold stars, missing ones dashed.
  - **One job** (`/launch/jobs/:id`): the job, what it asks for, requirements, ways to close the gap at UMD, and the full posting, with a "Before you apply" sticky note. Apply, Save, Deadline reminder; "Is it real and still open?", "Look it up elsewhere" and "Similar jobs" open in side panels from More.
  - **Launch → Application tracker** (`/launch/tracker`): Saved → Applied → Interviewing → Offer → Closed. Your text and email reminders open in a side panel.
  - **Plan it → Resume check** (`/plan/resume`): still read and scored in your browser. The score is circled in red pen with "Fix these first" on a sticky note, then the part-by-part score, bullet rewrites, and skills. "Jobs that fit it", "Build skills at UMD" (clubs, offices, events) and the optional AI coach open in side panels.
  - **Plan it → Campus calendar** (`/plan/calendar`, the old Events page) and **Clubs & offices** (`/plan/clubs`, the old Resources page). Submitting an event is in the calendar's More menu; campus offices and skill ideas are side panels on the clubs page.
  - The profile questions the old pages asked in a pop-up now come from the Me page. Saved jobs, resume results, and verified reminder contacts carried over (same storage).
  - First-visit tours added for the jobs board, tracker, resume check and calendar. Screenshots: `docs/design/launch/`.

## Round 1 — Find it core
- [review] **E1 About you** (Dec 5): this-or-that interest game, high school classes (AP/IB/dual enrollment), favorite subjects, values. Page `/find/about-you`.
    - 16 this-or-that pairs (with "both" and "neither"), up to 4 favorite subjects, AP/IB classes and college classes, up to 3 things that matter. Answers save to the profile as you go (`profile.find`), so they sync when signed in.
    - Each answer points at one or two fields (`shared/data/about-you.js`, a **draft** of judgment calls waiting for your review). `shared/aboutYou.js` ranks the fields: the game counts most and is scored as a share of how often each field came up, so no field wins just by appearing more. Pay, a steady job and a flexible schedule don't push any field; E3 uses them with pay data.
    - Results: the 3 best-fit fields with the reasons ("You'd rather build an app…", "AP Computer Science A"), what you'd study, what people do, and the subfields with their UMD majors. Every field, ranked, is in a side panel.
    - AP/IB and college classes also fill the four-year plan's "credits coming in" if it's still empty.
    - Find it page, home (high school route) and the Find it menu now open the game. First-visit tour added. Screenshots: `docs/design/find/`.
- [review] **E2 Field explorer** (Dec 5): clickable fields → subfields → careers, with day-to-day work and DC-area employers. Pages `/find/fields` and `/find/fields/:id`.
    - The map: every field as a card, best fits first once you've played About you. A field page: pick a subfield, see its UMD majors (with summaries and Limited Enrollment marked) and its careers (typical pay, usual education).
    - A career opens in a side panel: what the job is and "a typical day" (O*NET tasks), skills and tools, pay in the U.S., Maryland and the DC area (BLS), how many people do it in the DC area and around Baltimore (BLS), and **hiring near campus**: real listings on our jobs board within 50 miles whose titles match the career (`shared/careerTitles.js`, using O*NET's own job titles), grouped by employer, with each employer's UMD tie when we have one. "Search the jobs board" opens the jobs board with that search (`/launch/jobs?q=`).
    - A major opens in a side panel: summary, the department's page, where graduates work (Census), and UMD graduates' earnings (College Scorecard).
    - "DC-area employers" comes only from real listings and BLS counts; we don't list employers we can't back up. About you results now link to each field's page.
    - I couldn't open UMD's Limited Enrollment page to link it (the fetch was blocked), so the panel explains it in general terms and links the department's own page.
    - Tours added. Screenshots: `docs/design/find/fields-*.png`.
- [review] **E3 Major matches** (Dec 5): ranked UMD majors with "why" reasons; flags Limited Enrollment Programs. Page `/find/majors`.
    - Ranking (`shared/majorMatch.js`): the major's field fit from About you counts most (65%), then UMD Admissions' own interest tags for the major matched to your favorite subjects and values (25%). Pay (10%) only counts if you picked "Earning a high salary", using UMD graduates' earnings a year out in the major's field (College Scorecard, `GET /api/majors/facts`, 62 majors). AP/IB scores nudge a major up only when they could count for a course its requirements name (the majors with requirements as data).
    - Every major shows its reasons ("It's in Computing and Data…", "UMD lists it under “Data & Analysis”…", the Scorecard number, the AP courses). Majors that match none of your answers aren't ranked; the page says how many and points to the fields map.
    - Limited Enrollment majors are marked, with a note to keep a second choice in mind. Filters (hide Limited Enrollment, by college) are in a side panel. "More about it" opens the same major panel as the field explorer (now shared: `public/js/ui/careerPanels.js`).
    - The subject/value → interest-tag links (`shared/data/about-you.js`) are a **draft** for your review, like the rest of About you.
    - Find it page, home (after About you) and About you's results now lead here. Tour added. Screenshots: `docs/design/find/majors-*.png`.
- [review] **E4 Compare majors** (Dec 5): side-by-side math load, sample courses, first jobs, overlap. Page `/find/compare`, API `GET /api/majors/compare?ids=a,b,c`.
    - Pick 2 or 3 majors (any major, or your top matches; "+ Compare" on Majors that fit you adds them). Kept in this browser (`tl.compare`).
    - Rows: in a sentence, field, **math load** (our rough Heavy/Medium/Light label from how many math and statistics courses every student takes, with the list), **sample required classes**, gateway courses for Limited Enrollment majors, earnings 1 and 4 years after UMD (Scorecard), where graduates work (Census), and careers (O*NET, most common first by BLS employment; catch-all "All Other" groups last).
    - "First jobs": we don't have first-job data, so the closest real numbers stand in: earnings a year after graduating and the jobs graduates hold.
    - **Math load and sample classes only exist for the majors with requirements as data.** Other majors say "We don't have this major's requirements as data yet" and link the department's own 4-year plan. Adding more majors' requirements (0.6g) fills these in.
    - What they share, for each pair: fields, UMD interest tags, careers in common, and classes that count for both (only when both majors have requirement data).
    - Table scrolls sideways inside itself on phones (the page doesn't). Tour added. Screenshots: `docs/design/find/compare-*.png`.
- [review] **E7 First-year plan** (Dec 5): first two semesters plus programs to apply to (Honors, Scholars, FIRE, Gemstone…), and a four-year outline linked to the official template. Page `/find/first-year`.
    - Pick a major (starts from your profile's major, your four-year plan, your compare list, or your top match). For the majors with requirements as data, the first two semesters come from the plan builder (the department's sample plan), with the AP/IB and college credit from About you. "See all four years" opens the four-year plan for that major (and says so if it would switch a plan you already have). Every other major says we don't have its requirements yet and links the department's own plan.
    - Programs worth applying to (`shared/data/first-year-programs.js`, read from each program's own umd.edu pages on Dec 5): Honors College and its living-learning programs (Gemstone, Integrated Life Sciences, Design Cultures & Creativity, Honors Humanities, ACES, Global Challenges, Interdisciplinary Business Honors), College Park Scholars, FIRE, Carillon, CIVICUS, and the engineering programs. Each has what it is, how to get in (including the self-nomination and short-application routes), and source links. Programs matching your fields come first (our judgment, `fits`).
    - Notes with sources: you can be in only one special first-year program (FIRE's page), and the housing agreement deadline (Residence Life). We give steps, not exact dates where UMD's pages disagree, and say to check this year's dates.
    - Sources: [Honors first-year admissions](https://honors.umd.edu/prospective-students/admissions-process/first-year/), [Honors FAQs](https://honors.umd.edu/faqs/), [Gemstone FAQ](https://gemstone.umd.edu/admissions/faq), [ILS admissions](https://www.ils.umd.edu/admissions), [DCC admissions](https://dcc.umd.edu/about/admissions/), [Scholars invited students](https://scholars-d8.umd.edu/scholars/invited-students), [FIRE join](https://www.fire.umd.edu/join-info), [Carillon FAQ](https://carillon.umd.edu/invited-students/frequently-asked-questions), [CIVICUS FAQs](https://civicus.umd.edu/about-us/faqs), [ResLife new students](https://reslife.umd.edu/terp-housing/apply/new-students).
    - Tour added. Screenshots: `docs/design/find/first-year-*.png`.

## Round 2 — Plan it core
- [review] **P1 Pick a dream job** (Dec 5). Page: **Plan it → Pick a dream job** (`/plan/dream-job`).
  - Two ways to pick: search all 1,016 O*NET career titles, or search real listings on our jobs board (every level, internships included).
  - A real listing is matched to O*NET careers only by the words in its title, using O*NET's own names for each job (`careersForTitle` in `server/data/careers.js`, API `GET /api/careers/for-title?title=`). Most specific match first; "All Other" groups last. When no title matches, it says so plainly and offers a career-title search instead of guessing. The listing's skills are kept with the pick (for the readiness check, P2).
  - Ideas before you type: the most common jobs for your major (BLS employment, now also the order everywhere a major's careers are listed) and for your top field in About you.
  - Your dream job card: what it is (O*NET), typical pay in the U.S. and around DC (BLS, May 2025), the education most people have, how many people do it around DC, listings near campus, skills, knowledge and tools, and the UMD majors that lead to it. "A typical day, and similar jobs" opens the career side panel, which now has "Make this my dream job". More menu: search the jobs board, O*NET's page, clear it, sources.
  - Saved in the profile (`goals.dream`, so it syncs when signed in) and shared both ways with the four-year plan's dream job. Home and the Plan it page now start from it.
  - Known limit: our O*NET copy keeps up to 8 other names per job (the ones My Next Move shows), so common listing titles like "Data Analyst" or "Cybersecurity Analyst" don't match exactly. Adding O*NET's full alternate-titles file would fix that; not done yet.
  - Tour added. Screenshots: `docs/design/plan/dream-job-*.png`.
- [review] **P2 How ready am I?** (Dec 6). Page: **Plan it → How ready am I?** (`/plan/readiness`).
  - One score: the share of your dream job's skills you have, weighted by how much employers ask for each. Levels: Getting started (under 40%), On the way (40 to 69%), Ready to apply (70% and up). It says plainly that it counts skills only, not experience, projects or GPA.
  - The skills come only from real sources (`GET /api/careers/:code/skills`, weights in `shared/readiness.js`): every listing on our jobs board whose title matches the career (share that ask for it, extra for "required"), the listing you picked when you chose your dream job (extra), and O*NET's in-demand tools for the job. Top 15. Professional skills like communication are left out of the score; O*NET's general skills are shown under the chart as "also important, not scored".
  - The skill-gap chart: one ranked bar per skill, longest first. Skills you have are solid green with "✓ On your resume" or "✓ You said so"; missing ones are grey stripes with the word "Missing" (never color alone). Each row says why it's there ("asked in 3 of 4 listings (required in 2) · an in-demand tool (O*NET)").
  - Your skills: from your resume check automatically, plus boxes you tick yourself (saved in this browser, `tl.mySkills`). With no resume checked, it says so and links to the resume check.
  - Side panel: "Close the gap at UMD" (clubs and project ideas for your top missing skills) and a link to the four-year plan. More menu: how the score works, change dream job, check resume, clear ticks.
  - Links in from the dream job card, home and the tools list. Tour added. Screenshots: `docs/design/plan/readiness-*.png`.
  - Known limit: with few listings on the board for a job, the weights lean on O*NET; the page says which sources it used.
- [~] **P3 Personalized 4-year plan builder** (asked for Dec 4). Starts from UMD's official plan for your major, then fills the open slots (electives, Gen Ed, "choose one of" groups) with courses that fit your interests and dream job. It uses your AP/IB credit, adds a minor if you have one, checks prerequisites and when courses are usually offered, keeps semesters at 12 to 17 credits, and shows a live checklist proving every requirement is covered. You can swap any course; the checklist updates. Advisor-ready export (UMD requires an advisor-approved plan in your first semester).
  - [x] Engine (Dec 4), `shared/planBuilder.js`. It fills each semester of the department's sample plan in order:
    - required courses first, then "choose from" requirements, Gen Eds, and free electives.
    - It only suggests a course when it's offered that season (Fall 2026 and Spring 2027 schedules), its prerequisites come earlier in the plan (read from Testudo's text), and the major allows it (no more than 3 PSYC courses or 2 labs a semester).
    - It skips Honors and Scholars courses, internship or independent-study credit, and both codes of a cross-listed class.
    - Every pick says why ("your interest in machine learning", "opens up CMSC422", "Excel (used by Financial Analysts)") and lists up to 5 alternatives.
    - AP/IB credit removes the course and makes that semester lighter (never below 12 credits) instead of adding filler.
    - The plan checker runs on the finished plan, so the checklist is always the real one.
  - [x] API: `GET /api/requirements`, `POST /api/plans/build`, `POST /api/plans/check`. It uses every undergraduate course in the database, or the saved snapshot on a fresh copy.
  - [review] Page (Dec 4): **Plan it → Four-year plan** (`/plan/four-year`).
    - Setup card: major (the 5 we have so far; picks up your major from Me), B.A./B.S. when there's a choice, interests (type your own or tap an idea), dream job (search all 1,016 O*NET jobs, or tap a common one for your major), AP and IB scores (from UMD's official charts).
    - The plan: one notebook card per semester. Highlighted codes are our suggestions, with a red-pen reason ("your interest in music"). Open picks and AP-freed spots are marked.
    - Click any class to see why it's there, what it counts for, its prerequisites, and a Testudo link. Swap it for one of the alternatives or any course code. The whole plan re-checks and refills around your pick. "Undo all my swaps" puts it back.
    - Requirement checklist beside the plan: major requirements, deadlines (by 45 credits...), Gen Eds and rules, ticked in red pen, with dashed boxes for open picks and red X's for anything to fix.
    - For your advisor: a print layout (4 letter pages: the plan, the checklist, signature lines, sources and the "unofficial" note), a spreadsheet (.csv), and copy-as-text.
    - Your answers save in this browser. A short tour runs the first time.
- [review] **P11 Semester schedule builder** (asked for Dec 4; "synced with Testudo, PlanetTerp and RateMyProfessors"). Page: Plan it → Semester schedule (`/plan/schedule`).
  - Add classes by code or title, or from any semester of your four-year plan ("Make this semester's schedule →" on each semester card). Up to 12 classes, in Plan A, B and C tabs for registration day.
  - Every section with its times, rooms, in person / blended / online, and open seats or waitlist. Click one to put it on the week calendar; hover to preview where it lands. "Skip" leaves a section out. Overlaps are striped in red pen and named above the calendar.
  - Synced data:
    - **Testudo:** sections and seats from our copy (whole term every 3 hours), plus a direct check of just your classes each time you open the page and with "Check seats now" (kept 4 minutes per class, so clicks don't flood Testudo). If a section you picked fills up, it tells you.
    - **PlanetTerp:** each professor's rating and the average grade they gave in that class (last 4 years), plus the class's average GPA.
    - **RateMyProfessors:** removed in D4 (PlanetTerp only, plus TerpLaunch's own reviews).
    - **Registrar:** first and last day of classes, breaks, finals and drop/withdraw deadlines (monthly), shown as "Key dates" and used for the calendar file.
  - "Make schedules for me": days off, start no earlier than / done by, in person / blended / online, open seats only, and "best first" (a good mix, fewest early mornings, least time between classes, fewest days, highest average GPA, most open seats). It tries every combination with no time conflicts (sections at identical times count once, and the others are listed as "also fine") and stops at a safe limit on huge searches. Sections you chose stay put.
  - Export: section numbers to type into Testudo (copy), a calendar file (.ics) that repeats each class weekly and skips breaks, and a print layout of the week.
  - Our own notebook design: graph-paper week, highlighter blocks, sticky note for registration.
- [review] **P4 Course finder** (Dec 6). Page: **Plan it → Course finder** (`/plan/courses`).
  - Starts from the skills you're missing for your dream job (from How ready am I?), or your resume check's gaps, or popular skills. Each skill button shows how many UMD classes teach it this term; ones with classes come first and the top three start picked. Type any skill or topic too (results update as you type; same topic search as the calendar).
  - A class is listed for a skill only when its own title or description names it, using the jobs board's skill reader (`server/data/courseFinder.js`, API `GET /api/courses/finder`), and we quote the sentence. Two job-posting words were too loose for course descriptions, so courses need a stricter phrase for them: Agile ("sprint triathlon") and Financial Modeling ("tree valuation"). Skills no class names (AWS, Docker, C# this term) are said plainly, with clubs and projects as the way to learn them.
  - Each class: credits, level, Gen Ed, open seats, prerequisites in UMD's words plus the longest chain before it ("at least 3 semesters of them first: BMGT220 → BMGT340 → BMGT343"), any major restriction, and PlanetTerp's average GPA when loaded. Versions with the same title (BMGT220 and BMGT220L) are one row. "Add to my schedule" puts it in the open plan of the schedule builder.
  - Ranking: the skill in the title, open seats, fewer prerequisites, a level that fits your year, not major-only, not a one-off special topic. Filters: open seats only, open to any major, level.
  - How ready am I? now links here. Tour added. Tests: `test/coursefinder.test.js`. Screenshots: `docs/design/plan/courses-*.png` (Spring 2027 schedule).
  - Known limit: only the latest term in the database is searched (Spring 2027 here), and average GPA needs `npm run data:grades`.
- [review] **P10 This week: checklist and progress** (Dec 6). Page: **Plan it → This week** (`/plan/week`).
  - One checklist for the next 7 days, built only from things we already have, and each item says where it came from (`shared/week.js`):
    - **UMD dates** from the registrar's calendar (new API `GET /api/dates?from=&to=`): registration (early and general merged into one "Register for Spring 2027 classes" to-do), drop and refund deadlines, last day of classes, reading day, finals, breaks. Only if you told us you're at UMD; "apply for graduation" only for seniors.
    - **Jobs you saved**: deadlines in the next three weeks, one grouped "Apply to the jobs you saved" for the rest, a follow-up nudge 14 days after you apply, and interview prep.
    - **Campus events** in the next 7 days tagged career, networking, workshop or hackathon (top three; ones that match your dream job or major win).
    - **Next steps that fit you** (up to four): add your graduation date, pick a dream job, make your schedule while registration is open, check or fix your resume, start on your top missing skill (with how many UMD classes teach it), the internships open to freshmen and sophomores, your four-year plan.
    - **Your own to-dos**, with an optional date.
  - Tick things off; they move to "Done". Items 8 to 21 days out show under "Coming up".
  - Side panel "Your progress": how much of this week is done, your readiness score and how it changed (How ready am I? now saves your score once a day), applications by stage, resume score.
  - Ticks, to-dos and the score history stay in this browser (`tl.week`, `tl.readinessLog`). The jobs board now understands `?who=first` / `?who=now` links.
  - Tour added. Tests: `test/week.test.js`. Screenshots: `docs/design/plan/week-*.png` (demo data).

## Redesign (asked Dec 4)
- [review] **D1 Header and look.**
  - The header is its own band, set off by an ink line and a red line. Rocket logo with a turtle at the window (also the browser-tab icon).
  - Find it, Plan it, Launch and About are folder tabs that unfold a menu card (paper-fold animation, items slide in). Each section menu lists the tools that work now, plus a one-line "coming soon".
  - One Settings button holds Me, Appearance, Help and tours, and Sign in.
  - About page: what TerpLaunch is and where every piece of data comes from.
  - Loading screen: the rocket shakes, lifts off its pad and leaves a red pencil trail. It plays on the first visit of a session and when you switch sections. With motion off it's skipped.
  - Cursor (Appearance → Cursor): pencil by default; pen, highlighter, crayon, rocket, candy cane, or normal. Text boxes keep the text cursor.
  - Holiday looks (Appearance → Holiday looks): on by themselves around Christmas (Dec 1–26), New Year, Valentine's, St. Patrick's, July 4th, Halloween and Thanksgiving week. Each changes the tab colors and hangs lights under the header; Christmas adds snow and a Santa hat on the rocket, New Year adds confetti. Pick one to keep it, or turn them off.
- [review] **D2 One main feature per page.** Each page leads with its main thing; extras move behind buttons, side panels and menus.
  - New pieces: a side panel that slides in from the right (on wide screens the page moves over so you can still use it) and small drop-down menus on page buttons.
  - My route: one "Your next step" card with one button, an "After that" note, and "What you told us" in a side panel.
  - Find it / Plan it / Launch: one main card each (Plan it: your four-year plan, then your schedule; Launch: the jobs board). "What's coming" opens in a side panel; every working tool is in the header menus.
  - Four-year plan: the plan is the page. Before you have one, the setup form is. After that, your answers sit in a one-line summary with "Change my answers" (side panel), the checklist opens from the verdict note, and spreadsheet and copy go under "More ways to save". The printout still has the checklist and signature lines.
  - Schedule: the week calendar is the page. Your classes are chips above it; click a chip or a class on the calendar to pick its section in a side panel (hover to preview). "Make schedules for me", "Ready to register" and "More" (seats, key dates, calendar file, print) each open their own panel or menu.
  - Cursor fix: links, buttons and menus kept switching to the browser's hand. Each cursor now has a clickable version (same tool with tap marks).
- [review] **D3 Schedule generator from constraints.** Tell it credits, must-take classes, Gen Eds still needed, interests, days and times; it picks the classes and the sections.
  - Schedule maker has two modes. "Arrange my classes" finds the best sections for your classes. "Fill my semester" also picks classes: a credit goal, Gen Eds you need, interests, class level, and whether to skip classes with prerequisites. Only classes with open seats, and never a time conflict.
  - Professors you want: one choice per class, with PlanetTerp rating and GPA. Sort: best-rated professors.
  - Results show as small week previews; click one to see it on the calendar. "Use this schedule" adds suggested classes.
  - Unlimited plans per semester: + new, copy, rename, delete. Old empty Plans B and C are cleaned up once.
  - Clicking a class shows "About this class": description, Gen Eds, prerequisites and restrictions, grading. Suggested classes have the same, inside the maker.
  - Seat alerts: "Alert me" on a full section. Verify an email or phone once (same as reminders), and we check Testudo every 10 minutes and send one message when a seat opens. More → Seat alerts lists and turns them off.
  - Fixed: the More menu closed itself after you left the page and came back. Drop-down menus are now plain options (no checklist circles). Pop-up boxes have proper padding.
  - Four-year plan: "College classes from high school (dual enrollment)" next to AP/IB, and "You're coming in with N credits" (AP/IB + college classes; which are specific UMD courses and which are elective credit). Elective credit now counts toward the 120 and can make semesters lighter. Links to UMD's Transfer Course Database and transfer rules.
- [review] **D4 Reviews.** PlanetTerp only for outside ratings. Students can write reviews of professors and classes on TerpLaunch (sign-in, limits, report button, removal). Anonymous (you asked Dec 5): moderators see a writer code, not an email; the database keeps a keyed code instead of the account; reviews that sign the writer's name are refused.
  - RateMyProfessors links are gone everywhere. PlanetTerp ratings and GPAs stay.
  - "Student reviews" on each class (schedule side panel and four-year class details), and "Reviews" next to each professor with their count and average. Filter a class's reviews by professor.
  - A review: professor (optional, from the ones Testudo or PlanetTerp lists), semester taken, 1–5 stars, difficulty 1–5, grade (optional), and what someone should know. Guidelines shown, and you tick that you took the class and follow them.
  - Limits: signed in to write; one per class + professor per person (posting again edits it); 8 a day, 80 in all; 40–2,000 characters; no links, emails or phone numbers. Shown without names.
  - Report button on every review (reasons: personal attack, private info, false, spam, other). Hidden after 3 reports until a moderator decides. The writer sees "hidden for now".
  - Admin page: "Reported reviews" with Keep / Remove, and the newest reviews.

## Asked Dec 6
- [review] **D5 Search as you type, and topic search.** No Search buttons: the jobs board, campus calendar and clubs update while you type (the class search already did).
  - One shared matcher (`shared/search.js`) for all three: each word matches by its root ("accounting" finds accountants), a short list of everyday topic names ("accounting" also finds CPA, audit, tax; "sales" finds selling), "or" or a comma for alternatives ("accounting or sales"), and little words are ignored ("events about sales").
  - Campus calendar: search by topic, club or place, with a count of matching events. Clubs: a search box, and a TerpLink search link when our list has nothing.
- [review] **"N more" text that looked like buttons.** Compare majors' "and 5 more" careers is now "See all N careers" (opens the major's panel). The dream job card's "and 3 more" majors is now "Show 3 more". Home's profile summary shows whole lists. The menus' "4 more" goes away with D6.
- [review] **D6 Don't hide the popular tools.** The Find it / Plan it / Launch menus hid useful tools from anyone who didn't think of themselves as that stage.
  - Header: the most-used tools are their own tabs: **Jobs, Schedule, Four-year plan, Majors, Events**, then **All tools**, a wide card with every tool in columns by what you're doing (jobs and internships; classes and your degree; choosing a major; planning a career; campus life). About and the site tour moved into that card's footer. On phones: Jobs, Schedule, Majors and All tools.
  - Home: everyone sees "Popular tools" (8 big cards) and "See all tools". New visitors are no longer sent to "Where are you right now?" first; it's an optional "Suggest where I should start" button. If you did tell us, your next step still leads the page.
  - All tools page (`/tools`): every tool grouped by task, with what's coming soon. The old `/find`, `/plan`, `/launch` addresses open it at the matching group, so old links still work.
  - Each tool is listed once (Resume check was in Plan it and Launch). The tool list lives in `TOOL_GROUPS` in `public/js/features.js`.
  - The tagline is now "Majors · Classes · Jobs", and page labels no longer say "Find it". The section-switch rocket loader is gone (pages open straight away); the first-visit loader stays.
  - About rewritten: what it is, who it's for (high school and transfer, at UMD, graduating, parents and counselors, each with its four most useful tools), four promises (free, your answers stay with you, real data, unofficial), and every data source with how often it refreshes.
  - Tests: `test/tools-nav.test.js`. Screenshots: `docs/design/shell/tools-*.png`.
- [review] **D7 Who can apply (class year, graduation date, GPA).** Asked: "will it know not to recommend internships that aren't for freshmen?" It didn't: matching never used your year.
  - Each posting is read for who can apply, in its own words (`shared/classYear.js`): class years ("open to sophomores and juniors", "first- and second-year students", "junior standing or above"), "rising" years (a rising junior is a sophomore now), graduation windows ("graduating between December 2027 and June 2028", "class of 2028", "New Grad 2027", "degree completed by June 2027"), minimum GPA, and master's/PhD-only roles. Job titles and coworkers ("Senior Engineer", "senior and junior engineers", "assist seniors") are not mistaken for class years. If a posting doesn't say, we say it doesn't say.
  - Your year comes from your expected graduation (Me page), or from your resume check when the Me page doesn't have it. From June on you count as your next year. New optional GPA field on the Me page (your resume's GPA is used otherwise).
  - Each job shows a tag ("✓ Open to freshmen", "Not yet for freshmen", "After you graduate" for full-time jobs before senior year, "GPA 3.2+"), and the job page has a "Who can apply" block with the posting's exact sentence and, when it's not yet, roughly when you could apply ("around Fall 2027"). Ranking: ones you can't apply to yet sink; ones open to first-years rise for freshmen and sophomores.
  - Filters: "Who can apply" (Everyone / I can apply now / Open to freshmen, with counts), "Hide ones that ask for a higher GPA than mine", and "Internship or full-time".
  - Internships are now on the jobs board by default (they were skipped when collected; `INCLUDE_INTERNSHIPS=0` turns that back off). The page is now "Jobs and internships". Fixed: a profile with only a graduation date was sorted by newest instead of best fit.
  - Tests: `test/classyear.test.js`. Screenshots: `docs/design/launch/who-*.png`. Three fictional demo internships were added to the demo data to preview it.
- [review] **D8 Each holiday its own decorations.** Asked: "lights are only a Christmas thing." Same color palettes; what hangs from the header line is now different for each: Christmas lights and snow; New Year's hanging stars that twinkle and confetti; Valentine's paper hearts on twine and a few drifting hearts; St. Patrick's shamrocks; July 4th red, white and blue bunting with stars; Halloween pumpkins, bats and a dangling spider; Thanksgiving a leaf garland and falling leaves. Hanging things sway gently; everything stops when motion is off. Drawn as small inline shapes in `public/js/ui/seasonal.js`. Test: `test/holidays.test.js`. Screenshots: `docs/design/shell/holidays-*.png`.
- [review] **D9 Resume advice that fits the resume and gets interviews.** Asked: "it tried to change the tense for something that said present… give advice on stuff that will get me a job."
  - The check now reads each role or project with its dates (`shared/resume.js`): "Aug 2026 – Present", an open "Sept 2025 –", or an end date still ahead counts as a role you still have. Present tense is right there ("Lead", "Tutor"); only roles that ended get "use past tense", naming the end date. Job titles like "Research Assistant" or "Lead Developer" and a lone "Present" line are no longer mistaken for bullets.
  - New main section, **What will get you more interviews**: up to six fixes, biggest first, each tied to your resume (quoting your bullets). They include: add results (how many bullets lack one), show the skills your target job asks for in your bullets, skills listed under Skills that no bullet shows you using, the target job's skills you may have but didn't list, putting your most relevant section first, one page, graduation date, adding your GPA if the Me page says it's 3.0+, dropping high school items from junior year on, roles with only one bullet. Small style points (buzzwords, pronouns) stay in the part-by-part details.
  - Compared with your dream job's skills when you've picked one (How ready am I?), else with jobs that fit your profile. Your class year comes from the Me page or the resume's graduation date.
  - **Bullet by bullet**: each bullet shows its role and dates, what to change, and questions picked for what it's about (tutoring, software, research and data, customer service, social media and writing, clubs and events), so you can add a real result. Placeholders in [brackets]; it never makes up numbers. A bullet that already names its tools isn't asked for them.
  - A sticky note shows what was read: each role, its dates and whether it's still going. Old saved checks ask you to check again.
  - Tests: `test/resume.test.js`. Screenshots: `docs/design/plan/resume-advice*.png` (a made-up test resume).

## Round 3 — Shared core
- [review] **S1 Route map** (Dec 6). Page: **Find it → Route map** (`/find/route-map`).
  - Each UMD major is a subway line; its stations are the jobs it leads to, from O*NET's crosswalk from fields of study to jobs (the same list as each major's careers). A job two or three of the majors lead to is a **transfer station**: the lines meet and run side by side through it.
  - Which stations show: every shared job (up to 8; common jobs before narrow O*NET detail jobs; "All Other" catch-alls left out), then each line's six most common other jobs by U.S. employment (BLS). Everything else is listed under the map ("Every station, line by line").
  - Starts with your major and the two majors that lead to the most of the same jobs; with no major, a labeled example (Computer Science, Information Science, Mathematics). Add or remove lines (up to three); "Majors that share jobs with…" suggests the next ones. The map's link keeps its lines (`?m=`).
  - Tap a station: other job titles, U.S. median pay (BLS), usual education, which of your majors lead there, "Make it my dream job", and "Jobs like this". Your dream job gets a ★. Hover or focus shows a short note.
  - Layout (`shared/routeLayout.js`): each line on its own row; shared stations in the middle in their own columns; a line only bends next to a station and rides its own row in between, so it never runs through a stop it doesn't make. The line sharing the most sits in the middle row. Tilted labels.
  - Colors: three lines max because only three colors of the validated chart palette stay easy to tell apart in every pair, also for color-blind readers (checked in light and dark). Each line also has a letter (A, B, C). Phones: the map scrolls sideways and starts where the lines meet.
  - New API `GET /api/route-map?majors=a,b,c`. Tour added. Tests: `test/routemap.test.js`. Screenshots: `docs/design/find/routemap-*.png`.
- [review] **S3 Share and export** (Dec 6). No new page: sharing lives in each page's menu, where you already are.
  - **Four-year plan → Share or save → Share a link.** The link holds the plan's answers (major, interests, dream job, AP/IB scores, college classes, swaps) after the `#`, which browsers never send to a server, so TerpLaunch never stores it. The dialog says exactly what's in the link and that anyone with it can see it. Copy, Email, or the phone's own Share sheet.
  - **Opening a shared plan** shows "A four-year plan shared with you" with a note that it changes nothing of yours. Classes can be opened but not swapped. **Save as my plan** asks first and says what it replaces (your plan for Psychology; your dream job changes from X to Y). Links that are broken or tampered with are cleaned or ignored.
  - **Schedule → More → Share Plan A.** The link holds only the semester, classes and sections (`?shared=202701:CMSC131.0101,MATH140.0111`). Opening it adds a new plan tab named "Shared" and never touches the other plans; opening it again just switches to it.
  - **PDF and advisor copy:** "Save as a PDF" (print window → Save as PDF). The advisor printout now ends with **Questions for my advisor**, written from this plan's own open issues: requirements short or needing a fix, prerequisites to check, classes not offered that season, open picks, elective credit coming in, and college classes to confirm. Also in "Copy as text".
  - **Google Calendar:** Schedule → Key dates now has a Google Calendar link for each registrar date and "Add all to my calendar" (one file for Apple, Outlook or Google). This week → More → **Add dates to my calendar** does the same for everything dated on your list (deadlines and to-dos as all-day reminders, events with their times).
  - Fixed on the way: the four-year plan only says a class "isn't offered in fall" when a fall schedule is actually loaded.
  - Tests: `test/share.test.js`. Screenshots: `docs/design/plan/share-*.png`.
- [review] **S6 Save and switch routes** (Dec 6). Page: **My routes** (`/me/routes`), linked from Home ("My routes (2 saved)"), the four-year plan's "Share or save" menu, and All tools.
  - A route is a major, a dream job, and the four-year plan's answers (interests, AP/IB, college classes, swaps). The plan is rebuilt from them, so a saved route always uses the newest requirements.
  - Top of the page: the route you're on, with **Save this route**. Below: saved routes as cards with **Switch to this route**; ⋯ has Rename, Share a link (the S3 link), Delete. Up to 12, kept in this browser like the plan itself.
  - Switching sets the four-year plan and dream job, so How ready am I?, This week and the course finder follow. The route you leave is saved first, so nothing is lost; with 12 saved it asks before switching. If your Me page major differs from the route's, the page says so and links there (jobs and events use the Me page major).
  - Saving a plan someone shared with you also keeps your old plan in My routes.
  - **A high schooler's route carries over:** when you switch from "In high school" to "At UMD" (Start page or Me page) and no major is set, the major you were heading toward is filled in (the four-year plan you opened, else the first major you compared, else your top match) and the page says where it came from. AP/IB scores and college classes from About you were already carried into the plan.
  - Tests: `test/routes.test.js`. Screenshots: `docs/design/plan/routes-*.png`.

## Round 4 — Find it extras
- [review] **E5 AP/IB credit translator** (Dec 6). Page: **Find it → AP and IB credit** (`/find/ap-credit`), also linked from the four-year plan ("What does each score earn?") and All tools.
  - Add each exam and score (IB: Higher or Standard level). Each one says, in plain words, the credits, the UMD class it counts as, the Gen Ed it covers, any note from the chart, and the chart's own wording underneath. If the class is on your major's required list, it says so (and to confirm with your advisor).
  - A sticky note adds them up the way UMD does: Calculus AB and BC count once, a class two exams both give counts once, and at most 60 exam credits. It lists your UMD classes and Gen Ed, says how many credits are elective only, and gives the score-sending codes (College Board 5814, IB 001417).
  - **By exam year:** UMD's current charts cover AP May 2023 to May 2026 and IB November 2023 to May 2026. "After May 2026" (the default for high schoolers) uses those with a clear note that UMD hasn't posted the next chart yet and it can change. "Before that" doesn't guess: older charts differ a lot (on the 2021–22 AP chart most 3s earned nothing), so it links the registrar's official PDFs and says where UMD students see their credit (the unofficial transcript, once UMD has their scores).
  - Your exams are the same list as the four-year plan's "credits coming in", so both pages always agree.
  - **Every exam on the chart:** search as you type, AP / IB / Both, a table per exam (score, credits, what UMD gives), and "Add to my exams".
  - **Fixed on the way:** awards like "HIST 200 or HIST 201" were counted as both classes (and the four-year plan placed both). Now it's one class you choose; the plan uses the first and says so. When the chart gives a Gen Ed choice ("DSNS or DSHS"), the total lists it under "Gen Ed you pick from" instead of promising both.
  - Tests: `test/exam-credit.test.js`. Screenshots: `docs/design/find/ap-credit-*.png`.
- [review] **E6 What to take next** (Dec 6). Page: **Find it → What to take next** (`/find/next-classes`), also on Home for high schoolers ("After that") and All tools. Not shown to transfer students on Home; on the page they get a note pointing to the Transfer path.
  - **UMD's minimum by graduation**, from UMD Admissions' Freshman Applicants page (read Dec 6): 4 years of English, 2 of world language, 3 of history or social science, 3 of science (2+ areas, 2+ labs), 4 of math (Algebra I, Geometry, Algebra II). You pick how many years you've done of each, counting this year, and tick Algebra I/Geometry/Algebra II and the two science checks. Each row says ✓ Done, how many more years and how many school years you have left, "Take it next year" when there's no room to spare, or "Short… ask your school counselor" when there isn't time. With Algebra II done early, it quotes UMD's rule that the rest of your math must use real algebra. Your grade is asked on the page (saved to your profile) if we don't have it.
  - **AP and IB scores that count for the majors you like** (the same list as Compare majors, up to 3; it starts from your Me page, four-year plan or top matches). Each exam: the score that's needed, the UMD classes it covers, and which major requires them, with the requirement's own alternatives ("MATH140 (needed: one of MATH120, MATH136 or MATH140)"). Exams you take are marked ("You're taking it", "Your 5 covers CMSC131", or that your score doesn't). Exams that only repeat one you take go last. 6 shown, then a "Show N more" button.
  - Only real data: we have required classes for Computer Science, Psychology, Finance, Biological Sciences and Mechanical Engineering. For other majors it says so and links the major's official 4-year plan. Limited Enrollment majors are marked, with UMD's own words about what that means. Per-major gateway lists live on lep.umd.edu, which this build environment can't reach, so they aren't used.
  - **Side note, "For 12th grade" (or your next year):** what's left of the minimum, then up to three exams worth taking: not one you take, not Calculus AB when you take BC, AP only if you only take AP (or IB only), and each covering a class nothing else does ("AP Chemistry: a 4 covers CHEM131 and CHEM132; a 5 adds CHEM271"). Ends with UMD's sentence about the most competitive applicants and **Copy for my counselor**.
  - **Fixed on the way:** requirement lists dropped classes that come in pairs (like "CHEM131 + CHEM134") and called "one of MATH120, MATH136 or MATH140" just "required". AP and IB credit now uses the same corrected list and shows the choice.
  - About lists the new source. Tests: `test/hsprep.test.js`. Screenshots: `docs/design/find/next-classes-*.png`.
- [review] **E8 A week at UMD** (Dec 6). Page: **Find it → A week at UMD** (`/find/week`), also from Your first year ("See a week of the first semester") and All tools.
  - Pick a major. Its first semester comes from the department's sample plan through the plan builder, with your AP, IB and college credit (and your four-year plan's interests and swaps when it's the same major). Those classes are placed in real sections from the newest Testudo schedule with no overlaps, on a Monday-to-Friday grid that looks like the schedule maker's. In-person sections are used when a class has any.
  - **Campus events:** real ones from the campus calendar (TerpLink and club submissions) for a real week: this week on a weekday, next week on a weekend. Only events between 8am and 10pm, 4 hours or shorter, that don't overlap a class; at most two a day; ones that mention your major come first. They're dashed boxes that open the event page. If none fit, it says so.
  - **Side note, "This week in numbers":** hours in class and for how many credits (if part of the semester isn't on the grid, it says how many credits the plan really has), days on campus, earliest and latest class, the longest day, and how many events fit. **Try it in the schedule maker** opens the week there as a new plan named "Week at UMD" (your other plans don't change).
  - It says plainly what isn't shown: open "your choice" spots, classes not taught in that semester, sections with online parts ("Class time/details on ELMS"), and that your own first semester's times will be different (the newest posted schedule is Spring 2027). Majors without requirement data get the department's plan links and the schedule maker instead of a guess.
  - Left out on purpose: a "two hours of study per credit" rule. UMD's provost page and the federal definition are both blocked from this build environment, so we couldn't check the wording.
  - Tests: `test/weekatumd.test.js`. Screenshots: `docs/design/find/week-*.png` use the app's demo events (fictional, marked "(Demo)"), since this build environment has no live calendar.
- [review] **E9 Transfer path** (Dec 6). Page: **Find it → Transfer path** (`/find/transfer`), also in All tools (Classes and your degree), on About, and from What to take next. On Home, someone who picked "transferring" now gets it as their next step.
  - **About you:** your college (the 13 MTAP partner community colleges, another Maryland community college, one outside Maryland, or a four-year college), the major you want, credits since high school, credits you're taking now, GPA (optional), English composition and college math done, and the semester you want to start (the next four; it starts on the first one you can still apply for on time). Saved in this browser only; the major starts from your four-year plan or Me page.
  - **Your checklist**, from UMD Admissions' Transfer Applicants, Deadlines and MTAP pages (read Dec 6) and your answers. Each item is marked Done, To do, Heads up or Good to know, in words and not only color:
    - At least 12 credits after high school, counting this term's classes ("You need 1 more credit"); AP/IB doesn't count.
    - English composition and a college-level math class.
    - Under 30 credits: send your final high school transcript too.
    - The deadline for your semester, in days from today (College Park time): early action (priority for admission and merit scholarships) and when you'd hear back, then the regular deadline. Spring's deadlines are the year before (August 1 and November 15); fall's are March 1 and June 1. Past the regular deadline it says UMD considers applications "on a rolling, space-available basis".
    - **MTAP** (guaranteed admission), only for the 13 partner colleges: the MTAP deadline for your semester (June 1 or November 15, before your last community college semester), and what you need before you transfer: 30 credits or an associate's degree (with yours), English and math, a 3.0 GPA (with yours; under 3.0 is flagged), and the UMD application by early action. If that MTAP deadline has passed, it names the soonest semester MTAP still works for. Four-year college students are told MTAP isn't for them. "What MTAP gives you, and its limits" opens UMD's own list (no special consideration for Limited Enrollment Programs, no Shady Grove guarantee).
    - Your major: if it's a Limited Enrollment Program it says so and links UMD's page; it links the major's official 4-year plan so you can take the classes that come first before you transfer.
  - **Side note, "Your dates":** the MTAP deadline (if it fits) and the early action and regular deadlines still ahead, each with a Google Calendar link, plus **Add all to my calendar** (a calendar file).
  - **Before you apply:** the Transfer Course Database, ARTSYS, Pre-Transfer Advising, Transfer Credit Services, and the four-year plan (where you add your college classes); what you'll send ($80 fee, test-optional through the Spring and Fall 2027 cycles); transfer merit scholarships.
  - The four-year plan's field is now "College classes you've taken (dual enrollment or transfer, optional)", so transfer students can use it too.
  - Left out on purpose: per-major transfer requirements (gateway courses live on lep.umd.edu, which this build environment can't reach) and admit rates or "chances" (no official per-student data).
  - About lists the new source. Tests: `test/transfer.test.js`. Screenshots: `docs/design/find/transfer-*.png`.

## Round 5 — Plan it extras
All five need a dream job (from **Pick a dream job**); without one, each page says so and links there. Each is in All tools (Careers and jobs), with a short tour. Every number comes from O*NET, BLS or listings on our jobs board; nothing is estimated. Screenshots in `docs/design/plan/` use the app's demo jobs and events (fictional, marked "(Demo)"), since this build environment has no live listings. Tests: `test/careerpaths.test.js`.

- [review] **P5 Recruiting calendar** (Dec 6). Page: **Plan it → Recruiting calendar** (`/plan/recruiting`).
  - **For:** your dream job plus the kinds of jobs you want (up to 4, e.g. Software Engineering, Cybersecurity). Adding or removing one saves it to your profile, so the jobs board uses it too.
  - **The next four months, month by month:** application deadlines from listings that give one, and career events from the campus calendar (TerpLink and clubs). Chips: Everything, Deadlines, Career fairs, Career events. "Career fair" only when the event's name says career, job or internship fair (or expo). Each item has a Google Calendar link; **Add all to my calendar** downloads a calendar file. Long months show 8, then a "Show N more" button.
  - **Side note, "From N listings on our board":** when they start (as the listings say it, e.g. "Summer 2027"), how many give a deadline and how many don't, and security clearance: how many mention one, which levels, how many say you can get it after you're hired, need one already, or require U.S. citizenship. A plain link to the DCSA for how long investigations take.
  - Left out on purpose: official career fair dates (careers.umd.edu), clearance processing times (dcsa.mil, performance.gov) and industry recruiting seasons. Those sites are blocked from this build environment, and we won't state times or seasons we can't source. If you allow those hosts, they can be added. **Update Dec 6:** you allowed them; fair dates and clearance times are in (see Round 5 additions). Industry recruiting seasons are still left out: no official source states them.
- [review] **P6 Internship ladder** (Dec 6). Page: **Plan it → Internship ladder** (`/plan/ladder`).
  - Five rungs: freshman, sophomore, junior and senior year, then ★ after you graduate. Each rung: how many internships on our board say that year can apply (from the posting's own words: class years, graduation dates, "graduate students only"), the 3 newest, and the skills they ask for (✓ for ones you have). After graduation: entry-level jobs (new grad or up to 2 years).
  - "You are here" from your graduation date. Internships that don't say who can apply are counted apart, never guessed into a year.
  - When fewer than 3 internships match your dream job's title, a second chip shows the whole field (e.g. Software Engineering), and the page opens on it, saying why.
  - **Side note:** what's open to you now, next year's count and top skills, what entry-level jobs ask for (and how many you have), and O*NET's typical education with its survey share.
- [review] **P7 Compare two dream jobs** (Dec 6). Page: **Plan it → Compare two dream jobs** (`/plan/compare-jobs`), also from the dream job's More menu and from Plan B.
  - Two search-as-you-type pickers (all 1,016 O*NET jobs); your dream job fills the first. Ideas for the second come from O*NET's related jobs.
  - Side by side: what you'd do, typical pay (U.S. and Maryland, BLS), preparation (O*NET's job zone and the usual education with its survey share), and listings near campus.
  - **What they share** and **Only one of them:** top skills, in-demand tools, knowledge and the UMD majors that lead to each.
  - **Side note, "Steps they share":** the overlap in one list, the pay gap, **Swap sides**, **Make [job 2] my dream job** and a link to Plan B.
- [review] **P8 Plan B paths** (Dec 6). Page: **Plan it → Plan B paths** (`/plan/plan-b`), also from the dream job's More menu.
  - Two groups: the jobs O*NET lists as related, then other jobs that share the most of your dream job's in-demand tools, top skills and knowledge. Rare ones count more (sharing Python says more than sharing Excel), and only jobs needing about the same preparation (within one O*NET job zone) are included, with at least 30% in common.
  - Each card: pay next to your dream job's, a bar for how much it shares, tools you'd keep using, new tools to learn ("you have 1 of 6"), usual education with its survey share, listings on our board, **Compare side by side**, **Details** and **Make it my dream job**.
- [review] **P9 Project ideas** (Dec 6). Page: **Plan it → Project ideas** (`/plan/projects`).
  - Up to 3 ideas. Each is one of the dream job's own O*NET tasks that you could do on your own (hands-on verbs like analyze, design, build, test; not ones about staff, patients or clients), done with skills listings ask for (ones you don't have first, each idea its own), and the employers whose listings ask for those skills.
  - With no listings for the job, the skills are O*NET's in-demand tools. With no hands-on tasks, it says so instead of inventing ideas.
  - **Side note:** employers hiring for the job near campus (or on the board), how many listings, UMD ties and what they ask for.

## Round 5 additions (Dec 6, after you allowed the sites)
- [review] **P5 Recruiting calendar: UMD's own career fairs and clearance times.**
  - **Career fairs** from the University Career Center's spring fair page (read Dec 6; Spring 2027), in `shared/data/careerFairs.js`: date, hours, place and who it's for, in the page's words. Fairs for everyone show for everyone; department fairs (Smith Business, Computer Science, Education, Architecture, Health Professions…) are marked **Fits you** when they match your major or the kinds of jobs you want, and the others show only under "Career fairs" ("2 department fairs for other majors aren't shown. See all career fairs"). A fair the campus calendar also lists isn't shown twice. Google Calendar links carry the real times. Fairs the page hasn't dated yet are listed as "Not dated yet". `npm run data:fairs` re-reads the page and lists anything that differs from our copy.
  - **How long a clearance takes,** in the side note when listings mention clearances: the background investigation averaged 82 days for Top Secret and 57 for Secret (April to June 2026; goals 45 and 15), and about 80% of people start work before the final decision. From the government's Trusted Workforce 2.0 progress report (FY2026 Q3, DCSA cases) on Performance.gov, in `shared/data/clearanceTimes.js`. It says this is the investigation step only.
  - Fixed on the way: the calendar crashed when a fair had times (the Google Calendar link expected an all-day date). Test added.
  - Tests: `test/fairs.test.js`. Screenshot: `docs/design/plan/recruiting-fairs.png`.

## Round 6 — Launch
- [review] **L1 90-day job search plan** (Dec 6). Page: **90-day job search plan** (`/launch/plan`), in All tools under Jobs and internships.
  - Pick a start date (today by default; weeks run Monday to Sunday) and, if you want, a number of applications a week. The plan is 13 weeks; each week opens to show its real dates: deadlines of jobs you saved, deadlines of listings for the jobs you want that you haven't saved ("Save it"), UMD career fairs that fit you, career events (3, then "Show N more"), and the registrar's class, exam, break and graduation dates, with a short note on what each means for a job search. No made-up weekly tasks.
  - Your applications come from the tracker: each week shows how many you applied to against your number, and the status card says where you are ("Week 3 of 13. You've applied to 7 jobs; your number by the end of this week is 9. That's 2 to go"). The tracker now keeps the date you applied, so moving a job to Interviewing doesn't move it to another week.
  - This week also lists what to do first, from your own data: pick a dream job, check your resume, track your first application, and your top 3 missing skills.
  - Side note: your tracker by stage, Change or End the plan. Kept in this browser. Tour added. Tests: `test/searchplan.test.js`. Screenshots: `docs/design/launch/plan-*.png`.
- [review] **L2 Application kit, free version** (Dec 7, no AI and no key). Page: **Application kit** (`/launch/kit`), in All tools under Jobs and internships, and an "Application kit" button on each open job's page.
  - Pick a job (from your tracker, or search the jobs board) and your resume (PDF, Word or text; a resume you checked on the Resume page this visit is reused). Read in your browser; not saved or sent anywhere.
  - **Fit your resume to this job:** changes to tick, none made until you do, each showing every line before and after. Only three kinds: write a skill the way the listing does when it's the same thing (JS → JavaScript, ML → machine learning; never one activity for another, so "usability testing" is never turned into "user interviews"), put the skills the job asks for first in a skills line, and move your bullet that fits the job to the top of its section. Your words, lines and facts stay the same.
  - **It asks for these, and your resume doesn't show them:** listed (required, preferred), never added. "Don't add a skill you don't have." Links to classes and project ideas.
  - Your resume with the changes you ticked: copy or download as text.
  - **Cover letter draft:** your name, the job and company, and for each skill the job asks for that your resume shows, your own line where you used it (skills on the same line share it). The parts only you can write are left in [brackets].
  - **Interview questions:** about each matched skill (with the resume line to talk about), each missing one ("How would you get up to speed?"), the job's soft skills, three common ones, and questions to ask them.
  - Tour added. Tests: `test/applicationKit.test.js`. The AI version (rewording with Claude) stays on the backburner.
- [review] **L3 Offer comparison** (Dec 6). Page: **Compare job offers** (`/launch/offers`), in All tools under Jobs and internships.
  - Up to three offers. Each: salary, signing bonus, your 401(k) % and the employer's match, where you'd live (search as you type: Maryland counties, DC, Virginia counties, and every U.S. county and metro area the Census reports rent for; "College Park" finds Prince George's County), rent (the Census's typical rent for studio, 1 or 2 bedrooms, with "Use it", or your own), and how you'd get to work (drive, bus or train, walk or bike, from home).
  - The answer first: "Offer A leaves you $N more a month than Offer B after taxes, rent and getting to work", then anything that cuts the other way (more 401(k) money, a bigger signing bonus, hours of commuting saved). Then the table: take-home, federal, Social Security and Medicare, state and county tax, 401(k), rent, getting to work, time commuting, and what's left.
  - Taxes for a single filer with the standard deduction: federal for 2027 (IRS), Social Security and Medicare (IRS Pub 15), Maryland state plus each county's rate (Comptroller's 2026 withholding guide; Anne Arundel and Frederick use brackets), DC and Virginia. Maryland's rule for people who live in DC, PA, VA or WV is explained (Form MW507). Bonuses are taxed like pay; the page notes employers usually hold back 22% for federal (Pub 15) and you settle up at tax time. Driving at the IRS mileage rate (76¢ a mile) plus parking and tolls; a month is 52 ÷ 12 weeks.
  - "How we figure it" lists every source and its year. Side note: typical pay for your dream job (BLS, Maryland and U.S.) and offers already in your tracker. Kept in this browser. Tour added.
  - Checked by hand: $85,000 in Prince George's County gives federal $9,589.50, Maryland $3,671.50 and county $2,508.80. Tests: `test/offers.test.js`. Screenshots: `docs/design/launch/offers-*.png`.
- [review] **L4 "Am I on track?"** (Dec 6). Page: **Am I on track?** (`/launch/check-in`), in All tools under Jobs and internships.
  - One line each for your dream job, resume, readiness, applications, 90-day plan and reminders, marked **Done**, **Update it** or **Not started** (in words), with why and a button to the right page. "Update it" only when something real changed: a resume checked before this plan started or against another job, readiness not measured in 30 days, saved jobs closing in the next 14 days, behind your weekly number.
  - **Adjust your plan:** after two finished weeks, if you've averaged a different number than you set, it offers "Make it 3 a week" or "Keep 5".
  - **Save this check-in:** next time it shows what changed ("Applications: 3 → 7"). **Email me in 2 weeks to check in** sets a reminder.
  - Side note: how many listings for your dream job are open to your class year (seniors also see how many are for after graduation). Tour added. Tests: `test/checkin.test.js`. Screenshot: `docs/design/launch/checkin-desktop.png`.

## Round 7 — AI and alerts
- [review] **S2 Ask a question, free version** (Dec 7, no AI and no key). Page: **Ask a question** (`/ask`), first in All tools under Classes and your degree. Answers show as you type; the address keeps the question, so it can be shared.
  - Answers only from the site's data, each with its source and date: a **class code** (credits, Gen Eds, prerequisites and other rules in Testudo's words, sections and open seats this term, PlanetTerp's average GPA, "Add to your schedule"); **UMD dates** (breaks, finals, first and last day of classes, drop and withdraw deadlines, registration, waitlist, grades, graduation), the next one ahead or the term you name; **AP and IB scores** (credits, the UMD class and Gen Ed, from the registrar's current chart, which the answer names); **majors** (college, Limited Enrollment, UMD Admissions' own description, UMD grads' earnings, common jobs and pay, four-year plan links); **career fairs** (this semester's, or the one you name); **security clearance** times; and **careers** (pay in the U.S., Maryland and DC, job growth, usual education).
  - Careful with words: "make 100k" isn't a course, "AP Psychology" isn't the major, "fair" isn't a job, a field ("engineering") isn't a job, and a word only in a job's description doesn't name it ("what jobs pay the most" gets no career). When nothing fits: "No direct answer in this site's data", with tools that might help, never a guess. It says it doesn't know your own record and to ask your advisor.
  - Side note: what it knows and where each part comes from. Tour added. Tests: `test/ask.test.js`. The AI version stays on the backburner.
- [review] **S4 Milestone reminders by email** (Dec 6). Page: **Reminders** (`/me/reminders`), in All tools under Planning a career, and linked from the 90-day plan and the check-in.
  - One list by month of every dated thing that matters to you: deadlines of jobs you saved, UMD career fairs that fit you, the registrar's dates that matter for a job search or registration, your transfer deadlines, your 90-day plan's halfway point and end, and dates of your own ("Add a date of your own"). Each has **Email me** (or **Change**).
  - Email only for now: you confirm your address with a 6-digit code once. Pick when: 2 weeks, 1 week, 3 days or 1 day before, or the morning of. They go out at 8 a.m. College Park time. Every email has a link back to the page and one-click unsubscribe. If the Career Center moves a fair, the old reminder is cancelled instead of sent.
  - Side note: your scheduled emails (in College Park time) with Cancel, and "Use a different email". The text-message option is hidden everywhere until Twilio is set up.
  - Until a Gmail app password is added (`docs/SIGN_IN_SETUP.md`), emails are written to the server's outbox log instead of sent; the page says so on a local copy.
  - Fixed on the way: May Commencement was labeled "Fall 2026" (the registrar lists it under both terms); it's now Spring 2027. Tests: `test/milestones.test.js`. Screenshot: `docs/design/plan/reminders-desktop.png`.
- [review] **S5 Career outlook** (Dec 6), without an O*NET key. Jobs now and in ten years, the percent change and average openings a year, for the U.S. (BLS Employment Projections) and Maryland (Maryland Department of Labor), through Projections Central. Shown on the dream job card, Compare two dream jobs, Plan B cards and career details, in plain words, always next to all jobs (software developers in the U.S.: "15.8% more jobs by 2034, faster than all jobs (+3.1%). About 115,200 openings a year."), projected from 2024 to 2034. Jobs without a published projection say so. `npm run data:outlook` rebuilds `datasets/projections/outlook.json`. Tests: `test/outlook.test.js`.

## Round 8 — Polish and ship
- [ ] Accessibility (keyboard, screen reader, contrast) and phones: skipped for now, as you asked.
- [review] **Tests for every feature** (Dec 6): new tests for the text helpers, club and event recommendations, job-board links and the course catalog, which had none. 250 tests, all passing.
- [review] **Fresh install** (Dec 6): a clean copy, `npm ci`, `npm test` and `npm start` all work with no database and no keys. Every `npm` script works the same in Windows PowerShell (none use Mac/Linux-only `NAME=value` syntax).
- [review] **Speed** (Dec 6): the server now compresses pages, scripts, styles and data (about 75% less to download once hosted). Every page finishes loading in well under a second locally.
- [review] **UMD facts and links** (Dec 6): the career fair page and AP/IB charts match our copies. Every link the site gives was tried: 326 work; 163 couldn't be reached from this build workspace (its network only allows some sites), so they weren't checked. Three UMD links were broken on UMD Admissions' own program list (Psychology, History & Theory of Architecture minor, Disability Studies minor); the site now uses each department's current page (`PROGRAM_LINK_FIXES` in `shared/umd.js`). One four-year plan (Environmental Economics, AGNR) is a Google Sheet that asks you to sign in; it may open with a UMD Google account.
- [review] **Fixed Dec 6: the site wouldn't start after updating** (blank home, dead buttons, stuck loading screen). Browsers kept the shared code files for an hour, so the updated pages asked an old file for something it didn't have, and nothing started. Now those files are checked on every load like the pages. A small safety net (`public/js/boot-guard.js`) also repairs a browser that still has old copies: it fetches fresh ones and reloads once, and if the site still can't start it shows a message with a Reload button instead of a stuck screen. A mistake on one page now shows "This page hit a problem" on that page instead of stopping the whole site.
  - Then every page was opened on a brand-new empty install and on the demo data, with and without saved data, and 466 buttons were clicked: no script errors, no blank pages; header tabs, All tools, Settings and tours work. One more fix: on a new install, the Schedule page said "Loading…" forever until Testudo's classes arrived (the first ~5 minutes); it now says that and to reload in a few minutes.
- [review] **Fixed Dec 6: a `.env` copied from `.env.example` turned things on with nonsense values.** Its blank settings have notes after them (`SMTP_USER=   # e.g. yourname@gmail.com`), and the note was read as the value, so the site thought email and Google sign-in were set up and sending failed. Notes are no longer values, and a filled-in line added below a blank one now counts. The Gmail setup guide also has a "Check that email works" part. Tests: `test/config.test.js`.
- [review] **Better career search** (Dec 7, used by Dream job, Compare two jobs and the four-year plan's career picker). It now matches whole words, so "cop" no longer finds Copilots, and plurals ("nurses") and word forms ("writing" finds Writers, "finance" finds Financial Managers) count. Everyday phrasing works: "I want to be a nurse" ignores the little words. "Except …" in an O*NET title no longer counts as a match, and when several careers match equally well, the ones with the most jobs nationwide come first (so "teacher" shows school teachers before college ones). Still weak: ideas with no job title in them ("help animals", "work with kids"). O*NET's own keyword search fixes that, and it is the next step now that you have an O*NET key. This search stays as the backup. Test: `test/careers.test.js` (251 tests, all passing).
- [review] **O*NET keyword search** (Dec 7, with your key). Two parts:
  - **Without a key**, the search now also knows O*NET's 58,000 other names for jobs (`datasets/onet/job-titles.json`, made by `npm run data:careers`): "cop" finds Police officers, "vet" Veterinarians, "babysitter" Nannies. It also understands a few everyday words ("kids" = children, "fix" = repair, "doctor" = physician, "coding" = programmer), half-typed words ("nurs"), and exact phrases ("teacher assistant" finds Teaching Assistants, not Assistant Professors). Helper jobs come after the job itself ("doctor" shows physicians before Physician Assistants).
  - **With `ONET_API_KEY`**, it also asks O*NET's own search, which understands ideas: "help animals" → Animal Caretakers, "cybersecurity" → Information Security Analysts, "psychology" → Psychologists. Tried on about 60 everyday searches against our search alone. O*NET was better for ideas and worse for some plain words ("python" → Marketing Managers, "actor" → Models, "police" → Secretaries first), so the order is: jobs named with your words, then O*NET's picks that our search agrees with, then the rest, then O*NET picks that share at least one word with your search. Its unrelated picks are left out.
  - O*NET's credit line ("This site incorporates information from O*NET Web Services…", with a link) shows under the results whenever O*NET helped, as its terms require. If O*NET is slow, refuses the key or hits its daily limit, our search answers alone; each search is asked once a day at most. Still weak either way: "fix cars" (O*NET suggests nurses for it; ours finds car repairers but not mechanics first).
  - **You still need to:** before the site is public, add its web address to your O*NET account (O*NET's terms). Tests: `test/careers.test.js` (255 tests, all passing).
- [ ] Hosting so others can use it (backburner).

---

## Open questions
- **Q1** Purpose line: **decided** — "Find it. Plan it. Launch."
- **Q2** Visual direction: **decided** — notebook look with more typed text (v4), approved Dec 3
- **Q9** Appearance settings: **decided** — the list as shown, default theme matches the device
- **Q3** Saving: **decided** — optional sign-in (no account needed; email sign-in syncs)
- **Q4** Pay and outlook data: **decided** — BLS directly (free key). CareerOneStop was the first choice but stopped taking sign-ups (Dec 5).
- **Q5** Transfer path (E9): **built** in Round 4, Dec 6 (marked [review])
- **Q6** Anthropic API key for the AI features: later, in Rounds 6–7
- **Q7** How you get updates: **decided** — GitHub, https://github.com/ovokojie-ux/terplaunch (branch `build`)
- **Q8** Sign-in: **decided** — both "Sign in with Google" and an emailed 6-digit code (each needs a one-time free setup; walkthrough when 0.4 is built)
