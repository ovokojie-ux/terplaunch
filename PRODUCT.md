# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: current University of Maryland, College Park undergraduates planning their time at UMD. They come to choose or check a major, see what a major requires, build a four-year plan, put together a semester schedule, and look ahead to internships and jobs. Many are on a phone between classes; others plan at a laptop during registration season.

Secondary (served, not designed around): graduating seniors job hunting, and future students (high school and transfer) comparing majors and checking AP, IB or transfer credit.

## Product Purpose

One unofficial hub that connects a UMD student's major, classes and career: what a major needs, how to fit it into four years and a weekly schedule, and what jobs and campus resources it leads to. Success is a student finding the tool they need quickly and leaving with a plan they trust, checked against the official catalog.

The redesign's main goal (confirmed): make things easier to find. There are many tools, and students get lost.

## Positioning

Built from UMD's own published sources (Testudo, the undergraduate catalog, departments' four-year plans, PlanetTerp grades), checked against them, and joined up in one place: a major's requirements feed the four-year plan, which feeds the schedule builder, which points to jobs that fit the major. No account is needed; answers stay in the browser.

## Operating Context

Used around registration windows, advising appointments, class-planning sessions and job and internship searches. Students cross-check with Testudo, the official catalog, their advisor and Handshake. Most visits start on a phone.

## Capabilities and Constraints

- Tool areas: Majors (finder, requirements checklists for 95+ majors), Four-year plan (builds from department plans, imports AP/IB/dual-enrollment credit and transcripts), Schedule builder (Testudo sections, seat checks, generated schedules), Events, Jobs (entry-level listings, resume scoring, application tracker), plus many smaller tools under "All tools".
- Single-page app in plain HTML, CSS and JavaScript modules (no framework), served by Node on Railway at terplaunch.com. Every push to `main` deploys.
- Must keep working: accessible markup, keyboard use, mobile bottom navigation, dark mode, text-size setting, no-account use.
- Data must never be fabricated; requirement data cites its sources.
- Unofficial: no UMD branding (logos, seals, official marks). The "unofficial" notice stays visible.
- The owner confirmed that every current visual element (mascot, holiday decorations, current appearance options) may be replaced; features and content stay.

## Brand Commitments

- Name: TerpLaunch.
- Voice: plain language for students; short, direct sentences; no hype.
- Must read as unofficial and student-built, never as a UMD office.

## Evidence on Hand

Real content: majors list and requirement checklists (`shared/data/requirements/`), department four-year plans, course data (`data/terplaunch.db`), events and job listings from live feeds. No testimonials, user counts or endorsements exist; do not invent any.

## Product Principles

1. Find it fast: every tool is reachable in one or two steps from anywhere.
2. Show the source: requirements and data link to where they came from.
3. One thread from major to job: each tool hands off to the next.
4. Phone first, laptop ready.
5. Honest about being unofficial.

## Accessibility & Inclusion

Keep current support: keyboard navigation, visible focus, skip link, readable type with a text-size control, dark mode, and contrast that holds in both themes.
