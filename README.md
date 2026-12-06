# Budget Escape

Static, mobile-first travel comparison for February 13 to 20, 2027. Vanilla HTML, CSS and JavaScript, with no build step.

## Research

64 researched options (42 all-inclusive, 9 cruises, 13 room only) and 59 flight quotes in `data/options.json`. Prices are CAD for two adults. The hero uses the top pick and its downloaded photograph. Research timestamps, sources and unresolved checks are visible on the page.

Separate stays use CA$1,500 stay and CA$600 flight ceilings. Packages have one CA$2,100 combined ceiling. Two cruises have unpriced flights: they display stay-only costs and sort last in every mode. Overall price rank does not change with filters. Limited imagery or rating coverage produces validator warnings, not invented evidence.

## Preview and validate

Run `python3 -m http.server 8765`, then open http://localhost:8765.
Run `node scripts/validate.mjs` to check required fields, image files, price arithmetic, pick references and prohibited punctuation. Unpriced-flight totals and deltas may be null. At least two images and one rating are required; fewer than three images or two ratings produces a warning.

Images are already downloaded. `scripts/fetch-images.mjs` is retained for future research updates, not required for deployment. The social preview is a real 1200 x 630 JPEG of the top pick.

## Interaction

The "All-inclusive only" toggle is on by default: it shows all-inclusive resorts and packages plus cruises (badged "Food incl., drinks extra") and hides room-only hotels. Rank numbers, counts and picks follow the toggle. Every card carries an inclusions line. 3-night trips sort after 4 and 5 nights.

Filter by type, region, country and budget fit. Sort by total, stay or flight cost. Flight quotes group by destination airport, sort by price and filter by origin. Expand notes for fare and timing caveats. Select two to four trips for the comparison dialog. Photo galleries support arrow keys and Escape. Dialogs use native focus handling.

## Deployment

GitHub Pages serves the main branch root at https://arnauvgilotra.github.io/budget-escape-feb-2027/. Push main and confirm the Pages build and live JSON. Live browser QA captures are in `../site-qa/`. The separate Mexico guide is not modified.
