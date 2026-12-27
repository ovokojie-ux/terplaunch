# TerpLaunch design: Graphite

The default look since December 2026. It is dark, simple and straightforward, with a real theme: **a student
planner after dark**. That means warm graphite paper, slab-serif headings like a printed planner, dates printed
in the margin, hairline rules instead of boxes, and one ballpoint-blue ink. The older paper look ("Notebook")
is still in Settings → Appearance.

## Principles
- **The task first.** The home page shows what's actually happening (the next campus events and the newest
  jobs), then the tools. The schedule builder, jobs and events are one tap from every page (phones show
  Jobs, Schedule, Events and Other).
- **Rows on a ruled page, not boxes.** Jobs, events and tools are lists separated by thin rules. Boxes
  (`.card`) are kept only for things you work inside: forms, the week grid, panels.
- **Color means something.** Blue ink = the thing to tap, links, the current tab. Red (`--pen-dark`, `--bad`)
  = a problem: full section, overlap, missing requirement, error. Amber (`--warn`) = needs a look. Green
  (`--ok`) = confirmed, like "Verified open". Class colors identify classes.
- **One loud button per screen.** Buttons inside list rows are quiet outlines.
- **Real data only.** Counts, events and jobs come from the database; samples are labeled.

## Depth and motion (round 2)
- **The opening page is the schedule builder.** The old home page (your next step, coming-up events, new jobs,
  tools) is at `/home`, linked from Other features and the footer. An empty schedule offers one-tap common classes.
- **A lit desk, not a flat page:** a warm lamp-light from the top left and a faint wash of the ink color.
- **Panels where things belong together:** each day of events, the job results, and the home sections sit on
  one framed sheet (14px corners). Rows inside stay ruled rows, so there are still no boxes inside boxes.
- **Tear-off date tiles** on the home page's events, topped with the ink color.
- **Motion that says something happened:** a new page rises into place in order; list rows cascade in; rows
  highlight under the pointer; tool tiles lift; buttons press; the current tab's underline draws in; a class
  you just added settles into the week grid. All of it stops with Settings → Motion → Off or the device's
  reduce-motion setting.

## What we avoid: the "made by AI" tells
Checked against published lists (Dec 27, 2026): Supercharge Design's "60+ signs of AI slop in UI design",
the pixelslop "AI slop pattern catalog", 925 Studios' "AI slop web design" guide and "fonts and gradients"
article, the ai-design-tells catalog on PyPI, Wednesday's "What makes an app look vibe coded?" (dev.to), and
Impeccable's craft-floor list.

| Tell | What Graphite does instead |
|---|---|
| Uppercase labels with wide letter spacing ("eyebrows") beside titles and on badges | Sentence case everywhere; a page subtitle is a plain sentence under the title |
| Neon or mint accent on near-black; cyan-on-dark; purple gradients | Warm graphite, one muted blue ink, no gradients |
| Default font (Inter) for everything | Zilla Slab for headings, Atkinson Hyperlegible (built for legibility) for text |
| Hero box with a headline and button, then a grid of identical cards | A plain title, live events and jobs, tools as a two-column list |
| Every item in its own rounded box; boxes inside boxes | Ruled rows; the event date sits in the margin, not in a box |
| Pill badges and chips on everything | Skills and tags are words separated by commas; status is colored text with ✓ or ! |
| A colored stripe down one side of a box | Notes use a quiet full background; the picked section gets a tint and outline |
| Glass blur, glows, soft wide shadows | Solid header, flat surfaces, a shadow only on menus and sheets that float |
| Same radius and padding everywhere | 6px on small controls, 8px on buttons and fields, 10–12px on panels |
| A primary button on every row | One per screen; row buttons are outlines |
| Filler helper text | Short hints only where they add something ("Use “or” for more than one") |

Also kept in the browser's own surfaces: text selection, the caret and scrollbars use the same inks.

## Tokens (`public/css/graphite.css`)
| Token | Value | Use |
|---|---|---|
| `--bg` | `#131211` | page |
| `--card` | `#1A1917` | panels |
| `--raised` | `#23211E` | hover, notes, quiet buttons |
| `--card-border` / `--rule` | `#312E2A` | every rule and border (1px, solid) |
| `--ink` | `#EEEAE3` | text |
| `--ink-soft` | `#CFC9BF` | descriptions |
| `--pencil` | `#A39C91` | secondary text, labels |
| `--pen` | `#8DB0EE` | ink: main button, links, current tab, picked filters |
| `--pen-dark` / `--bad` | `#F08A80` | problems |
| `--warn` | `#E8B865` | cautions |
| `--ok` | `#8FCB9B` | confirmed |
| `--focus` | `#B3CBF5` | keyboard focus ring |

Type: Zilla Slab 600/700 for headings, the logo and big dates (`--f-slab`); Atkinson Hyperlegible for
everything else. Title 2.5rem, section heading 1.5rem, row title 1.16rem, body 1rem.

## Ink colors
Students pick the ink in Settings → Appearance → Ink color: Ballpoint blue (default), Eraser pink,
Highlighter yellow, Clay or Chalk white. The choice sets `data-ink` on the page, and graphite.css swaps
`--pen`, `--pen-light`, `--btn`, `--hl`, `--star-bg` and `--done` together. Two inks also move a status color
so they never look alike: pink and clay make problems a stronger red, and yellow makes cautions orange.

## Changing it
Everything is scoped to `:root[data-look="graphite"]`, so the Notebook look is untouched. To add an ink, add it
to `ink` in `shared/appearance.js`, the drawer list in `public/js/ui/appearance.js`, and a `data-ink` block in
graphite.css.
