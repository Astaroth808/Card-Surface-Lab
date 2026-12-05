# Card Surface Lab

A free, browser-based texture studio for trading-card style artwork. Build editable masks over your art, fill them with vector line textures, Dot Maps or your own freehand patterns, and export aligned 1200 DPI PNG layers or print sheets for UV, inkjet and print-and-cut workflows.

Everything runs in the browser. Artwork is never uploaded, and there is no account, watermark or paid export.

**Live site:** _added after the first Vercel deployment_

## Features

**Mask**
- 11 selection tools: Magic Wand, Color Range, Tone Mask, Smart Box, Rectangle, Circle/Ellipse, Lasso Pen (editable anchors, edge snapping), Free Lasso, Brush, Smart Brush, Eraser
- Refine edge (grow, shrink, smooth, fill holes, remove specks), invert, "select outside next shape", internal mask copy/paste
- Layers with folders, lock, visibility, rename, drag reorder, duplicate, "merge masks" and "merge + keep textures"
- Import aligned images as artwork or as masks (alpha, dark marks, light marks)
- Artwork bleed trimming with automatic bleed detection

**Design**
- 33 vector line patterns, from parallel hatching to guilloché, Hilbert curves, animal skins and optical interference, with a searchable pattern browser
- Per-pattern controls, card-shading modulation (lines thicken in shadows), Fine/Balanced/Bold quick detail, seeds and UV-printer starting presets
- Dot Map: brightness-driven stochastic dots with Floyd–Steinberg, Atkinson, blue-noise, Bayer, random and AM halftone methods
- Per-layer colour adjustments
- 14 freehand pattern tools: pen, rake, hatch, zigzag, wave, loops, scale trail, bead trail, stipple spray, contour echo, spirograph, flow-field guides, pattern patches and a stroke eraser, plus mirror, radial and kaleidoscope symmetry
- Texture presets (built-in and your own), undo/redo with a clickable history panel

**Export**
- Transparent PNG per visible layer on one registered frame, with DPI metadata (600–1440 DPI), edge-pixel bleed and crisp 1-bit edges
- Print sheets: Letter, Legal, Tabloid, A4, A3 or custom pages; auto-fit grid; margin, corner or full cut guides; Silhouette-style registration marks; PDF, per-layer PNG sheets and an SVG cut template
- Card-size presets with mm/in units, saved defaults, and an editable project file (`.cardlab.json`) with optional local crash recovery

**Look and feel**
- Interactive holo card effects showcase on the landing page
- Five themes: System, Light, Dark, Pixel art and Future Tokyo, remembered per browser

## Use it

Open `index.html` in any modern browser, or visit the live site. No install or build step is needed to use it.

## Develop

The site is a single self-contained `index.html` built from the files in `src/`:

```
src/template.html   markup and styles
src/js/*.js         engine and UI modules
build.py            inlines the scripts into index.html
```

Edit files in `src/`, then run `python build.py` to regenerate `index.html`. `DEBUG=1 python build.py` writes a test build with a `window.__CSL` hook to `dist-debug/`.

## Deploy

The repository is plain static HTML. On Vercel, import the repo with no framework and no build command; every push to `main` redeploys. It also works on GitHub Pages or any static host.

## Credits

- Holo card effect on the landing page adapted from [Card-Effecta](https://github.com/Astaroth808/Card-Effecta) (public domain).
- Inspired by the workflow of Card Texture Studio. This project shares no code or assets with it.

## Disclaimer

Card Surface Lab is an independent tool and is not affiliated with, endorsed by or sponsored by Wizards of the Coast, The Pokémon Company, Nintendo, Konami, Bandai or any other card publisher. Use it for original artwork, custom projects and playtesting. Do not use it to reproduce or counterfeit cards, or to print artwork you don't have the rights to.

## License

MIT © 2026 Astaroth808
