# SPOORLINE handover

SPOORLINE is a fictional Compass Digital portfolio concept for a game-drive operator in Sri Lanka's dry zone.
Nothing is charged or confirmed on the page; the booking form builds a request the visitor sends to Compass Digital on WhatsApp or by email.

## Replace before a real launch

- Brand name: `SPOORLINE`, approved by Harsha on 2026-12-13 (`index.html` title, meta, JSON-LD, header, footer; `assets/og.jpg` via `tools/stills.py`).
- Contacts: `CONFIG` at the top of `script.js` holds Compass Digital's own WhatsApp, email, phone and city (Harsha's call on 2026-12-13: every landing page uses Compass Digital's details). They come from `mu-plugins/compass-contact.php` in compass-digital-site; change both together. Instagram is left out because that file still holds a placeholder profile.
- Sample data (`data-sample` in `index.html`): the three drive types and their hours, the list of parks, the "One jeep takes 1 to 6 people" limit in the form, and the times in the five journey stations.
- Photographs: the Sightings section shows six Unsplash photos (credits in `CREDITS.md` and under each photo), labelled as samples by independent photographers. A real operator should swap in their own jeeps, trackers and sightings (with consent and credit) and drop the sample notice. Stock photos must not pose as the operator's staff or vehicles.
- Logo: `assets/favicon.svg` is a placeholder pugmark mark.
- Canonical and Open Graph URLs assume `https://compass-safari.vercel.app/`. Change them with any custom domain.

## How it is built

- Static HTML, CSS and JS, no build step. `index.html`, `style.css`, `script.js`.
- 3D: three.js points morphing between six states, driven by GSAP ScrollTrigger. See `DESIGN.md`.
- Dot forms and stills: `python3 -I tools/forms.py` (numpy) sculpts `assets/forms/*.bin`; then `python3 -I tools/stills.py` (Pillow) renders the fallback stills and `assets/og.jpg` from them. The browser loads the same files, so change a shape in `tools/forms.py`.
- Bump `?v=` on `style.css` and `script.js` in `index.html` after editing them.
- Tests: `npm test` (Node 20+), also run by GitHub Actions on every push.
