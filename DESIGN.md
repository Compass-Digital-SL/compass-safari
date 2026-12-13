---
brand: SPOORLINE (approved name, a fictional Compass Digital concept)
mode: persuade (one-page landing)
colors:
  ground: "#15100B"        # dark umber, the park road before dawn
  sunk: "#0F0B07"          # inputs, stamps, footer
  raised: "#201912"        # form panel
  hairline: "#3B2F23"
  text-primary: "#F2E8D7"  # bone, 15.6:1 on ground
  text-secondary: "#CDB99C" # 9.9:1
  text-muted: "#A08B70"    # 5.8:1, captions and notices only
  accent: "#D9993A"        # yellow ochre, dust in low sun, 7.7:1
  accent-hover: "#E6AA50"
  on-accent: "#15100B"
  error: "#E07A5F"         # 6.4:1
typography:
  display: { family: "Zilla Slab", weight: 600, sizes: { display: "clamp(2.9rem, 8.4vw, 6rem) / 0.98 / -0.03em", h2: "clamp(2rem, 4.2vw, 3.25rem) / 1.08 / -0.015em" } }
  h3: { family: "Zilla Slab", weight: 500, size: "clamp(1.35rem, 2vw, 1.6rem) / 1.2" }
  body: { family: "Karla", weights: [400, 500], lead: "clamp(1.125rem, 1.6vw, 1.3125rem) / 1.6", body: "1.0625rem / 1.6", caption: "0.875rem" }
  figures: "Karla with tabular-nums (hour stamps)"
spacing: [4, 8, 12, 16, 24, 32, 48, 64, 96, 128]
radius: { control: 10, card: 14, panel: 18, stamp: 6 }
motion: { fast: 160ms, mid: 320ms, ease: "cubic-bezier(0.16, 1, 0.3, 1)", entrances: "power3.out", scrub: "none, scrub 0.6" }
breakpoints: { phone: "<= 760px", tablet: "<= 860px" }
---

# SPOORLINE design notes

**Product.** Private jeep game drives in Sri Lanka's dry-zone parks, led by a tracker, for small groups who want time with the animal rather than a checklist.
**Character.** Patient, dusty, observant.
**World.** A game-drive day read from the road: dust, tracks, waterholes, the hour on a field log. (Candidates weighed: the jeep, binoculars, a park map, a field notebook, a waterhole, termite mounds, tracks in sand. The jeep was the obvious first pick and was dropped.)
**Moment.** The dust itself. About 14,000 ochre particles (8,000 on phones) take the shape of what the tracker is reading in each chapter. Everything else is quiet umber and bone.
**Signature.** The field-log hour stamp: a tabular ochre time in a small hairline box, used in the hero, every station, the hours bar, the drive list and the sent summary.

## Hero, 3D and story

- Hero: type-led. The h1 is set huge in three lines on CSS 3D layers at different depths (`data-depth`). They follow the mouse slightly and fly forward at different speeds as you scroll out, while the dust settles into the ground.
- 3D: three.js points. One `Points` object with six position attributes (`p0` to `p5`): hanging dust, terrain with a sunken road, an elephant, two pugmarks, a leopard mid-stride, the day's route. A vertex shader morphs between neighbouring states with a per-particle delay and a short swirl. The elephant, pugmarks and leopard are sculpted 3D dot forms (`assets/forms/*.bin`, made by `tools/forms.py`): each dot carries a baked shade (key light, rim, occlusion, skin creases, rosettes), so the forms read as solid animals. They turn with the mouse (slowly by themselves on touch screens), and dots near the pointer are pushed aside like a hand through dust.
- Story: horizontal journey. `#journey` is pinned; vertical scroll moves six panels sideways (intro, then 05:30, 07:10, 09:40, 11:05, 17:40). The hours bar at the bottom tracks the day.
- Fallback: with reduced motion, no WebGL or a low-power phone, the canvas never starts, the stations stack vertically and each shows a still rendered from the same dot forms.

## Do

- Keep chrome in the neutral ramp; ochre only for actions, the hour stamps and the dust.
- Mark anything sample-like with `data-sample` and the notice.
- Keep station copy to one stamp, one heading and one short paragraph.

## Don't

- No photographs pretending to be our guides, jeeps or sightings. The Sightings photos are credited Unsplash samples and say so.
- Sightings: prints dealt from one pile into the grid as the section arrives, a slow scroll zoom into each photo, mouse tilt, and a `<dialog>` viewer (arrows, Esc). Reduced motion keeps a plain grid and the viewer.
- No promised sightings, prices, ratings or "trusted by" rows.
- No glows, gradients or blur on surfaces; the dust carries the atmosphere.
- Don't reuse Zilla Slab as a display face on another Compass page.
