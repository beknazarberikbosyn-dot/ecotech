---
name: Tamshy
description: A hydrogeological survey sheet for well water — strata, isolines, field stamps.
colors:
  map-paper: "oklch(0.965 0.012 220)"
  map-paper-2: "oklch(0.925 0.02 220)"
  map-paper-3: "oklch(0.88 0.025 222)"
  ink: "oklch(0.24 0.05 262)"
  ink-2: "oklch(0.4 0.045 258)"
  ink-3: "oklch(0.52 0.035 250)"
  aquifer: "oklch(0.42 0.16 263)"
  aquifer-deep: "oklch(0.32 0.13 265)"
  aquifer-soft: "oklch(0.8 0.07 238)"
  on-aquifer: "oklch(0.97 0.015 230)"
  loam: "oklch(0.84 0.12 86)"
  loam-ink: "oklch(0.34 0.07 70)"
  clay: "oklch(0.74 0.085 150)"
  clay-ink: "oklch(0.27 0.06 160)"
  soil: "oklch(0.6 0.06 55)"
  isoline-violet: "oklch(0.52 0.16 312)"
  stamp-vermilion: "oklch(0.55 0.19 30)"
  risk-low: "oklch(0.6 0.11 165)"
  risk-mid: "oklch(0.76 0.15 80)"
  risk-high: "oklch(0.56 0.19 30)"
typography:
  display:
    fontFamily: "Commissioner Variable, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 4.4vw, 4.1rem)"
    fontWeight: 760
    lineHeight: 1.05
    letterSpacing: "-0.025em"
  h2:
    fontFamily: "Commissioner Variable, system-ui, sans-serif"
    fontSize: "clamp(1.9rem, 3.6vw, 3rem)"
    fontWeight: 760
    lineHeight: 1.05
    letterSpacing: "-0.025em"
  h3:
    fontFamily: "Commissioner Variable, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 760
    lineHeight: 1.2
  body:
    fontFamily: "Commissioner Variable, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.55
  figure:
    fontFamily: "Commissioner Variable, system-ui, sans-serif"
    fontSize: "clamp(4.5rem, 11vw, 7.5rem)"
    fontWeight: 800
    lineHeight: 0.85
    letterSpacing: "-0.04em"
rounded:
  sheet: "3px"
  stamp: "2px"
  chip: "999px"
spacing:
  gutter: "clamp(16px, 4vw, 48px)"
  stratum: "clamp(64px, 9vw, 120px)"
  sheet-pad: "clamp(18px, 3vw, 32px)"
components:
  button-primary:
    backgroundColor: "{colors.aquifer}"
    textColor: "{colors.on-aquifer}"
    rounded: "{rounded.sheet}"
    height: "52px"
    padding: "0 22px"
  button-primary-hover:
    backgroundColor: "{colors.aquifer-deep}"
  button-secondary:
    backgroundColor: "{colors.map-paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    height: "52px"
  stamp-high:
    textColor: "{colors.stamp-vermilion}"
    rounded: "{rounded.stamp}"
  input:
    backgroundColor: "{colors.map-paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    height: "50px"
---

# Design System: Tamshy

## Overview

Tamshy is drawn as a hydrogeological survey sheet in the hand of Marie Tharp, who mapped an ocean floor nobody could see from sparse soundings. Tamshy maps groundwater nobody can see from sparse home tests. The landing page is a geological column: each section is a stratum (soil, loam, aquifer, sand-paper, clay, bedrock) with a wavy unconformity line between them, so scrolling down is drilling down. App screens are survey sheets: neatline borders, a title cartouche, legend swatches, tabular figures, rubber-stamp verdicts.

Light ground, always: the product is used outdoors at the well in daylight. The ground is map paper tinted toward aquifer blue, never cream.

## Colors

### Primary
**Aquifer ultramarine** (`aquifer`) carries the primary action and owns the counter stratum whole. `aquifer-deep` is its pressed/hover state.

### Secondary
**Loam ochre** (`loam`) owns the protocol stratum and the demo ribbon. **Clay green** (`clay`) owns the honesty stratum. Each field colour has its own ink (`loam-ink`, `clay-ink`) for text on it.

### Tertiary
**Isoline violet** draws iso-concentration lines on the section and the map. **Stamp vermilion** is reserved for risk verdicts and high-risk data; never for decoration.

### Neutral
`map-paper` (ground), `map-paper-2/3` (raised and recessed sheets), `ink` (text, neatlines), `ink-2/3` (secondary text, captions).

### Named Rules
- **Strata own regions.** Colour commits at section scale; a field colour fills the whole stratum, not an accent on paper.
- **Vermilion means risk.** The stamp colour marks only verdicts, high-risk values and the bottled-water cost bar.
- **Risk ramp is fixed.** low `risk-low`, elevated `risk-mid`, high `risk-high`; thresholds 35 and 60.

## Typography

One family, Commissioner variable (self-hosted, Cyrillic-ext for Kazakh). Display and figures use the `FLAR` axis at 80–100 for the flared survey-lettering ends; body stays at `FLAR` 0. All figures that compare (counts, scores, tenge, depths) are tabular.

### Hierarchy
display (hero), h2 (stratum titles), h3 (block titles), body 17px / 1.55, figure (risk score, particle count).

## Layout

`--max` 1240px with `gutter` side padding. Landing: 5/12 copy + 7/12 drawing, the drawing bleeding off the right edge. App: page head with a 2px ink rule, then sheets in a 7/5 grid. Strata padding `stratum`. Depth ticks sit in the left margin of strata on wide screens.

## Elevation & Depth

Flat paper. Depth is drawn with lithology and lines, not shadows. Buttons alone carry a 1px ink baseline plus a soft offset blur. Popups use one soft drop shadow.

## Shapes

Near-square corners (3px sheets, 2px stamps). Chips are the only pill. Section edges are wavy unconformity masks.

## Components

### Buttons
2px ink border, 52px tall, 3px radius; primary filled aquifer. `:active` scales to 0.97 in 140ms.

### Chips
Pill toggles with ink border; pressed = ink fill.

### Cards / Containers
`.sheet`: map-paper with a 1.5px ink neatline. No nested sheets.

### Inputs / Fields
50px, 1.5px ink border, paper fill; labels above, hints below in `ink-3`.

### Navigation
Sticky top bar with a 1.5px ink rule; current route is an ink-filled tab. Language switch Қаз / Рус / Eng is a segmented control.

### Stamp
Rubber-stamp verdict: 2.5px border plus a 1px outline offset 2px, uppercase, rotated −3°, presses in once (scale 1.18 → 1, 420ms ease-out).

### Cross-section I–I′
SVG geological section: soil, loam, aquifer sand, clay with SVG hatching patterns (`#pat-*`), dashed water table, plume isolines that plot in once via `stroke-dashoffset`, wells as shafts with tagged risk scores.

## Do's and Don'ts

### Do:
- Draw lithology with the shared hatching patterns.
- Label synthetic data wherever a visitor could take it as real.
- Explain every score with its factors and points.

### Don't:
- Use cream or parchment grounds, gradients on text, or glass.
- Put an eyebrow label above a heading.
- Use vermilion for anything that is not a risk signal.
