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
const INCL = {'all-inclusive': {label:'Food + drinks included', badge:'All-inclusive', cls:'incl-ai'}, cruise: {label:'Food incl., drinks extra', badge:'Food incl., drinks extra', cls:'incl-cruise'}, 'room-only': {label:'Room only, no food', badge:'Room only, no food', cls:'incl-room'}};
const incl = option => INCL[option.includes] || INCL['room-only'];
const aiOnly = () => $('#ai')?.checked !== false;
const eligible = () => aiOnly() ? options.filter(o => o.includes !== 'room-only') : options;
const inclLine = option => `<p class="incl-line ${incl(option).cls}"><b>${esc(incl(option).label)}</b>${option.stay?.mealPlan ? ' · ' + esc(option.stay.mealPlan) : ''}${option.drinksPackage?.cadFor2 ? ` · drinks package about ${money(option.drinksPackage.cadFor2)} for two` : option.type === 'cruise' ? ' · soda, alcohol and specialty dining cost extra' : ''}${option.nights < 4 ? ' · <span class="nights-warning">only ' + esc(option.nights) + ' nights</span>' : ''}</p>`;
const rankOrder = (a,b) => Number(unpriced(a)) - Number(unpriced(b)) || Number((a.nights ?? 4) < 4) - Number((b.nights ?? 4) < 4) || (a.totalCAD ?? Infinity) - (b.totalCAD ?? Infinity);
const unpriced = option => option.budget?.flightsNotPriced === true || !Number.isFinite(option.totalCAD);
const displayPrice = option => money(unpriced(option) ? stayCost(option) : option.totalCAD);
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
  return combined(option) ? meter('Stay + flights', option.totalCAD, b.comboCAD) : meter('Stay, with listed mandatory costs', stayCost(option), b.stayCAD) + (unpriced(option) ? '' : meter('Flights for two', flightCost(option), b.flightsCAD));
}
const ratings = option => `<div class="ratings">${list(option.ratings).map(r => `<div class="rating"><strong>${esc(r.score ?? 'Not verified')}</strong>${r.score != null ? '/' + esc(r.scale) : ''}<br>${link(r.url,r.source)}${r.count != null ? `<br>${Number(r.count).toLocaleString('en-CA')} reviews` : ''}</div>`).join('')}</div>`;
function card(option) {
  const rank = eligible().indexOf(option) + 1;
  const totalDelta = unpriced(option) ? null : option.totalCAD - data.meta.budgets.comboCAD;
  return `<article class="option-card" id="${esc(option.id)}"><div class="card-image"><button data-gallery="${esc(option.id)}" data-index="0" aria-label="View photos of ${esc(option.name)}"><img src="${esc(safeUrl(option.images?.[0]?.url))}" alt="${esc(option.images?.[0]?.caption || option.name)}" width="800" height="600" loading="lazy"><span class="photo-label">${list(option.images).length} photos ↗</span></button><span class="rank" aria-label="Price rank ${rank}">${rank}</span></div><div class="card-body"><div class="card-meta"><span class="badge">${esc(option.type)}</span><span class="badge ${incl(option).cls}">${esc(incl(option).badge)}</span>${option.nights < 4 ? `<span class="badge nights-badge">${esc(option.nights)} nights only</span>` : ''}<span>${esc(option.operator)}</span>${data.picks.topPick?.id === option.id ? '<b>Top pick</b>' : ''}</div>${option.flights?.datesMatch === false ? '<span class="badge date-warning">flight dates differ</span>' : ''}<h3>${esc(option.name)}</h3><p class="destination">${esc(option.destination)}, ${esc(option.country)}<br>${date(option.startDate)} to ${date(option.endDate)} · ${esc(option.nights)} nights</p>${inclLine(option)}<div class="price-row"><span class="price">${displayPrice(option)}</span><span>${unpriced(option) ? 'stay for two<br>flights not priced' : 'total for two<br>' + (option.flightsIncluded ? 'flights included' : 'stay + flights')}</span></div><p class="delta ${unpriced(option) ? '' : colour(option.totalCAD,data.meta.budgets.comboCAD)}">${unpriced(option) ? 'stay only' : delta(totalDelta) + ' overall'}</p>${meters(option)}<div class="card-actions">${link(option.bookingUrl, 'Check availability', 'button')}<button data-compare="${esc(option.id)}" aria-pressed="${selected.has(option.id)}">${selected.has(option.id) ? 'Selected' : '+ Compare'}</button></div></div><details class="option-detail"><summary>Photos, ratings &amp; the details</summary><div class="detail-content"><div class="thumbs">${list(option.images).map((img,i) => `<button data-gallery="${esc(option.id)}" data-index="${i}" aria-label="Open photo ${i+1}: ${esc(img.caption)}"><img src="${esc(safeUrl(img.url))}" alt="${esc(img.caption)}" width="400" height="300" loading="lazy"></button>`).join('')}</div><p class="small">${esc(option.images?.[0]?.credit)}. Open a photo for its credit and verification status.</p>${ratings(option)}<div class="detail-columns"><div><h4>Why it makes the list</h4>${bullets(option.pros)}</div><div><h4>Worth knowing</h4>${bullets(option.cons)}</div></div><h4>Room &amp; inclusions</h4><p>${esc(option.stay.roomType)}</p>${bullets(option.stay.includes)}<h4>Hidden costs</h4>${list(option.stay.hiddenCosts).length ? `<ul>${option.stay.hiddenCosts.map(c => `<li><b>${esc(c.label)}:</b> ${money(c.amountCAD)} · ${c.mandatory ? 'mandatory' : 'optional'} · ${c.includedInPriceCAD ? 'already in the base stay price' : c.mandatory ? 'not in base price; check all-in stay total' : 'extra if chosen'}</li>`).join('')}</ul>` : '<p>No additional costs listed. This is not confirmation that none apply.</p>'}<p class="small">Base stay: ${money(option.stay.priceCAD)}. All-in stay: ${money(stayCost(option))}. ${option.stay.currency !== 'CAD' ? `Original price: ${esc(option.stay.priceOriginal)} ${esc(option.stay.currency)}, at ${esc(option.stay.fxRate)} CAD per unit.` : ''}</p>${flightDetails(option)}<h4>Notes</h4>${bullets(option.notes)}${list(option.notVerified).length ? '<h4>Not verified</h4>' + bullets(option.notVerified) : ''}<p class="source-line">${link(option.stay.url,option.stay.source || 'Stay source')} · Checked ${checked(option.stay.checkedAt)}</p></div></details></article>`;
}
function renderPicks() {
  const keys = [['topPick','Top pick'],['bestPackage','Best all-inclusive package'],['bestCruise','Best cruise'],['bestSeparate','Best all-inclusive with your own flights'],['bestRoomOnly','If you drop all-inclusive']];
  $('#pick-list').innerHTML = keys.map(([key,label]) => { const p = data.picks[key], o = options.find(o => o.id === p?.id); if (!p) return ''; if (o && aiOnly() && o.includes === 'room-only') return ''; return o ? `<article class="pick-row"><div><p class="section-label">${label}</p><a href="#${esc(o.id)}">${esc(o.name)} ↗</a><p>${displayPrice(o)} ${unpriced(o) ? 'stay only, flights not priced' : 'for two'} · ${esc(o.nights)} nights · ${esc(incl(o).label)}</p></div><p>${esc(p.rationale)}</p></article>` : `<article class="pick-row"><div><p class="section-label">${label}</p><h3>Nothing verified yet</h3></div><p>${esc(p?.rationale || 'No verified selection yet.')}</p></article>`; }).join('');
}
function renderOptions() {
  const region = $('#region').value;
  const type = $('#type').value, destination = $('#destination').value, under = $('#under').checked, sort = $('#sort').value;
  const pool = eligible();
  const shown = pool.filter(o => (!type || o.type === type) && (!region || o.region === region) && (!destination || destination === o.country) && (!under || o.budget?.underBoth === true));
  const value = o => sort === 'stay' ? (combined(o) ? o.totalCAD : stayCost(o)) : sort === 'flights' ? flightCost(o) : o.totalCAD;
  shown.sort((a,b) => Number(unpriced(a)) - Number(unpriced(b)) || Number((a.nights ?? 4) < 4) - Number((b.nights ?? 4) < 4) || (value(a) ?? Infinity) - (value(b) ?? Infinity));
  const hits = pool.filter(o => o.budget?.underBoth).length, hidden = options.length - pool.length;
  $('#result-count').textContent = `${shown.length} of ${pool.length} ${aiOnly() ? 'all-inclusive and cruise trips' : 'trips'} · ${hits} of ${pool.length} hit both budgets${hidden ? ` · ${hidden} room-only hotels hidden by the all-inclusive toggle` : ''} · Ranked by total cost; 3-night trips sort after 4 and 5 nights${sort === 'stay' ? ' · Packages use the combined price' : sort === 'flights' ? ' · Included flights sort as CA$0; their cost is part of the package' : ''}`;
  renderPicks();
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
  $('#compare-grid').innerHTML = chosen.map(o => `<article class="compare-item"><img src="${esc(safeUrl(o.images[0]?.url))}" alt="${esc(o.images[0]?.caption || o.name)}" width="400" height="300"><span class="badge">${esc(o.type)}</span> <span class="badge ${incl(o).cls}">${esc(incl(o).badge)}</span><h3>${esc(o.name)}</h3>${inclLine(o)}<dl><dt>${unpriced(o) ? 'Stay for two (flights not priced)' : 'Total for two'}</dt><dd class="price">${displayPrice(o)}</dd><dt>Stay</dt><dd>${combined(o) ? 'Part of combined package price' : money(stayCost(o))}</dd><dt>Flights</dt><dd>${o.flightsIncluded ? 'Included' : unpriced(o) ? 'flights not priced' : money(flightCost(o))}</dd><dt>Destination &amp; dates</dt><dd>${esc(o.destination)}<br>${date(o.startDate)} to ${date(o.endDate)}<br>${esc(o.nights)} nights</dd><dt>Budget fit</dt><dd>${meters(o)}</dd><dt>Ratings</dt><dd>${ratings(o)}</dd><dt>Advantages</dt><dd>${bullets(o.pros)}</dd><dt>Trade-offs</dt><dd>${bullets(o.cons)}</dd><dt>Hidden costs</dt><dd>${bullets(list(o.stay.hiddenCosts).map(c => c.label + ': ' + money(c.amountCAD) + (c.mandatory ? ' (mandatory)' : ' (optional)')))}</dd><dt>Checked</dt><dd>${checked(o.stay.checkedAt)}<br>${link(o.stay.url, 'Stay source')}</dd></dl>${link(o.bookingUrl,'Check availability','button')}</article>`).join('');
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
function alternative(f) {
  const a = f.nonstopAlt;
  return a ? `<p>Nonstop alternative: <b>${money(a.priceCADFor2)}</b> for two · ${esc(a.airlines)}. Out ${esc(a.outDepart)}, back ${esc(a.backDepart)}.</p>` : '';
}
function flightDetails(o) {
  const f = o.flights;
  if (!f) return `<h4>Flights</h4><p>${o.flightsIncluded ? 'Flights are included in the package price.' : 'Flights not priced. This is a stay-only quote; see the notes below for travel timing.'}</p>`;
  return `<h4>Flights</h4>${f.datesMatch === false ? '<p class="date-warning">Flight dates differ from the stay. Check the dates and option notes below, including any extra hotel night.</p>' : ''}<p>${esc(f.from)} → ${esc(f.to)} · ${esc(f.airlines)} · ${f.nonstop ? 'Nonstop' : 'Connection or stops'}</p><p>${date(f.outDate)} to ${date(f.backDate)}</p>${[['Outbound',f.outbound],['Return',f.inbound]].map(([label,leg]) => leg ? `<p><b>${label}:</b> ${esc(leg.airline)} · ${esc(leg.depart)} → ${esc(leg.arrive)} · ${leg.stops === 0 ? 'Nonstop' : esc(leg.stops) + ' stop(s)'}</p>` : '').join('')}<p>${esc(f.fareNote)}</p>${alternative(f)}${bullets(f.timingNotes)}${f.driveNote ? `<p>${esc(f.driveNote)}</p>` : ''}${f.parkingCAD ? `<p>Parking included in flight budget: ${money(f.parkingCAD)}.</p>` : ''}<p class="source-line">${link(f.url,'Google Flights outbound')}${f.returnUrl ? ' · ' + link(f.returnUrl,'Google Flights return') : ''} · Checked ${checked(f.checkedAt)}</p>`;
}
function renderFlights() {
  const groups = new Map(), origin = $('#flight-origin').value;
  list(data.flightLegs).filter(f => !origin || f.from === origin).forEach(f => { if (!groups.has(f.to)) groups.set(f.to, []); groups.get(f.to).push(f); });
  $('#flight-list').innerHTML = [...groups].sort(([a],[b]) => a.localeCompare(b)).map(([airport,flights]) => {
    return `<div class="flight-group"><h3>${esc(airport)} <span class="small">${flights.length} quotes</span></h3>${flights.sort((a,b) => a.priceCADFor2 - b.priceCADFor2).map(f => `<article class="flight-row ${f.priceCADFor2 <= data.meta.budgets.flightsCAD ? 'flight-budget-hit' : ''}"><div class="flight-route">${esc(f.from)} → ${esc(f.to)}<p>${date(f.outDate)} to ${date(f.backDate)}</p></div><div><p>${esc(f.airlines)} · ${f.nonstop ? 'Nonstop' : 'Connection or stops'}</p><details><summary>Fare &amp; timing notes</summary><p>${esc(f.fareNote)}</p>${bullets(f.timingNotes)}${alternative(f)}${f.driveNote ? `<p>${esc(f.driveNote)}</p>` : ''}${f.parkingCAD ? `<p>${money(f.parkingCAD)} parking already included.</p>` : ''}<p class="small">Checked ${checked(f.checkedAt)}</p></details></div><div><p class="price">${money(f.priceCADFor2)}</p><p>round trip, two adults</p>${link(f.url,'Outbound')}${f.returnUrl ? ' · ' + link(f.returnUrl,'Return') : ''}</div></article>`).join('')}</div>`;
  }).join('') || '<p>No flight quotes for this origin.</p>';
}
async function init() {
  try {
    const response = await fetch('data/options.json');
    if (!response.ok) throw new Error('Research data unavailable');
    data = await response.json();
    options = list(data.options).sort(rankOrder);
    const b = data.meta.budgets;
    $('#budget-rule').textContent = `${money(b.stayCAD)} stay + ${money(b.flightsCAD)} flights per couple`;
    $('#travel-window').textContent = `${date(data.meta.window.start)} to ${date(data.meta.window.end)} · ${data.meta.travellers}`;
    $('#research-window').textContent = 'Research: ' + data.meta.researchWindow;
    $('#summary-line').textContent = data.meta.summary || '';
    const pick = options.find(o => o.id === data.picks.topPick?.id) || options[0];
    if (pick) $('#hero-pick').innerHTML = `<img src="${esc(safeUrl(pick.images?.[0]?.url))}" alt="${esc(pick.images?.[0]?.caption || pick.name)}" width="1000" height="1000" fetchpriority="high"><div class="hero-pick-info"><p>OUR TOP PICK · ${esc(pick.destination)}</p><h2>${esc(pick.name)}</h2>${inclLine(pick)}<p>${esc(data.picks.topPick?.rationale || pick.pros?.[0])}</p><span class="price">${displayPrice(pick)}</span> <span class="small">${unpriced(pick) ? 'stay only, flights not priced' : 'for two'}</span><a href="#${esc(pick.id)}">Take a closer look ↗</a><p class="small">${esc(pick.images?.[0]?.credit)}</p></div>`;
    for (const [id, field] of [['region','region'],['destination','country']]) $('#' + id).insertAdjacentHTML('beforeend', [...new Set(options.map(o => o[field]))].sort().map(r => `<option value="${esc(r)}">${esc(r)}</option>`).join(''));

    $('#glossary').innerHTML = list(data.hiddenCostsGlossary).map(g => `<details><summary>${esc(g.label)}</summary><p>${esc(g.text)}</p></details>`).join('');
    $('#sources').innerHTML = list(data.sources).map(s => link(s.url,s.label)).join('');
    $('#not-verified').innerHTML = `<details><summary>${list(data.notVerified).length} research gaps and checks</summary>${bullets(data.notVerified)}</details>`;
    $('#methodology-text').innerHTML = `<p>Research window: ${esc(data.meta.researchWindow)}. Travellers: ${esc(data.meta.travellers)}.</p><p>Compare the cost for two people, not a headline per-person fare. Standalone trips use the all-in stay price plus the listed round-trip flights. Optional extras are not automatically included.</p><p>Stay target: ${money(b.stayCAD)}. Flight target: ${money(b.flightsCAD)}. Packages use one ${money(b.comboCAD)} combined budget because their flight and stay prices cannot be separated reliably. For packages, the budget-only filter uses this combined ceiling.</p><p>Inclusions: "All-inclusive" means meals and drinks are in the price. Cruises include meals in the main dining room and buffet, but soda, alcohol, specialty dining and gratuities are extra (gratuities are already added to the cruise totals here). "Room only" means no food. The all-inclusive toggle is on by default and hides room-only hotels; the counts and rank numbers follow the toggle.</p><p>Green means at or under budget; amber means up to 10% over; red means more than 10% over. Rank numbers always refer to total trip cost, even when you filter or sort.</p><p>Currency conversion: US$1 = ${money(data.meta.fx.usdToCad)}. ${esc(data.meta.fx.source)}. Prices can change before checkout. A source timestamp records when the researcher checked, not a fare guarantee.</p>`;
    $('#research-date').textContent = `Researched ${checked(data.meta.researchedAt)} · All prices CAD for two`;
    $('#previous-guide').href = safeUrl(data.meta.previousGuideUrl);
    renderOptions(); renderFlights();
  } catch (error) {
    console.error(error);
    $('#option-list').innerHTML = '<p role="alert">The trip data could not load. Please reload the page, or <a href="data/options.json">open the research file</a>.</p>';
    $('#hero-pick').innerHTML = '<p style="padding:24px">Trip data is temporarily unavailable.</p>';
  }
}
$('#flight-origin').addEventListener('change', renderFlights);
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
  const target = anchor && options.find(o => '#' + o.id === anchor.getAttribute('href'));
  if (target) { $('#filters').reset(); $('#type').value = ''; $('#destination').value = ''; $('#region').value = ''; $('#under').checked = false; if (target.includes === 'room-only') $('#ai').checked = false; renderOptions(); }
});
$('#open-compare').addEventListener('click',openComparison);
$('#clear-compare').addEventListener('click',() => { selected.clear(); updateSelection(); });
$('#gallery-prev').addEventListener('click',() => moveGallery(-1));
$('#gallery-next').addEventListener('click',() => moveGallery(1));
$('#gallery-dialog').addEventListener('keydown',event => { if (event.key === 'ArrowRight') moveGallery(1); if (event.key === 'ArrowLeft') moveGallery(-1); });
init();
