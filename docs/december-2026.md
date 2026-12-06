# December 2026 seasonal layer

The design keeps the bright Black Drink website and adds restrained jade, cranberry and champagne accents, native animated glass-like spheres, soft light and gentle canvas snowfall. There is no religious imagery, new product claim, font service, animation library or remote media dependency.

## Preserved production version

- Annotated GitHub tag: `zubrex-evergreen-pre-december-2026`.
- Exact production commit preserved: `c0d4aed82988d27ccfe24f105df324ef2114fd88`.
- The tag was pushed and its peeled commit verified before seasonal work began. It includes the current enquiry form and email-copy behaviour.

## Calendar and motion behaviour

`holy-elixir/december.js` enables the layer from **1 December 2026 at 00:00 IST** until **1 January 2027 at 00:00 IST**, using explicit `+05:30` timestamps and the visitor device clock. Outside that window it leaves all seasonal elements hidden and the original theme active. An expiry timer and visibility check also remove the layer in a page that stays open into January. No scheduled deployment or automation is required for the visual fallback.

Seasonal elements start hidden in the generated HTML. Without JavaScript, the evergreen site remains available. All seasonal CSS is scoped to `html.december-season`. The optional Diwali build does not load or inject the December layer.

The visitor can pause all seasonal motion; the choice is held in session storage for navigation in that tab. The existing product-image slideshow has its own control. Reduced-motion users receive static seasonal accents without snowfall or animated ornaments. Hidden pages stop animation work. Canvas resolution is capped at 1.75 device-pixel ratio, and particle counts are limited to 24 on narrow screens and 52 on larger screens, drawing at up to 30 frames per second. Decorative layers cannot intercept clicks or receive focus.

## Source and checks

- `templates/december-edition.html`: the optional homepage edition panel.
- `templates/december-effects.html`: shared decorative canvas and motion button.
- `holy-elixir/december.css`: isolated seasonal presentation and native CSS animation.
- `holy-elixir/december.js`: calendar, snowfall, pause and accessibility lifecycle.
- `scripts/build-pages.py`: links and generates the layer without changing the evergreen hero template or core interaction script.

Run:

```powershell
python scripts/build-pages.py
python scripts/check-site.py
python scripts/check-catalog.py
node scripts/check-december.cjs
node --check holy-elixir/december.js
```

The VM checks exercise exact calendar boundaries, open-tab expiry, particle drawing, playback and stored preference, reduced-motion changes, visibility, unavailable canvas and blocked storage. Browser review covers desktop and 320px layout, actual visible motion, pause across navigation, search access and the enquiry page. Do not submit a test enquiry to the live business form.

## Full source fallback if needed

The automatic calendar gate is the normal January transition. For a deliberate full source restore, create a review branch from the current production branch and restore the website source from the preserved tag:

```powershell
git fetch origin staging --tags
git switch -c codex/restore-evergreen origin/staging
git restore --source=zubrex-evergreen-pre-december-2026 -- holy-elixir scripts templates styles netlify.toml README.md
python scripts/check-site.py
python scripts/check-catalog.py
git diff --check
```

Review the diff before committing and creating a PR against `staging`; that branch publishes production. A full tag restore also restores any later changes in the named paths, so choose a narrower seasonal revert when later work needs to be retained. Follow the usual approved production release workflow. No history rewrite or force push is needed.
