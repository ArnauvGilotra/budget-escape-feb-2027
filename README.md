# Budget Escape

Static, mobile-first comparison guide for February 13 to 20, 2027. Vanilla HTML, CSS and JavaScript. No build step or runtime dependencies.

## Preview locally

Run `python3 -m http.server 8765` from this directory, then open http://localhost:8765. Fetching JSON requires HTTP rather than opening index.html directly.

## Replace the sample data

Replace `data/options.json` using the contract at `../research/DATA_SHAPE.md`. Set `meta.sample` to false only when the research is ready. The sample banner disappears automatically. All four sample options, their prices, ratings, dates and rationales are illustrative, not researched offers. The images are original placeholder illustrations, not actual property photographs.

The browser renders and filters the file directly. IDs must be unique kebab-case strings. Packages use their combined total against CA$2,100. Their flight cost sorts as zero when flights are included, with an explanation in the UI. Rank numbers are always the overall ascending total-price rank.

## Scripts

Requires Node 26. Image processing also requires macOS `sips`.

- `node scripts/fetch-images.mjs`: download remote images, convert to JPG, resize widths above 1600px, update URLs in JSON, retain credits. Local URLs are skipped, so repeat runs are safe. Failed downloads keep the remote URL and cause a nonzero exit code. JSON writes are atomic.
- `node scripts/validate.mjs`: validate required option fields, local images, price arithmetic, pick references and prohibited punctuation. Nonzero exit on failure.

## Deploy

GitHub Pages serves the main branch root. Commit and push updates to main. The public repository is https://github.com/ArnauvGilotra/budget-escape-feb-2027 and the live site is https://arnauvgilotra.github.io/budget-escape-feb-2027/.

Gallery: click a photo, use the arrow buttons or keyboard arrows; Escape closes it. Compare: select two to four trips, then use the bottom tray. Native dialogs trap focus and restore focus on close. The comparison scrolls horizontally on narrow screens.

OG image: `img/og.jpg`, 1200 x 630. Update this independently if the guide's identity changes. The Mexico guide was used as a read-only reference and has not been modified.
