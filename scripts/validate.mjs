import {readFile, readdir, access} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve, join} from 'node:path';
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const data = JSON.parse(await readFile(join(root,'data/options.json'),'utf8'));
const errors = [], warnings = [];
const check = (condition,message) => { if (!condition) errors.push(message); };
function scan(value,path) {
  if (typeof value === 'string') check(!/[\u2013\u2014]/u.test(value),`Forbidden dash at ${path}`);
  else if (value && typeof value === 'object') for (const [key,child] of Object.entries(value)) scan(child,`${path}.${key}`);
}
scan(data,'data');
check(data.options?.length > 0,'No options');
const ids = new Set();
const budget = data.meta.budgets;
for (const o of data.options ?? []) {
  check(!ids.has(o.id),`${o.id}: duplicate id`); ids.add(o.id);
  check(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(o.id),`${o.id}: invalid id`);
  const unpriced = o.budget?.flightsNotPriced === true;
  check(unpriced ? o.totalCAD === null && o.flights === null : Number.isFinite(o.totalCAD) && o.totalCAD >= 0,`${o.id}: missing or invalid totalCAD`);
  check(o.budget && ['stayOverCAD','flightsOverCAD','totalOverCAD'].every(k => Number.isFinite(o.budget[k]) || (unpriced && k !== 'stayOverCAD' && o.budget[k] === null)) && typeof o.budget.underBoth === 'boolean',`${o.id}: invalid budget`);
  check(o.images?.length >= 2,`${o.id}: requires 2+ images`);
  if (o.images?.length < 3) warnings.push(`${o.id}: only 2 images available`);
  check(o.ratings?.length >= 1,`${o.id}: requires 1+ ratings`);
  if (o.ratings?.length < 2) warnings.push(`${o.id}: only 1 rating available`);
  for (const [key,value] of [['bookingUrl',o.bookingUrl],['stay.url',o.stay?.url]]) check(/^https?:\/\//.test(value || ''),`${o.id}: missing or invalid ${key}`);
  check(o.stay?.checkedAt && Number.isFinite(Date.parse(o.stay.checkedAt)),`${o.id}: missing or invalid stay.checkedAt`);
  const total = o.flightsIncluded ? (o.stay.priceCADAllIn ?? o.stay.priceCAD) : (o.stay.priceCADAllIn ?? o.stay.priceCAD) + o.flights?.priceCADFor2;
  check(unpriced || Math.abs(total - o.totalCAD) < .02,`${o.id}: total does not reconcile with stay + flights`);
  check(unpriced || Math.abs(o.budget.totalOverCAD - (o.totalCAD - budget.comboCAD)) < .02,`${o.id}: total budget delta does not reconcile`);
  for (const image of o.images ?? []) if (!/^https?:\/\//i.test(image.url)) { try { await access(join(root,image.url)); } catch { errors.push(`${o.id}: missing local image ${image.url}`); } }
}
for (const [label,pick] of Object.entries(data.picks ?? {})) if (pick?.id) check(ids.has(pick.id),`${label}: unknown option ${pick.id}`);
for (const file of ['index.html','app.js','css/styles.css','README.md','DESIGN_NOTES.md',...(await readdir(join(root,'scripts'))).filter(f => f.endsWith('.mjs')).map(f => 'scripts/' + f)]) scan(await readFile(join(root,file),'utf8'),file);
for (const warning of warnings) console.warn('Warning: ' + warning);
console.log(`${errors.length} failures, ${warnings.length} warnings`);
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
else console.log(`Validated ${data.options.length} options: required fields, image files, arithmetic, picks and dash-free text.`);
