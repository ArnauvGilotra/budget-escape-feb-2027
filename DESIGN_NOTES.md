# Budget Escape design notes

## Identity

Deep navy #15273c, sunlit yellow #ffdc62, cool paper #f4f5f0. Space Grotesk headlines and prices; DM Sans for copy and controls. This is intentionally separate from the reference guide's teal, coral, Fraunces and Inter. System sans-serif fallback keeps it usable without Google Fonts.

The travel ticket is the organising idea: the budget is printed on the ticket, not hidden behind an aspirational photograph. The two budget bars are the signature element. A split hero pairs the ticket with the top pick; the shortlist uses a consistent photo, price and budget rhythm. On phones, the readable ticket leads and cards stack.

## Inventory and argument

1. Two travellers, with all prices explicitly for two.
2. A fixed February 13 to 20 travel window, with varied trip lengths.
3. Separate CA$1,500 stay and CA$600 flight ceilings.
4. A CA$2,100 combined package ceiling.
5. Three trip types: cruise, package, hotel.
6. Airports and fare rules matter as much as destination labels.
7. Rank means the total cost, not paid placement.
8. Hidden fees can change the winner.
9. Every source has a check time, and uncertain details stay visible.
10. Primary job: filter, compare two to four options, inspect evidence, then open booking.

Hero: one top pick with its total. Shortlist: costs reconciled against budgets. Picks: rationale, not just badges. Flights: route and baggage caveats alongside fares. Costs and research: enough evidence to challenge the recommendation.

## Design process

Applied the design-taste-frontend skill for visual direction, Tagore for plain-language copy, browser-automation for live QA and GitHub for deployment. Dealt direction: page-is-the-object. Kept the requested navy and yellow identity. Adapted the ticket composition to the explicit requirement for a ranked interactive research guide. User requirements for rank numbers, detailed comparisons and researched imagery take priority over decorative blueprint rules. No visual motion is necessary to understand the data; reduced-motion preference is supported.

The guide now uses 64 researched options (round 2 added all-inclusive packages, an inclusions line on every card, and an all-inclusive toggle that hides room-only hotels by default) with downloaded property and ship photographs, four editorial picks and 59 flight quotes. The top pick supplies the hero and social preview. Research gaps remain collapsed but accessible. Limited coverage is explicit rather than filled with invented evidence.

## Budget semantics and accessibility

Green: at or under ceiling. Amber: above ceiling by at most 10%. Red: more than 10% above. Text gives the exact difference so colour is never the only signal. Bars clamp to full width for over-budget prices; the exact number remains visible and accessible. Package prices are not falsely divided into stay and flight components.

Native dialog focus handling, Escape dismissal, keyboard gallery navigation, visible focus, labelled selects and alt text. Mobile comparison remains side by side in a horizontally scrollable region. Research loading errors have a visible message and a link to raw data. Prices and display fields are escaped; external links allow only HTTP and HTTPS.

## Copy self-audit

Specific budgets and dates carry the pitch. No invented urgency, unsupported verification claims, inflated travel promises or decorative jargon. The text states what is included, what is unknown and what to check. Tagore editorial score: 65/80. Biggest limitation: fares can change, and unresolved checks remain visible.

## Live QA

Verified live at exact viewport widths 390 and 1440 using an isolated context connected to the managed Chrome browser. Fixed intrinsic image heights overriding the intended mobile aspect ratio and increased mobile hero image space. Filters, budget-only selection, sort order, four-way comparison, gallery buttons and keyboard navigation passed. No horizontal page overflow or browser errors. Full-page captures and a rerunnable browser QA script are in ../site-qa/.

## Final real-data pass

Unpriced flights are never treated as zero. Those cruises sort last and show stay-only pricing and meters. Flight-date mismatches get an amber badge, with itinerary notes in the details. Packages keep a single combined meter. Independent region and country filters, four picks, origin-filtered flight groups and collapsed research gaps support the expanded dataset. The hero reserves visible photo space above its longer researched rationale.
