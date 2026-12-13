# Credits

## Libraries (copied from the official npm packages, no CDN)

| Library | Version | Licence | Files |
|---|---|---|---|
| GSAP with ScrollTrigger | 3.15.1 | GSAP Standard "no charge" licence (https://gsap.com/standard-license) | `assets/vendor/gsap.min.js`, `assets/vendor/ScrollTrigger.min.js` |
| three.js | 0.187.0 | MIT | `assets/vendor/three.points.min.js` (a minified subset: renderer, camera, points and shader material, bundled with esbuild from the npm package) |

## Fonts (self-hosted WOFF2 from Fontsource npm packages)

| Font | Weights | Licence |
|---|---|---|
| Zilla Slab (Mozilla) | 500, 600 | SIL Open Font License 1.1 |
| Karla (Jonny Pinhorn) | 400, 500 | SIL Open Font License 1.1 |

## Icons

Inline SVG paths from Lucide (lucide-static 1.91.0), ISC licence: arrow-right, message-circle, mail, pause, play.

## Images

No photographs are used. The elephant, leopard and pugmark dot forms (`assets/forms/*.bin`) were sculpted in code
by `tools/forms.py` from simple rounded shapes, and every image on the page (`assets/img/*.webp`, `assets/og.jpg`) was
rendered from them by `tools/stills.py` for this concept. They are not copies of any existing artwork or 3D model.

## Method

Built with the Compass Digital landing-page skill, which condenses guidance from voltagent/awesome-design-md,
pbakaus/impeccable, leonxlnx/taste-skill, heydamir/unslop (CC BY 4.0, Damir Sokolovsky),
vercel-labs/web-interface-guidelines, greensock/gsap, microsoft/playwright-cli, AgricIDaniel/claude-seo and
Graphify-Labs/graphify. No code from those repositories is included.
