# TerpLaunch design: Graphite

The default look since December 2026. Chosen by the site's builder: dark, simple and straightforward,
with one theme touch, and not a copy of other UMD schedule sites. The older paper look ("Notebook") is
still in Settings → Appearance.

## Principles
- **The task first.** The schedule builder, jobs and events are one tap from every page (phones show
  Jobs, Schedule, Events and Other). Nothing decorative sits between a student and a tool.
- **Calm, not cold.** Charcoal surfaces in steps rather than pure black; one mint accent for actions,
  the current tab and good news. No gradients on surfaces, no glows, no tilted cards.
- **Color means something.** Mint = action or "yes". Red (`--pen-dark`, `--bad`) = a problem: full
  section, overlap, missing requirement, error. Amber (`--warn`) = needs a look. Class colors identify classes.
- **Real data only.** Counts, events and jobs come from the database; samples are labeled.

## Tokens (`public/css/graphite.css`)
| Token | Value | Use |
|---|---|---|
| `--bg` | `#111214` | page |
| `--card` | `#1A1C1F` | panels, cards |
| `--raised` | `#202327` | hover, notes, selected tabs |
| `--card-border` / `--rule` | `#2A2D32` | every border and divider (1px, solid) |
| `--ink` | `#F1F2F4` | text |
| `--pencil` | `#9AA0A9` | secondary text, labels |
| `--pen` | `#5EE6B0` | accent: buttons, current tab, links, checks |
| `--pen-dark` / `--bad` | `#FF8A8A` | problems |
| `--warn` | `#F5C26B` | cautions |
| `--focus` | `#8AB8FF` | keyboard focus ring |

Type: Atkinson Hyperlegible everywhere (body and headings), tabular numbers for codes and times.
Labels are small bold capitals in `--pencil`. Radius: 8px for controls, 12px for panels.

## The theme touch
TerpLaunch is about launching, so the one signature is time-to-go:
- **Countdown badges** (`.tminus`, from `shared/countdown.js`): "Today", "Tomorrow", "in 3 days",
  "Happening now", on every event card.
- **Launch trail**: the current header tab has a short mint line that fades in from the left.
- The rocket logo stays.

## Components
- Header: plain text tabs, blurred charcoal bar, settings button on the right.
- Buttons: mint fill for the main action, outlined for the rest.
- Inputs: boxed fields (not the notebook's underline blanks), mint ring on focus.
- Schedule: class blocks are a dark tint of the class color with a bright left edge; overlaps are
  striped red. Plan tabs are a segmented control.
- Events: day headings, countdown badge above each title; semester-long club programs fold into a
  "Running now" list at the bottom.

## How it is built
`appearance-boot.js` sets `data-look="graphite"` before first paint and, for Graphite, forces
`theme=chalk`, `paper=plain`, `hand=none`, `tilt=off` and the system cursor, so the older
stylesheets' dark-mode rules still apply. Every Graphite rule is scoped to
`:root[data-look="graphite"]`, so the Notebook look is untouched.
