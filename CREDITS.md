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

## Photographs (Unsplash License, free to use, credit given on the page)

The six photos in the Sightings section (`assets/photos/`) are by independent photographers on Unsplash, shown as
samples for this concept. They are not SPOORLINE's trips, guides or jeeps. Each was cropped to 1200x780 and saved as
WebP, with a 640 px copy.

| File | Photographer | Unsplash page | Place given on Unsplash |
|---|---|---|---|
| `jeep-elephant` | Tom Paisley (@tompaisley) | https://unsplash.com/photos/v2zEiziFb44 | Sri Lanka |
| `leopard-road` | Sach (@sach567) | https://unsplash.com/photos/EGU-t5V5ghU | Yala, Sri Lanka |
| `elephant-track` | Udara Karunarathna (@itsmepodda) | https://unsplash.com/photos/IHwt8DQk6gM | Sri Lanka |
| `herd-family` | Shyaman Prasad (@shyam_lab) | https://unsplash.com/photos/9nNKD9tA7tY | Udawalawe National Park |
| `lake-edge` | Roxanne Desgagnés (@roxannedesgagnes) | https://unsplash.com/photos/Jc-XDKM6bZk | Tissamaharama |
| `leopard-rock` | Tommaso Delton (@tommasodelton) | https://unsplash.com/photos/_sFOJHDmO6A | Yala National Park |

## Dot forms and stills

The elephant, leopard and pugmark dot forms (`assets/forms/*.bin`) were sculpted in code by `tools/forms.py` from
simple rounded shapes, and the stills (`assets/img/*.webp`, `assets/og.jpg`) were rendered from them by
`tools/stills.py` for this concept. They are not copies of any existing artwork or 3D model.

## Method

Built with the Compass Digital landing-page skill, which condenses guidance from voltagent/awesome-design-md,
pbakaus/impeccable, leonxlnx/taste-skill, heydamir/unslop (CC BY 4.0, Damir Sokolovsky),
vercel-labs/web-interface-guidelines, greensock/gsap, microsoft/playwright-cli, AgricIDaniel/claude-seo and
Graphify-Labs/graphify. No code from those repositories is included.
