'use strict';
const $ = selector => document.querySelector(selector);
const list = value => Array.isArray(value) ? value : [];
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = value => Number.isFinite(value) ? 'CA$' + value.toLocaleString('en-CA', {maximumFractionDigits:2}) : 'Not verified';
const safeUrl = value => { try { const u = new URL(value, location.href); return ['http:', 'https:'].includes(u.protocol) ? u.href : '#'; } catch { return '#'; } };
const link = (url, label, cls = '') => `<a href="${esc(safeUrl(url))}" class="${cls}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
const date = value => value ? new Date(value.length === 10 ? value + 'T12:00:00Z' : value).toLocaleDateString('en-CA', {month:'short', day:'numeric', year:'numeric', timeZone:'UTC'}) : 'Not verified';
const checked = value => value ? `${date(value)}${value.includes('T') ? ' at ' + new Date(value).toLocaleTimeString('en-CA', {hour:'2-digit', minute:'2-digit', timeZone:'UTC'}) + ' UTC' : ''}` : 'Not verified';
const bullets = values => `<ul>${list(values).map(value => `<li>${esc(value)}</li>`).join('')}</ul>`;
let data, options = [], selected = new Set(), galleryOption, galleryIndex = 0;
const combined = option => option.type === 'package' || option.flightsIncluded;
const stayCost = option => option.stay?.priceCADAllIn ?? option.stay?.priceCAD;
const flightCost = option => option.flightsIncluded ? 0 : option.flights?.priceCADFor2;
const colour = (value, cap) => value <= cap ? 'good' : value <= cap * 1.1 ? 'warn' : 'over';
const delta = difference => !Number.isFinite(difference) ? 'Budget difference not verified' : difference === 0 ? 'Exactly on budget' : `${money(Math.abs(difference))} ${difference < 0 ? 'under' : 'over'} budget`;
function meter(label, value, cap) {
  if (!Number.isFinite(value)) return `<div class="budget-meter"><div class="meter-label"><span>${esc(label)}</span><span>Not verified / ${money(cap)}</span></div></div>`;
  const status = colour(value, cap);
  return `<div class="budget-meter"><div class="meter-label"><span>${esc(label)}</span><span>${money(value)} / ${money(cap)}</span></div><div class="meter ${status}" role="meter" aria-label="${esc(label)} budget" aria-valuemin="0" aria-valuemax="${Math.max(cap,value)}" aria-valuenow="${value}" aria-valuetext="${money(value)} against ${money(cap)} budget"><span style="width:${Math.max(0,Math.min(value / cap * 100,100))}%"></span></div><p class="meter-note ${status}">${delta(value - cap)}</p></div>`;
}
function meters(option) {
  const b = data.meta.budgets;
  return combined(option) ? meter('Stay + flights', option.totalCAD, b.comboCAD) : meter('Stay, with listed mandatory costs', stayCost(option), b.stayCAD) + meter('Flights for two', flightCost(option), b.flightsCAD);
}
const ratings = option => `<div class="ratings">${list(option.ratings).map(r => `<div class="rating"><strong>${esc(r.score ?? 'Not verified')}</strong>${r.score != null ? '/' + esc(r.scale) : ''}<br>${link(r.url,r.source)}${r.count != null ? `<br>${Number(r.count).toLocaleString('en-CA')} reviews` : ''}</div>`).join('')}</div>`;
function card(option) {
  const rank = options.indexOf(option) + 1;
  const totalDelta = option.totalCAD - data.meta.budgets.comboCAD;
  return `<article class="option-card" id="${esc(option.id)}"><div class="card-image"><button data-gallery="${esc(option.id)}" data-index="0" aria-label="View photos of ${esc(option.name)}"><img src="${esc(safeUrl(option.images?.[0]?.url))}" alt="${esc(option.images?.[0]?.caption || option.name)}" width="800" height="600" loading="lazy"><span class="photo-label">${list(option.images).length} photos ↗</span></button><span class="rank" aria-label="Price rank ${rank}">${rank}</span></div><div class="card-body"><div class="card-meta"><span class="badge">${esc(option.type)}</span><span>${esc(option.operator)}</span>${data.picks.topPick?.id === option.id ? '<b>Top pick</b>' : ''}</div><h3>${esc(option.name)}</h3><p class="destination">${esc(option.destination)}, ${esc(option.country)}<br>${date(option.startDate)} to ${date(option.endDate)} · ${esc(option.nights)} nights</p><div class="price-row"><span class="price">${money(option.totalCAD)}</span><span>total for two<br>${option.flightsIncluded ? 'flights included' : 'stay + flights'}</span></div><p class="delta ${colour(option.totalCAD,data.meta.budgets.comboCAD)}">${delta(totalDelta)} overall</p>${meters(option)}<div class="card-actions">${link(option.bookingUrl, 'Check availability', 'button')}<button data-compare="${esc(option.id)}" aria-pressed="${selected.has(option.id)}">${selected.has(option.id) ? 'Selected' : '+ Compare'}</button></div></div><details class="option-detail"><summary>Photos, ratings &amp; the details</summary><div class="detail-content"><div class="thumbs">${list(option.images).map((img,i) => `<button data-gallery="${esc(option.id)}" data-index="${i}" aria-label="Open photo ${i+1}: ${esc(img.caption)}"><img src="${esc(safeUrl(img.url))}" alt="${esc(img.caption)}" width="400" height="300" loading="lazy"></button>`).join('')}</div><p class="small">${esc(option.images?.[0]?.credit)}. Open a photo for its credit and verification status.</p>${ratings(option)}<div class="detail-columns"><div><h4>Why it makes the list</h4>${bullets(option.pros)}</div><div><h4>Worth knowing</h4>${bullets(option.cons)}</div></div><h4>Room &amp; inclusions</h4><p>${esc(option.stay.roomType)}</p>${bullets(option.stay.includes)}<h4>Hidden costs</h4>${list(option.stay.hiddenCosts).length ? `<ul>${option.stay.hiddenCosts.map(c => `<li><b>${esc(c.label)}:</b> ${money(c.amountCAD)} · ${c.mandatory ? 'mandatory' : 'optional'} · ${c.includedInPriceCAD ? 'already in the base stay price' : c.mandatory ? 'not in base price; check all-in stay total' : 'extra if chosen'}</li>`).join('')}</ul>` : '<p>No additional costs listed. This is not confirmation that none apply.</p>'}<p class="small">Base stay: ${money(option.stay.priceCAD)}. All-in stay: ${money(stayCost(option))}. ${option.stay.currency !== 'CAD' ? `Original price: ${esc(option.stay.priceOriginal)} ${esc(option.stay.currency)}, at ${esc(option.stay.fxRate)} CAD per unit.` : ''}</p>${option.flights ? `<h4>Flights</h4><p>${esc(option.flights.from)} → ${esc(option.flights.to)} · ${esc(option.flights.airlines)} · ${option.flights.nonstop ? 'Nonstop' : 'Connection or stops'}</p><p>${esc(option.flights.fareNote)}</p>${option.flights.driveNote ? `<p>${esc(option.flights.driveNote)}</p>` : ''}<p class="source-line">${link(option.flights.url,'Flight source')} · Checked ${checked(option.flights.checkedAt)}</p>` : `<p>${option.flightsIncluded ? 'Flights are included in the package price.' : 'Flight details not verified.'}</p>`}<h4>Notes</h4>${bullets(option.notes)}${list(option.notVerified).length ? '<h4>Not verified</h4>' + bullets(option.notVerified) : ''}<p class="source-line">${link(option.stay.url,option.stay.source || 'Stay source')} · Checked ${checked(option.stay.checkedAt)}</p></div></details></article>`;
}
function renderOptions() {
  const type = $('#type').value, destination = $('#destination').value, under = $('#under').checked, sort = $('#sort').value;
  const shown = options.filter(o => (!type || o.type === type) && (!destination || destination === 'region:' + o.region || destination === 'destination:' + o.destination) && (!under || o.budget?.underBoth === true));
  const value = o => sort === 'stay' ? (combined(o) ? o.totalCAD : stayCost(o)) : sort === 'flights' ? flightCost(o) : o.totalCAD;
  shown.sort((a,b) => (value(a) ?? Infinity) - (value(b) ?? Infinity));
  $('#result-count').textContent = `${shown.length} of ${options.length} trips · Rank numbers always reflect total trip cost${sort === 'stay' ? ' · Packages use the combined price' : sort === 'flights' ? ' · Included flights sort as CA$0; their cost is part of the package' : ''}`;
  $('#option-list').innerHTML = shown.length ? shown.map(card).join('') : '<p class="empty">No trips fit these filters. Reset them to see the full shortlist.</p>';
}
function updateSelection() {
  document.querySelectorAll('[data-compare]').forEach(button => { const yes = selected.has(button.dataset.compare); button.setAttribute('aria-pressed', String(yes)); button.textContent = yes ? 'Selected' : '+ Compare'; });
  $('#compare-tray').hidden = !selected.size;
  $('#compare-status').textContent = `${selected.size} of 4 trips selected${selected.size === 1 ? '. Add one more to compare.' : ''}`;
  $('#open-compare').disabled = selected.size < 2;
}
function openComparison() {
  const chosen = options.filter(o => selected.has(o.id));
  $('#compare-grid').style.setProperty('--cols', chosen.length);
  $('#compare-grid').innerHTML = chosen.map(o => `<article class="compare-item"><img src="${esc(safeUrl(o.images[0]?.url))}" alt="${esc(o.images[0]?.caption || o.name)}" width="400" height="300"><span class="badge">${esc(o.type)}</span><h3>${esc(o.name)}</h3><dl><dt>Total for two</dt><dd class="price">${money(o.totalCAD)}</dd><dt>Stay</dt><dd>${combined(o) ? 'Part of combined package price' : money(stayCost(o))}</dd><dt>Flights</dt><dd>${o.flightsIncluded ? 'Included' : money(flightCost(o))}</dd><dt>Destination &amp; dates</dt><dd>${esc(o.destination)}<br>${date(o.startDate)} to ${date(o.endDate)}<br>${esc(o.nights)} nights</dd><dt>Budget fit</dt><dd>${meters(o)}</dd><dt>Ratings</dt><dd>${ratings(o)}</dd><dt>Advantages</dt><dd>${bullets(o.pros)}</dd><dt>Trade-offs</dt><dd>${bullets(o.cons)}</dd><dt>Hidden costs</dt><dd>${bullets(list(o.stay.hiddenCosts).map(c => c.label + ': ' + money(c.amountCAD) + (c.mandatory ? ' (mandatory)' : ' (optional)')))}</dd><dt>Checked</dt><dd>${checked(o.stay.checkedAt)}<br>${link(o.stay.url, 'Stay source')}</dd></dl>${link(o.bookingUrl,'Check availability','button')}</article>`).join('');
  $('#compare-dialog').showModal();
}
function showGallery() {
  const img = galleryOption.images[galleryIndex];
  $('#gallery-title').textContent = galleryOption.name;
  $('#gallery-image').src = safeUrl(img.url);
  $('#gallery-image').alt = img.caption || galleryOption.name;
  $('#gallery-caption').textContent = `${galleryIndex + 1} / ${galleryOption.images.length} · ${img.caption || galleryOption.name}`;
  $('#gallery-credit').textContent = `${img.credit || 'Credit not provided'} · ${img.verified ? 'Image verified by researcher' : 'Image not verified; representative or placeholder only'}`;
}
function moveGallery(step) { galleryIndex = (galleryIndex + step + galleryOption.images.length) % galleryOption.images.length; showGallery(); }
function renderFlights() {
  const groups = new Map();
  list(data.flightLegs).forEach(flight => { if (!groups.has(flight.to)) groups.set(flight.to, []); groups.get(flight.to).push(flight); });
  $('#flight-list').innerHTML = [...groups].map(([airport,flights]) => {
    const destinations = [...new Set(options.filter(o => o.gatewayAirport === airport).map(o => o.destination))];
    return `<div class="flight-group"><h3>${esc(destinations.join(' / ') || airport)} <span class="small">${esc(airport)}</span></h3>${flights.map(f => `<article class="flight-row"><div class="flight-route">${esc(f.from)} → ${esc(f.to)}<p>${date(f.outDate)} to ${date(f.backDate)}</p></div><div><p>${esc(f.airlines)} · ${f.nonstop ? 'Nonstop' : 'Connection or stops'}</p><p>${esc(f.fareNote)}</p><p class="small">Checked ${checked(f.checkedAt)}</p></div><div><p class="price">${money(f.priceCADFor2)}</p><p>round trip, two adults</p>${link(f.url,'Check fare')}</div></article>`).join('')}</div>`;
  }).join('') || '<p>No standalone flight quotes have been verified.</p>';
}
async function init() {
  try {
    const response = await fetch('data/options.json');
    if (!response.ok) throw new Error('Research data unavailable');
    data = await response.json();
    options = list(data.options).sort((a,b) => a.totalCAD - b.totalCAD);
    $('#sample-banner').hidden = data.meta.sample !== true;
    const b = data.meta.budgets;
    $('#budget-rule').textContent = `${money(b.stayCAD)} stay + ${money(b.flightsCAD)} flights per couple`;
    $('#travel-window').textContent = `${date(data.meta.window.start)} to ${date(data.meta.window.end)} · TWO PEOPLE`;
    const pick = options.find(o => o.id === data.picks.topPick?.id) || options[0];
    if (pick) $('#hero-pick').innerHTML = `<img src="${esc(safeUrl(pick.images?.[0]?.url))}" alt="${esc(pick.images?.[0]?.caption || pick.name)}" width="1000" height="1000" fetchpriority="high"><div class="hero-pick-info"><p>OUR TOP PICK · ${esc(pick.destination)}</p><h2>${esc(pick.name)}</h2><p>${esc(data.picks.topPick?.rationale || pick.pros?.[0])}</p><span class="price">${money(pick.totalCAD)}</span> <span class="small">for two</span><a href="#${esc(pick.id)}">Take a closer look ↗</a><p class="small">${esc(pick.images?.[0]?.credit)}</p></div>`;
    $('#destination').insertAdjacentHTML('beforeend', `<optgroup label="Regions">${[...new Set(options.map(o => o.region))].sort().map(r => `<option value="region:${esc(r)}">${esc(r)}</option>`).join('')}</optgroup><optgroup label="Destinations">${[...new Set(options.map(o => o.destination))].sort().map(r => `<option value="destination:${esc(r)}">${esc(r)}</option>`).join('')}</optgroup>`);
    $('#pick-list').innerHTML = [['topPick','Top pick'],['bestCruise','Best cruise'],['bestPackage','Best package']].map(([key,label]) => { const p = data.picks[key], o = options.find(o => o.id === p?.id); return o ? `<article class="pick-row"><div><p class="section-label">${label}</p><a href="#${esc(o.id)}">${esc(o.name)} ↗</a><p>${money(o.totalCAD)} for two · ${esc(o.nights)} nights</p></div><p>${esc(p.rationale)}</p></article>` : `<article class="pick-row"><h3>${label}</h3><p>${esc(p?.rationale || 'No verified selection yet.')}</p></article>`; }).join('');
    $('#glossary').innerHTML = list(data.hiddenCostsGlossary).map(g => `<details><summary>${esc(g.label)}</summary><p>${esc(g.text)}</p></details>`).join('');
    $('#sources').innerHTML = list(data.sources).map(s => link(s.url,s.label)).join('');
    $('#not-verified').innerHTML = bullets(data.notVerified);
    $('#methodology-text').innerHTML = `<p>Compare the cost for two people, not a headline per-person fare. Standalone trips use the all-in stay price plus the listed round-trip flights. Optional extras are not automatically included.</p><p>Stay target: ${money(b.stayCAD)}. Flight target: ${money(b.flightsCAD)}. Packages use one ${money(b.comboCAD)} combined budget because their flight and stay prices cannot be separated reliably. For packages, the budget-only filter uses this combined ceiling.</p><p>Green means at or under budget; amber means up to 10% over; red means more than 10% over. Rank numbers always refer to total trip cost, even when you filter or sort.</p><p>Currency conversion: US$1 = ${money(data.meta.fx.usdToCad)}. ${link(data.meta.fx.source,'Exchange-rate source')}. Prices can change before checkout. A source timestamp records when the researcher checked, not a fare guarantee.</p>${data.meta.sample ? '<p><b>This is sample data.</b> Prices, ratings, rationale and imagery are layout fixtures, not researched recommendations.</p>' : ''}`;
    $('#research-date').textContent = `${data.meta.sample ? 'Sample prepared' : 'Researched'} ${checked(data.meta.researchedAt)} · All prices CAD for two`;
    $('#previous-guide').href = safeUrl(data.meta.previousGuideUrl);
    renderOptions(); renderFlights();
  } catch (error) {
    console.error(error);
    $('#option-list').innerHTML = '<p role="alert">The trip data could not load. Please reload the page, or <a href="data/options.json">open the research file</a>.</p>';
    $('#hero-pick').innerHTML = '<p style="padding:24px">Trip data is temporarily unavailable.</p>';
  }
}
$('#filters').addEventListener('submit', event => event.preventDefault());
$('#filters').addEventListener('change', renderOptions);
$('#filters').addEventListener('reset', () => setTimeout(renderOptions,0));
document.addEventListener('click', event => {
  const compare = event.target.closest('[data-compare]');
  if (compare) { const id = compare.dataset.compare; if (selected.has(id)) selected.delete(id); else if (selected.size < 4) selected.add(id); else { $('#compare-status').textContent = 'Four selected. Remove one before adding another.'; return; } updateSelection(); }
  const gallery = event.target.closest('[data-gallery]');
  if (gallery) { galleryOption = options.find(o => o.id === gallery.dataset.gallery); galleryIndex = Number(gallery.dataset.index); if (galleryOption?.images?.length) { showGallery(); $('#gallery-dialog').showModal(); } }
  const close = event.target.closest('[data-close]');
  if (close) $('#' + close.dataset.close).close();
  const anchor = event.target.closest('a[href^="#"]');
  if (anchor && options.some(o => '#' + o.id === anchor.getAttribute('href'))) { $('#filters').reset(); $('#type').value = ''; $('#destination').value = ''; $('#under').checked = false; renderOptions(); }
});
$('#open-compare').addEventListener('click',openComparison);
$('#clear-compare').addEventListener('click',() => { selected.clear(); updateSelection(); });
$('#gallery-prev').addEventListener('click',() => moveGallery(-1));
$('#gallery-next').addEventListener('click',() => moveGallery(1));
$('#gallery-dialog').addEventListener('keydown',event => { if (event.key === 'ArrowRight') moveGallery(1); if (event.key === 'ArrowLeft') moveGallery(-1); });
init();
