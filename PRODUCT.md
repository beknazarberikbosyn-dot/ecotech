# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React 18 + TypeScript + Vite (user's choice, same stack as the sibling `socialtech` project). Leaflet + OpenStreetMap tiles for the map, Overpass API for live source layers, plain Canvas for particle counting, Vercel Functions for the one LLM call, GitHub Pages for the static deploy. PWA: works on a phone at the well with weak signal.

## Users

- **Primary:** a family in a private-sector house or village on the edge of Astana that drinks water from its own well or borehole near a landfill, fields, or an industrial zone. They do the test standing at the well, phone in one hand, filter in the other. Kazakh or Russian is their first language.
- **Secondary:** a school eco-club or a volunteer who samples every well in the village and needs the collective picture and a ready appeal.
- **Tertiary:** akimat / SES staff who receive the appeal; partner university lab that confirms a share of samples.

## Product Purpose

Tamshy (каз. «тамшы» — капля) turns a cheap home water test plus a phone photo into a risk estimate for one specific well, and turns all samples together into an open contamination map that hints where pollution comes from. Success: a family knows whether to worry, what to do and what it costs; a village with 5+ high-risk wells gets a report and an appeal the akimat answers.

## Positioning

Most eco-track teams build an air map on IQAir data or a waste-sorting tracker. Well water is an almost empty niche. Tamshy does not show other people's data, it creates new data: every user becomes a sensor. The chain runs to action: test, risk, source, filter or appeal. Contamination maps usually have no next step.

## Operating Context

- Field test protocol: filter 1 L of water through a white filter, stain with Nile Red (screening of visible particles; composition needs a lab), photograph under a blue or UV flashlight. Plus cheap strips for nitrates, hardness, pH.
- Photo analysis runs in the browser: brightness threshold + connected-component labelling counts glowing particles; strip colours are read from the photo.
- Map of samples around a real landfill/industrial zone near Astana; candidate sources from OpenStreetMap (landfills, wastewater plants, industrial sites, farmland) with a suspicion index from distance, terrain slope (upstream) and concentration gradient.
- Monthly water level in the well passport (rope with marks or bucket fill time): early signal of water deficit (Kazakhstan forecast: deficit up to 15 bn m³ by 2030, Orleu case).
- Data trust levels: resident, volunteer by protocol, lab-confirmed.

## Capabilities and Constraints

- Indicative screening only, not a lab. There is no single legal limit (ПДК) for microplastics, so the site shows relative risk (higher or lower than neighbours), never a "norm".
- Interface in Kazakh and Russian (English as a bonus), mobile-first.
- API keys only in a serverless function, never in the frontend. Without the LLM, the appeal is generated from a template.
- Hackathon demo data is synthetic and must be labelled as such in the UI and README.
- Test kit cost ~2–3 thousand ₸ is the author's estimate, to be verified; never present as a quoted price.

## Brand Commitments

- Name: Tamshy (Тамшы, «капля»).
- Honesty on stage: "home test does not replace the lab, it selects which wells go to the lab".

## Evidence on Hand

- Case documents (EcoTech-Synergyx, SmartScape Track 2, Ecotech-techvision zones 1, 4–5, Ecofin-future minds, Ecotech-orleu) summarised in the project PDF.
- No real samples, no real users, no testimonials, no partner agreements yet. Do not fabricate any of these.

## Product Principles

1. One signal, one risk with an explanation, one concrete action.
2. Every number explains itself: show the factors behind the risk score.
3. Honest about limits: indicative, relative, labelled synthetic.
4. Works at the well: one hand, sunlight, weak signal.
5. Individual data becomes collective leverage.

## Accessibility & Inclusion

Outdoor use in bright sunlight: high contrast, large tap targets, readable on low-end Android phones. Kazakh and Russian on equal footing.
