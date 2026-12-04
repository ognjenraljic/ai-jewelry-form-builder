import { createLeadStore } from './leads.js';
import { initChatbot, openChatbot, chatbotView, openTranscript, confirmLeaveChatbot } from './chatbot.js';
import { initMetals, openMetals, metalsView } from './metals.js';
import { initWorkflows, openWorkflows, workflowsView } from './workflows.js';
import { flowBox, summaryFromFlow } from './leadflow.js';
import { initCalculator, openCalculator, syncCalculator, calculatorOn } from './calculator.js';
import { estimate, stoneLayout, applyMarket, isLive, MARKET_METALS, middleGround, LEVELS, PIECES, SUGGESTED_PRICING, GRILLZ_COLS, ICED_COLS, key as pkey, money, leadSpecFrom, isGold, isDental, rowsOf, coverLabel, specDiff, quoteBody, iceKey, iceFields, parseBudget, CHAIN_CATALOG, chainLine, chainWeight, defaultChainLine, diamondKind, termsLine } from '/pricing.js';
import { moissViews, weightsView, watchRulesView, quoteTermsView, readExtra } from './pricing-extra.js';
import { artFor, optionArt, styleArt } from '/option-art.js';
import { onboardingProblems } from '/onboarding-check.js';
import { SUGGESTED, suggestOptions } from '/option-suggestions.js';
import { areaOf } from '/area-codes.js';

// Portal klijenta: njegovi upiti, aktivne forme i odvojeni onboarding.
// Prijava: link klijenta (/portal#k=...) ili admin pregled (/portal#v=...) se jednom zamijeni za HttpOnly kolačić
// i odmah obriše iz adrese. Token se više ne čuva u browseru niti ide u adrese slika.
const app = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safe = (fn) => { try { return fn(); } catch { return null; } };

const STATUSES = [['new', 'New'], ['contacted', 'Contacted'], ['quoted', 'Quoted'], ['won', 'Won'], ['lost', 'Lost']];
const P = { me: null, bookings: null, leads: [], tab: 'leads', form: '', piece: '', pieces: {}, video: '', videoModels: [], status: '', q: '', next: null, counts: {}, days: {}, day: '', range: 'last14', shift: 0, loadingMore: false, loading: false, loadError: '', onboardingFlow: false, tag: '', budget: '', archivedView: false, archivedCount: 0, tagCounts: {}, budgets: {}, calView: safe(() => localStorage.getItem('jl_cal_view') === '1') || false, stats: null, statsPeriod: 'month', notif: null, flow: {}, mi: {}, groups: new Map(), genOpen: new Set(), bkMonth: 0 };
// Vrijeme radnje za sva vremena u portalu (29.11.2026: "da to bude njihov local time"); bez zone = zona pregledača.
const tzOf = () => P.me?.tz || '';
const stz = (t, o, fn = 'toLocaleString') => { const tz = tzOf(); try { return new Date(t)[fn]('en-US', tz ? { ...o, timeZone: tz } : o); } catch { return new Date(t)[fn]('en-US', o); } };
// Kalendar je uvijek cijeli mjesec (Ognjen 24.11.2026: poslije ponovnog učitavanja je pokazivao samo zadnjih 14 dana, tri reda).
if (P.calView) P.range = 'month';
const day = (t) => stz(t, { dateStyle: 'medium' }, 'toLocaleDateString');
// Dan upita u zoni pregledača (isto kao server sa ?tz=), da zlatar prati koliko mu dolazi dnevno.
const dayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const keyDate = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const dayTitle = (k) => {
  const today = dayKey(Date.now());
  const yest = dayKey(Date.now() - 864e5);
  const name = keyDate(k).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  return k === today ? `Today · ${name}` : k === yest ? `Yesterday · ${name}` : name;
};
// Broj po danu: sa servera dok nisu učitani svi upiti, inače iz liste (tada važe i filteri bez servera).
function dayCounts(list) {
  if (P.next || P.day || Object.keys(P.days || {}).length) return Object.fromEntries(Object.entries(P.days || {}).map(([k, byForm]) => [k, Object.entries(byForm).reduce((n, [fid, c]) => n + (!P.form || P.form === fid ? c : 0), 0)]));
  const out = {};
  for (const l of list) { const k = dayKey(l.created_at); out[k] = (out[k] || 0) + 1; }
  return out;
}
// Period trake: zadnjih 14 dana, ova sedmica (pon-ned) ili ovaj mjesec; stubci su uvijek dani (Ognjen 16.11).
const RANGES = [['last14', 'Last 14 days'], ['week', 'This week'], ['month', 'This month']];
// P.shift: koliko perioda unazad (strelice lijevo/desno: okt, nov, dec...); 0 = sadašnji.
function rangeKeys(range, shift = P.shift) {
  const now = new Date();
  if (range === 'week') {
    const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) - 7 * shift);
    return Array.from({ length: 7 }, (_, i) => dayKey(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i)));
  }
  if (range === 'month') {
    const first = new Date(now.getFullYear(), now.getMonth() - shift, 1);
    const n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    return Array.from({ length: n }, (_, i) => dayKey(new Date(first.getFullYear(), first.getMonth(), i + 1)));
  }
  return Array.from({ length: 14 }, (_, i) => dayKey(Date.now() - (13 - i + 14 * shift) * 864e5));
}
// Početak prikazanog perioda (ms) kad je stariji od 90 dana: server tad šalje dane i za njega.
const rangeFrom = () => { const k = rangeKeys(P.range)[0]; const t = keyDate(k).getTime(); return t < Date.now() - 85 * 864e5 ? String(t) : ''; };
function rangeTitle(keys) {
  const a = keyDate(keys[0]);
  const b = keyDate(keys[keys.length - 1]);
  if (P.range === 'month') return a.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const f = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${f(a)} – ${f(b)}${b.getFullYear() !== new Date().getFullYear() ? `, ${b.getFullYear()}` : ''}`;
}
function daysChart(counts) {
  if (P.calView) P.range = 'month';
  const keys = rangeKeys(P.range);
  const today = dayKey(Date.now());
  const max = Math.max(1, ...keys.map((k) => counts[k] || 0));
  const total = keys.reduce((n, k) => n + (counts[k] || 0), 0);
  const label = P.shift ? `in ${rangeTitle(keys)}` : RANGES.find(([v]) => v === P.range)?.[1].toLowerCase() || 'last 14 days';
  const nav = `<div class="dnav"><button type="button" class="dnav-btn" data-shift="1" aria-label="Previous period">‹</button><span class="dnav-title">${esc(rangeTitle(keys))}</span><button type="button" class="dnav-btn" data-shift="-1" aria-label="Next period" ${P.shift ? '' : 'disabled'}>›</button></div>`;
  const many = keys.length > 14;
  // Prikaz: stubci ili kalendar mjeseca (District 24.11.2026: "calendar view, more compact"); izbor se pamti u pregledaču.
  const views = `<span class="dview" role="group" aria-label="Chart view"><button type="button" class="chip ${P.calView ? '' : 'on'}" data-calview="0" aria-pressed="${!P.calView}">Bars</button><button type="button" class="chip ${P.calView ? 'on' : ''}" data-calview="1" aria-pressed="${P.calView}">Calendar</button></span>`;
  const foot = `<div class="days14-foot"><label class="dpick"><span>Another day</span><input class="in" type="date" data-pick-day value="${esc(P.day)}" max="${today}" /></label>${P.day ? `<span class="day-on">Showing <b>${esc(dayTitle(P.day))}</b></span><button type="button" class="chip" data-act="all-days">All days</button>` : ''}</div>`;
  // Od 24.11.2026 kalendar stoji desno od filtera (jedna traka): zaglavlje je kratko, alati u svom redu.
  const head = `<div class="days14-head"><span>Leads per day</span><b>${total} ${esc(label)}</b></div>`;
  if (P.calView) return `<div class="days14 dcal-wrap" aria-label="Leads per day, ${esc(label)}">${head}<div class="dtools">${views}</div>${nav}${calendarGrid(keys, counts, max, today)}${foot}</div>`;
  // Klik na dan prikazuje samo leadove tog dana (District 16.11: umjesto beskonačnog skrolanja); stariji dan iz kalendara.
  return `<div class="days14 ${many ? 'many' : ''}" aria-label="Leads per day, ${esc(label)}">${head}<div class="dtools">${views}<span class="drange" role="group" aria-label="Period">${RANGES.map(([v, l]) => `<button type="button" class="chip ${P.range === v ? 'on' : ''}" data-range="${v}" aria-pressed="${P.range === v}">${l}</button>`).join('')}</span></div>${nav}<div class="days14-bars" style="--n:${keys.length}">${keys.map((k) => {
    const n = counts[k] || 0;
    const d = keyDate(k);
    const future = k > today;
    return `<button type="button" class="dbar ${n ? '' : 'zero'} ${P.day === k ? 'on' : ''} ${future ? 'future' : ''}" data-day="${k}" aria-pressed="${P.day === k}" ${future ? 'disabled' : ''} title="${esc(dayTitle(k))}: ${n} lead${n === 1 ? '' : 's'}"><b>${n || ''}</b><i style="height:${Math.round((n / max) * 100)}%"></i><span>${many ? '' : `${esc(d.toLocaleDateString('en-US', { weekday: 'narrow' }))}<br />`}${d.getDate()}</span></button>`;
  }).join('')}</div>${foot}</div>`;
}
// Kalendar mjeseca: sedmice u redovima (pon-ned), broj leadova u ćeliji, jačina boje po broju.
function calendarGrid(keys, counts, max, today) {
  const lead = (keyDate(keys[0]).getDay() + 6) % 7;
  const head = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<span class="dcal-wd">${d}</span>`).join('');
  const blanks = Array.from({ length: lead }, () => '<span class="dcal-x" aria-hidden="true"></span>').join('');
  const cells = keys.map((k) => {
    const n = counts[k] || 0;
    const future = k > today;
    return `<button type="button" class="dcal-d ${n ? '' : 'zero'} ${P.day === k ? 'on' : ''} ${k === today ? 'today' : ''}" data-day="${k}" aria-pressed="${P.day === k}" ${future ? 'disabled' : ''} style="--a:${n ? (0.18 + 0.62 * (n / max)).toFixed(2) : 0}" title="${esc(dayTitle(k))}: ${n} lead${n === 1 ? '' : 's'}"><span>${keyDate(k).getDate()}</span>${n ? `<b>${n}</b>` : ''}</button>`;
  }).join('');
  return `<div class="dcal">${head}${blanks}${cells}</div>`;
}

// Koliko se generisalo: ikonica sata i sekunde (slika iz renders.ms, video koliko je Pika radila).
const CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const secs = (ms) => (ms > 0 ? `${(ms / 1000).toFixed(ms < 60_000 ? 1 : 0)} s` : '–');
const genTime = (ms, what = 'Made in') => (ms > 0 ? `<span class="gen" title="${what} ${secs(ms)}">${CLOCK}${secs(ms)}</span>` : '');

// ---------- Kalkulator cijene (desno od leada) ----------
// Lijevo: procjena za ono što je kupac izabrao. Desno: "Fits the budget" kao radni sto zlatara (18.11.2026):
// polazi od prijedloga u budžet, zlatar mijenja metal, karat, led, kamen, čistoću, rez i broj zuba, cijena se
// odmah preračunava, pa "Generate quote message" piše poruku za kupca (Cloudflare Workers AI) sa konačnim izborima.
function leadSpec(l) {
  return leadSpecFrom(P.me.formSpecs?.[l.formId], l.answers || {});
}
// Broj zuba u redu: zadržava kupčeve zube kad se broj ne mijenja, inače centrirano (5 i 6 su srednji).
const rowIds = (k, n, keep) => (keep.length === n ? keep : Array.from({ length: n }, (_, i) => `${k}${6 - Math.ceil(n / 2) + i}`));

// Stanje quote radnog stola po ključu: `${id}` = Fits the budget, `${id}|p` = Estimated price.
// Od 22.11.2026 obje ponude se podešavaju (izbori + konačna cijena sliderom) i to se čuva uz lead, pa stranica kupca
// pokazuje tačno ono što je zlatar namjestio.
const Q = {};
// Cijene za račun: zlatareve + žive cijene metala gdje je Live (22.11.2026).
const PR = () => applyMarket(P.me.pricing, P.me.market);
const qkLead = (key) => String(key).split('|')[0];
const slotOf = (key) => (String(key).endsWith('|p') ? 'picked' : 'fit');
const sigOf = (q) => JSON.stringify([q.spec, q.price ?? null]);
// Konačna cijena: zlatarova (slider ili upis) ili iz cjenovnika.
const finalTotal = (q, est) => (q.price != null ? q.price : est.total);
function quoteState(l, ls, key) {
  const q = (Q[key] ||= {});
  if (!q.spec) {
    const slot = slotOf(key);
    if (slot === 'picked') q.suggested = { ...ls.spec };
    else {
      const high = ls.budget?.high;
      const mg = Number.isFinite(high) && P.me.pricing ? middleGround(PR(), ls.spec, high, ls.choices) : null;
      q.suggested = { ...(mg?.spec || ls.spec) };
    }
    // Sačuvano (19.11 poruka, 22.11 izbori i cijena): radni sto se vraća na ono što je zlatar ostavio.
    const saved = l.quotes?.[slot];
    q.spec = saved?.spec && saved.spec.type === ls.spec.type ? { ...ls.spec, ...saved.spec } : { ...q.suggested };
    q.price = saved?.price ?? null;
    // AI ponuda koju zlatar nije dirao (auto, bez adjAt) JE izračunata ponuda: njeni izbori i zaključana cijena su
    // polazna tačka za undo (4.12.2026), inače bi svaka auto ponuda izgledala promijenjeno jer čuva cijenu.
    if (saved?.auto === true && !saved.adjAt && saved.spec?.type === ls.spec.type) { q.suggested = { ...q.spec }; q.basePrice = saved.price ?? null; }
    q.show = saved?.show === true;
    restoreQuote(q, saved);
  }
  return q;
}
// Poruka iz baze ide u stanje samo jednom (dok se stranica ne osvježi važi ono što je u polju).
function restoreQuote(q, saved) {
  if (q.restored) return;
  q.restored = true;
  if (!saved?.msg || q.msg != null) return;
  Object.assign(q, { msg: saved.msg, source: saved.source, edited: saved.edited, savedAt: saved.at, msgFor: saved.msgFor || sigOf(q) });
}
// Traka budžeta: raspon kupca osjenčen, tačka je cijena (ispred raspona = ispod, iza = preko).
function budgetMeter(total, b, label) {
  if (!b || total == null) return '';
  const top = Number.isFinite(b.high) ? b.high : b.low * 1.6;
  const max = Math.max(top * 1.25, total * 1.08, 1);
  const pct = (v) => Math.max(0, Math.min(100, (v / max) * 100));
  const over = Number.isFinite(b.high) && total > b.high;
  const under = total < b.low;
  const note = over ? `${money(total - b.high)} over` : under ? `${money(b.low - total)} under` : 'In budget';
  return `<div class="bm ${over ? 'is-over' : under ? 'is-under' : 'is-in'}" role="img" aria-label="Price ${money(total)}, budget ${esc(label)}: ${note}">
    <div class="bm-track"><span class="bm-band" style="left:${pct(b.low)}%;width:${Math.max(2, (Number.isFinite(b.high) ? pct(b.high) : 100) - pct(b.low))}%"></span><span class="bm-dot" style="left:${pct(total)}%"></span></div>
    <div class="bm-legend"><span>Budget ${esc(label)}</span><b>${note}</b></div></div>`;
}
// Razrada cijene; zlatarova korekcija je zaseban red, pa zbir uvijek odgovara konačnoj cijeni.
function adjusted(est, q) {
  if (est.total == null || q.price == null || Math.round(q.price) === Math.round(est.total)) return est;
  return { ...est, lines: [...est.lines, { label: 'Your price adjustment', amount: q.price - est.total }], total: q.price };
}
const breakdown = (est, open = false) => `<details class="calc-more" ${open ? 'open' : ''}><summary>How it's priced</summary><ul class="calc-lines">${est.lines.map((x) => `<li><span>${esc(x.label)}</span><b>${x.amount < 0 ? '−' : ''}${money(Math.abs(x.amount))}</b></li>`).join('')}</ul>${(est.notes || []).length ? `<ul class="calc-notes">${est.notes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</details>`;

// Konačna cijena: broj koji se upiše ili slider od pola do 1,6 x izračunate (korak $10 / $25 / $50 po veličini).
const priceStep = (v) => (v < 2000 ? 10 : v < 10000 ? 25 : 50);
function priceRange(calc, fin) {
  const step = priceStep(calc);
  const lo = Math.max(step, Math.floor(Math.min(calc * 0.5, fin) / step) * step);
  const hi = Math.ceil(Math.max(calc * 1.6, fin) / step) * step;
  return { step, lo, hi };
}
function priceFoot(calc, fin, q) {
  const diff = fin - calc;
  return `<span>${diff ? `Calculated ${money(calc)} · ${diff > 0 ? '+' : '−'}${money(Math.abs(diff))}` : q.price != null ? 'Locked at this price' : 'Calculated from your price list'}</span>${q.price != null ? '<button type="button" class="qlink" data-act="price-reset">Use calculated</button>' : ''}`;
}
function priceControl(key, q, est) {
  if (est.total == null) return '';
  const calc = Math.round(est.total);
  const fin = Math.round(finalTotal(q, est));
  const { step, lo, hi } = priceRange(calc, fin);
  const pct = ((fin - lo) / Math.max(1, hi - lo)) * 100;
  return `<div class="qprice" data-qk="${esc(key)}">
    <div class="qprice-top"><span class="qf-l">Your price</span><label class="qprice-in"><span aria-hidden="true">$</span><input type="number" inputmode="numeric" min="1" max="5000000" step="1" value="${fin}" data-qprice="${esc(key)}" aria-label="Final price in dollars" /></label></div>
    <input type="range" class="qrange" min="${lo}" max="${hi}" step="${step}" value="${fin}" data-qrange="${esc(key)}" style="--p:${pct.toFixed(2)}%" aria-label="Adjust the final price" />
    <div class="qprice-foot">${priceFoot(calc, fin, q)}</div></div>`;
}

// Izbori kao čipovi; mnogo opcija (metali, rezovi) ide u padajuću listu (stakleni meni ispod polja, glass-select.js).
function qChips(key, field, label, options, cur) {
  if (!options.length) return '';
  if (options.length > 6) return `<label class="qf"><span class="qf-l">${label}</span><select class="in qsel" data-q="${esc(key)}" data-qf="${field}">${options.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  // Treći član opcije = razlog zašto je onemogućena (hover), npr. moissanite na zlatnom satu.
  return `<div class="qf" role="group" aria-label="${esc(label)}"><span class="qf-l">${label}</span><div class="qchips">${options.map(([v, t, why]) => `<button type="button" class="qchip ${String(v) === String(cur) ? 'on' : ''}" aria-pressed="${String(v) === String(cur)}" data-q="${esc(key)}" data-qf="${field}" data-qv="${esc(v)}" ${why ? `disabled aria-disabled="true" title="${esc(why)}"` : ''}>${esc(t)}</button>`).join('')}</div></div>`;
}
function qStepper(key, field, label, n) {
  return `<div class="qf qstep"><span class="qf-l">${label}</span><div class="qstepper"><button type="button" data-q="${esc(key)}" data-qf="${field}" data-qd="-1" ${n ? '' : 'disabled'} aria-label="Fewer ${label.toLowerCase()} teeth">&minus;</button><b aria-live="polite">${n}</b><button type="button" data-q="${esc(key)}" data-qf="${field}" data-qd="1" ${n < 10 ? '' : 'disabled'} aria-label="More ${label.toLowerCase()} teeth">+</button></div></div>`;
}

function quoteControls(key, ls, spec) {
  const pr = PR() || {};
  const metals = ls.choices.metals.map((m) => [m, m]);
  const karats = ls.choices.karats.filter((k) => !/silver|925/i.test(k)).map((k) => [k, k]);
  const iceOpts = [['', 'Not iced'], ...ls.opts.coverage];
  // Zlatni i two-tone sat nema moissanite (District 1.12.2026): opcija je onemogućena, razlog u hoveru.
  const noMoiss = spec.type === 'watch' && pr.watchRules?.noMoissaniteOnGold && isGold(spec.metal);
  const stones = ls.choices.stones.map((x) => (noMoiss && /moissanite/i.test(x) ? [x, x, 'Moissanite is not offered on gold or two-tone watches (lab or natural diamonds instead)'] : [x, x]));
  const clar = ls.opts.clarity.map((x) => [x, x]);
  // Hitna narudžba, GIA / IGI certifikat (samo lab i prirodni dijamanti) i izrada privjeska (hollow / solid).
  const rush = pr.rush || {};
  const rushOpts = Number(rush.week1) > 0 || Number(rush.week2) > 0 ? [['', 'None'], ...(Number(rush.week1) > 0 ? [['week1', `1 week +${money(rush.week1)}`]] : []), ...(Number(rush.week2) > 0 ? [['week2', `2 weeks +${money(rush.week2)}`]] : [])] : [];
  const certPct = Number({ ...SUGGESTED_PRICING.diamondRules, ...(pr.diamondRules || {}) }.certified) || 0;
  const certOpts = diamondKind(spec.stones) && spec.coverage && certPct > 0 ? [['', 'No'], ['yes', `GIA / IGI +${certPct}%`]] : [];
  const buildOn = spec.type === 'pendant' && pr.weights?.on && !isDental(spec.metal);
  const buildOpts = buildOn ? [['hollow', 'Hollow'], ['solid', 'Solid']] : [];
  const cuts = ls.opts.cut.map((x) => [x, x]);
  const grillz = spec.type === 'grillz';
  const r = rowsOf(spec.teeth);
  return `<div class="qgrid">
    ${qChips(key, 'metal', 'Metal', metals, spec.metal)}
    ${isGold(spec.metal) ? qChips(key, 'karat', 'Karat', karats, spec.karat) : ''}
    ${grillz ? `<div class="qrow2">${qStepper(key, 'top', 'Top', r.top)}${qStepper(key, 'bottom', 'Bottom', r.bottom)}</div>` : ''}
    ${!isDental(spec.metal) && ls.opts.coverage.length ? qChips(key, 'coverage', 'How iced', iceOpts, iceKey(spec)) : ''}
    ${spec.coverage && stones.length ? qChips(key, 'stones', 'Stones', stones, spec.stones) : ''}
    ${spec.coverage && /natural/i.test(spec.stones) && clar.length ? qChips(key, 'clarity', 'Clarity', clar, spec.clarity) : ''}
    ${grillz && !spec.coverage && cuts.length ? qChips(key, 'cut', 'Cut', cuts, spec.cut || cuts[0][0]) : ''}
    ${buildOpts.length ? qChips(key, 'build', 'Pendant build', buildOpts, spec.build || (pr.weights.pendantDefault === 'solid' ? 'solid' : 'hollow')) : ''}
    ${certOpts.length ? qChips(key, 'certified', 'Certified', certOpts, spec.certified ? 'yes' : '') : ''}
    ${rushOpts.length ? qChips(key, 'rush', 'Rush', rushOpts, spec.rush || '') : ''}
  </div>`;
}

function quoteMessageView(l, q, key) {
  if (q.busy) return `<div class="qgen" role="status" aria-live="polite"><div class="qgen-orb" aria-hidden="true"><i></i><i></i><i></i></div><p class="qgen-step">${esc(q.step || 'Reading the specs')}</p><div class="qgen-lines" aria-hidden="true"><span></span><span></span><span></span><span></span></div></div>`;
  if (q.error) return `<p class="qerr" role="alert">${esc(q.error)}</p>`;
  if (q.msg == null) return '';
  const stale = q.msgFor && q.msgFor !== sigOf(q);
  const words = q.reveal ? q.msg.split(/(\s+)/).map((w, k) => (/^\s+$/.test(w) ? w.replace(/\n/g, '<br>') : `<span class="qw" style="--d:${Math.min(k, 160) * 14}ms">${esc(w)}</span>`)).join('') : '';
  return `<div class="qout ${q.reveal ? 'revealing' : ''}" data-qk="${esc(key)}">
    <div class="qout-head"><span>Quote message</span>${q.edited ? '<em>edited</em>' : q.source === 'template' ? '<em title="The AI writer was not available, so this is the standard message.">standard</em>' : '<em>written by AI</em>'}</div>
    ${q.reveal ? `<div class="qreveal" aria-hidden="true">${words}</div>` : ''}
    <textarea class="in qtext" data-qmsg="${esc(key)}" rows="7" ${q.reveal ? 'hidden' : ''} aria-label="Quote message for ${esc(l.name)}">${esc(q.msg)}</textarea>
    ${stale ? '<p class="qstale">Specs changed after this message. Generate again to update it.</p>' : ''}
    <div class="qacts"><button type="button" class="btn small" data-act="quote-copy" data-qk="${esc(key)}">Copy</button><span class="qcopied" role="status"></span><span class="qsaved" data-qsaved="${esc(key)}" aria-live="polite">${esc(savedLabel(q))}</span></div>
    ${key.endsWith('|p') ? quoteSendBlock(l, key) : ''}
  </div>`;
}

// Approve & send (28.11.2026): prva ponuda ide kupcu tek kad zlatar odobri; prije slanja uvijek popup sa tačnim sadržajem.
const VIA = { quo: 'Quo', ghl: 'GoHighLevel' };
function quoteSendBlock(l, key) {
  const s = l.quoteSend;
  if (!s) return '';
  const via = [...new Set([s.via?.text, s.via?.email].filter(Boolean).map((v) => VIA[v]))].join(' / ');
  // Vrijeme radnje, isto kao Workflow box (29.11.2026).
  const when = (t) => stz(t, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const off = readOnly() || !s.can;
  if (s.sent) {
    const failed = s.sent.textFailed;
    const skipped = !failed && /^Text not sent:/.test(s.sent.note || '') ? s.sent.note.replace(/^Text not sent:\s*/, '') : '';
    const textPart = s.sent.text ? `text via ${VIA[s.sent.text]}${failed ? ' (not delivered)' : s.sent.textDelivered ? ' (delivered)' : ''}` : '';
    const how = [textPart, s.sent.email ? `email via ${VIA[s.sent.email]}` : ''].filter(Boolean).join(', ');
    // SMS nije stigao do kupca: jasno upozorenje umjesto sitne napomene, da "Sent" ne zavara (28.11.2026).
    const warn = failed ? `<p class="qsend-alert" role="alert"><b>Text NOT delivered.</b> ${esc(failed)}${s.sent.email ? ' The email went out.' : ''}</p>`
      : skipped ? `<p class="qsend-alert" role="alert"><b>Text NOT sent:</b> ${esc(skipped === 'no SMS consent' ? 'the customer did not tick the text message consent box on the form' : skipped === 'no marketing text consent' ? 'the customer agreed to texts about this request, but not to offer texts' : skipped)}.${s.sent.email ? ' Only the email went out.' : ''}</p>` : '';
    const note = !skipped && s.sent.note ? `<p class="qsend-why">${esc(s.sent.note)}</p>` : '';
    return `<div class="qsend is-sent${warn ? ' has-alert' : ''}" data-qsend="${esc(l.id)}"><p class="qsend-line"><b>Sent ${esc(when(s.sent.at))}</b>${s.sent.by === 'auto' ? ' (automatically)' : ''}${how ? ` · ${esc(how)}` : ''}${s.sent.count > 1 ? ` · sent ${s.sent.count} times` : ''}</p>${warn}${note}
      <button type="button" class="btn small" data-act="quote-send" data-qk="${esc(key)}" ${off ? 'disabled' : ''}>Send again</button>${!s.can ? `<p class="qsend-why">${esc(s.reason)}</p>` : ''}</div>`;
  }
  return `<div class="qsend" data-qsend="${esc(l.id)}"><button type="button" class="btn primary" data-act="quote-send" data-qk="${esc(key)}" ${off ? 'disabled' : ''}>Approve &amp; send</button>
    <p class="qsend-hint">${s.can ? `Sends a text with the link to their design page and an email with this message${via ? `, through ${esc(via)}` : ''}.` : esc(s.reason)}</p></div>`;
}
function quoteSendDialog(pv, again) {
  return new Promise((resolve) => {
    const el = document.createElement('dialog');
    el.className = 'jl-dialog qsd';
    const to = [pv.to.name, pv.to.phone, pv.to.email].filter(Boolean).map(esc).join(' · ');
    el.innerHTML = `<form method="dialog"><h2>${again ? 'Send this quote again?' : 'Send this quote?'}</h2>
      <p class="qsd-to"><b>To</b> ${to}</p>
      <div class="qsd-box"><small>Text message${pv.sms.willSend ? '' : ` (will not go out: ${esc(pv.sms.why)})`}</small><pre>${esc(pv.sms.text)}</pre></div>
      <div class="qsd-box"><small>Email · ${esc(pv.email.subject)}</small><pre>${esc(pv.email.body)}</pre></div>
      <p class="qsd-from">${esc(pv.from)}</p>
      <div class="jl-actions"><button type="submit" value="cancel" class="btn">Cancel</button><button type="submit" value="ok" class="btn primary">Send</button></div></form>`;
    let result = false;
    el.querySelector('form').addEventListener('submit', (e) => { if (e.submitter?.value === 'ok') result = true; });
    el.addEventListener('close', () => { el.remove(); resolve(result); }, { once: true });
    document.body.appendChild(el);
    el.showModal();
  });
}
async function quoteSend(key) {
  const id = qkLead(key);
  const l = P.leads.find((x) => x.id === id);
  if (!l || readOnly()) return;
  await saveQuoteNow(key);
  let pv;
  try { pv = await api(`/api/portal/leads/${encodeURIComponent(id)}/send-quote/preview`); } catch (err) { JLUI.alert(err.message); return; }
  if (!pv.can) { JLUI.alert(pv.reason); return; }
  if (!(await quoteSendDialog(pv, pv.resend))) return;
  const btn = app.querySelector(`.qsend[data-qsend="${CSS.escape(id)}"] button`);
  if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
  try {
    const r = await api(`/api/portal/leads/${encodeURIComponent(id)}/send-quote`, { method: 'POST', body: '{}', json: true });
    l.quoteSend = r.quoteSend;
    if (!l.firstReplyAt) l.firstReplyAt = Date.now();
    // Poruka je otišla: New prelazi u Contacted automatski (server), kartica i brojevi to pokažu odmah.
    if (r.status && r.status !== l.status) {
      P.counts[l.status] = Math.max(0, (P.counts[l.status] || 1) - 1); P.counts[r.status] = (P.counts[r.status] || 0) + 1;
      l.status = r.status;
      leadStore.update(id, { status: r.status, quoteSend: r.quoteSend }, P.counts);
    }
    flowStale(id);
    if (!flowOf(id).open) fetchFlow(id);
  } catch (err) { JLUI.alert(err.message); }
  renderCalc(id);
  render();
}

// Mediji leada lijevo (29.11.2026): renderi (najnoviji prvi), pa videi, u jednom okviru; više od jednog = strelice, tačkice, prevlačenje.
const CHEV = ['<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg>', '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg>'];
function mediaBox(l) {
  const n = l.renders.length;
  const last = l.renders[n - 1];
  const capOf = (r, k) => (k === 0 ? 'First render' : r.tweak ? `Change ${k}: ${r.tweak}` : `Render ${k + 1}`);
  const slides = [
    ...l.renders.map((r, k) => ({ r, k })).reverse().map(({ r, k }) => ({
      html: `<div class="shot"><img src="${esc(r.url)}" alt="${k === n - 1 ? `AI render for ${esc(l.name)}` : esc(capOf(r, k))}" ${k === n - 1 ? '' : `data-caption="${esc(capOf(r, k))}" `}width="220" height="220" loading="lazy" draggable="false" data-zoom tabindex="0" /></div>`,
      cap: `${n > 1 ? `<span class="lm-lbl">${esc(k === 0 ? 'First render' : r.tweak ? `Change ${k}` : `Render ${k + 1}`)}</span>` : ''}${genTime(r.ms, 'Picture made in')}`,
    })),
    ...(l.films || []).map((f) => (f.url ? {
      html: `<button type="button" class="film-tile" data-film="${esc(f.url)}" data-poster="${esc(last?.url || '')}" aria-label="Play the highlight video of ${esc(l.name)}"><video src="${esc(f.url)}" ${last ? `poster="${esc(last.url)}"` : ''} muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video>${last ? `<img class="film-poster" src="${esc(last.url)}" alt="" draggable="false" />` : ''}<span class="film-load" aria-hidden="true"></span><span class="film-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></span></button><span class="lm-tag">Video</span>`,
      cap: `<span class="film-model ${f.customer ? 'cust' : ''}">${esc(f.label || 'Video')}${f.customer ? ' · customer' : ''}</span>${f.cost != null ? `<span>$${Number(f.cost).toFixed(2)}</span>` : ''}<a href="${esc(f.url)}" download>Download</a>${genTime(f.ms, 'Video made in')}`,
    } : {
      html: `<div class="shot lm-wait">${last ? `<img src="${esc(last.url)}" alt="" width="220" height="220" loading="lazy" draggable="false" />` : ''}<span>Video is being made</span></div><span class="lm-tag">Video</span>`,
      cap: `<span class="film-model ${f.customer ? 'cust' : ''}">${esc(f.label || 'Video')}</span><span>Appears here in a few minutes.</span>`,
    })),
    // Treći dio slidera (1.12.2026): probanje na kupčevoj slici ("On their smile" za grillz), poslije slike i videa.
    ...(l.tryons || []).map((t, k, all) => ({
      html: `<div class="shot"><img src="${esc(t.url)}" alt="${esc(`${t.label}, ${l.name}`)}" data-caption="${esc(t.label)}" width="220" height="220" loading="lazy" draggable="false" data-zoom tabindex="0" /></div><span class="lm-tag">${esc(t.label)}</span>`,
      cap: `${all.length > 1 ? `<span class="lm-lbl">${esc(t.label)} ${k + 1}</span>` : ''}${genTime(t.ms, 'Picture made in')}`,
    })),
  ];
  if (!slides.length) return '<div class="shot none">No render yet</div>';
  const i = Math.min(Math.max(0, P.mi[l.id] || 0), slides.length - 1);
  const multi = slides.length > 1;
  return `<div class="lm${multi ? ' multi' : ''}" data-lm="${esc(l.id)}" data-n="${slides.length}" data-i="${i}" ${multi ? 'tabindex="0" role="group" aria-roledescription="carousel" aria-label="Pictures and videos. Use the arrow keys to switch."' : ''}>
      <div class="lm-view"><div class="lm-track" style="transform:translateX(-${i * 100}%)">${slides.map((x, k) => `<div class="lm-s" ${multi ? `role="group" aria-roledescription="slide" aria-label="${k + 1} of ${slides.length}"` : ''} ${k === i ? '' : 'aria-hidden="true"'}>${x.html}</div>`).join('')}</div>${multi ? `<button type="button" class="lm-nav prev" data-lm-go="-1" aria-label="Previous" ${i === 0 ? 'disabled' : ''}>${CHEV[0]}</button><button type="button" class="lm-nav next" data-lm-go="1" aria-label="Next" ${i === slides.length - 1 ? 'disabled' : ''}>${CHEV[1]}</button>` : ''}</div>
      ${multi ? `<div class="lm-dots">${slides.map((_, k) => `<button type="button" class="lm-dot${k === i ? ' on' : ''}" data-lm-to="${k}" aria-label="Show ${k + 1} of ${slides.length}" ${k === i ? 'aria-current="true"' : ''}></button>`).join('')}</div>` : ''}
    </div>
    <div class="lm-caps" aria-live="polite">${slides.map((x, k) => `<div class="lm-cap" data-lm-cap="${k}" ${k === i ? '' : 'hidden'}>${x.cap}</div>`).join('')}</div>`;
}
function mediaGo(box, to) {
  const n = Number(box.dataset.n);
  const i = Math.min(n - 1, Math.max(0, to));
  if (i === Number(box.dataset.i)) return;
  box.dataset.i = i;
  P.mi[box.dataset.lm] = i;
  box.querySelector('.lm-track').style.transform = `translateX(-${i * 100}%)`;
  box.querySelectorAll('.film-tile').forEach(filmStop);
  box.querySelectorAll('.lm-s').forEach((x, k) => x.toggleAttribute('aria-hidden', k !== i));
  box.querySelectorAll('.lm-dot').forEach((x, k) => { x.classList.toggle('on', k === i); if (k === i) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); });
  box.querySelector('.lm-nav.prev').disabled = i === 0;
  box.querySelector('.lm-nav.next').disabled = i === n - 1;
  const caps = box.parentElement.querySelector('.lm-caps');
  caps?.querySelectorAll('.lm-cap').forEach((x, k) => { x.hidden = k !== i; });
}
// Workflow box (29.11.2026): sažetak uz svakog leada, cijeli tok kad se otvori.
// 30.11.2026: tok se dohvata unaprijed kad kartica uđe u ekran (najviše 3 istovremeno), pa se otvara odmah iz memorije;
// ako podaci nisu stigli, box se otvori sa skeletonom. Keš je po leadu i važi 60 s (stariji se crta odmah i osvježi u pozadini).
const FLOW_TTL = 60_000;
const flowOf = (id) => (P.flow[id] ||= {});
const flowQ = { running: 0, wait: [] };
function swapFlow(id) {
  const l = P.leads.find((x) => x.id === id);
  const box = app.querySelector(`[data-flow-box="${CSS.escape(id)}"]`);
  if (!l || !box) return;
  const tpl = document.createElement('template');
  tpl.innerHTML = flowBox(l, flowOf(id), { esc });
  const neu = tpl.content.firstElementChild;
  const ob = box.querySelector('.lf-bw');
  const nb = neu.querySelector('.lf-bw');
  // Otvoren box ostaje u DOM-u (animacija otvaranja se ne prekida), mijenja se samo zaglavlje i sadržaj.
  if (ob && nb) {
    const opening = box.classList.contains('is-opening');
    box.className = neu.className + (opening ? ' is-opening' : '');
    box.querySelector('.lf-h').replaceWith(neu.querySelector('.lf-h'));
    ob.innerHTML = nb.innerHTML;
  } else box.replaceWith(neu);
}
// Jedan dohvat po leadu u isto vrijeme; promjena leada (invalidacija) odbacuje spor odgovor.
function fetchFlow(id) {
  const S = flowOf(id);
  if (S.p) return S.p;
  const v = S.v || 0;
  S.error = '';
  const p = api(`/api/portal/leads/${encodeURIComponent(id)}/flow`).then((F) => {
    if ((S.v || 0) !== v) return null;
    S.data = F; S.at = Date.now();
    const l = P.leads.find((x) => x.id === id);
    if (l) l.flow = summaryFromFlow(F);
    if (l && F.status && F.status !== l.status) { l.status = F.status; leadStore.update(id, { status: l.status }, P.counts); }
    return F;
  }).catch((e) => { if ((S.v || 0) === v) S.error = e.message || 'Could not load the workflow.'; return null; })
    .finally(() => { if (S.p === p) S.p = null; });
  S.p = p;
  return p;
}
function prefetchFlow(id) {
  const S = flowOf(id);
  if (S.queued || S.p || (S.data && Date.now() - S.at < FLOW_TTL)) return;
  S.queued = true;
  flowQ.wait.push(id);
  pumpFlow();
}
function pumpFlow() {
  while (flowQ.running < 3 && flowQ.wait.length) {
    const id = flowQ.wait.shift();
    flowOf(id).queued = false;
    flowQ.running++;
    fetchFlow(id).then(() => { if (P.tab === 'leads' && flowOf(id).open) swapFlow(id); }).finally(() => { flowQ.running--; pumpFlow(); });
  }
}
// Lead se promijenio (status, slanje poruke): zapamćeni tok više ne važi.
function flowStale(id) { const S = flowOf(id); S.data = null; S.at = 0; S.v = (S.v || 0) + 1; S.p = null; S.queued = false; if (S.open && P.tab === 'leads') loadFlow(id); }
async function loadFlow(id) {
  const S = flowOf(id);
  const had = !!S.data;
  S.loading = true;
  swapFlow(id);
  await fetchFlow(id);
  if (!S.data && !S.error && !S.p) await fetchFlow(id);
  S.loading = false;
  S.reveal = !had;
  swapFlow(id);
  S.reveal = false;
  setTimeout(() => { S.anim = false; }, 1600);
}
function toggleFlow(id) {
  const S = flowOf(id);
  S.open = !S.open;
  S.anim = S.open;
  if (!S.open) { swapFlow(id); return; }
  const fresh = S.data && Date.now() - S.at < FLOW_TTL;
  if (fresh) { S.loading = false; swapFlow(id); } else loadFlow(id);
  const box = app.querySelector(`[data-flow-box="${CSS.escape(id)}"]`);
  const bw = box?.querySelector('.lf-bw');
  if (bw && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    box.classList.add('is-opening');
    const done = () => box.classList.remove('is-opening');
    bw.addEventListener('animationend', done, { once: true });
    setTimeout(done, 400);
  }
}

// Undo (Ognjen 4.12.2026): ikonica pored cijene vraća cijenu i izbore na ono što je sistem izračunao
// (Estimated price = kupčev izbor, Fits the budget = prijedlog u budžet), i kad je kartica zatvorena.
const UNDO_SVG = '<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path d="M7.5 5.5 4 9l3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.5 9h7a4 4 0 0 1 0 8H9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
// Isti izbori bez obzira na redoslijed ključeva i prazno/nedostaje (sačuvani spec dolazi sa servera drugim redom,
// pa je JSON poređenje pokazivalo "izmijenjeno" i kad zlatar ništa nije dirao).
const sameSpec = (a = {}, b = {}) => [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => String(a[k] ?? '') === String(b[k] ?? ''));
// Promijenjeno = drugi izbori ili cijena različita od izračunate (undo se pokazuje samo tada).
function quoteChanged(q) {
  if (!sameSpec(q.spec, q.suggested)) return true;
  if (q.price == null) return false;
  const base = q.basePrice ?? estimate(PR(), q.suggested).total;
  return base == null || Math.round(q.price) !== Math.round(base);
}
const undoBtn = (key, cls = '') => `<button type="button" class="qundo${cls}" data-act="quote-reset" data-q="${esc(key)}" aria-label="Undo changes: back to the calculated price and specs" data-tip="Back to the calculated price and specs">${UNDO_SVG}</button>`;

// Jedna ponuda (kartica): broj, budžet, konačna cijena, izmjene, izbori, razrada, poruka.
function offerBox(l, ls, key) {
  const pricing = PR();
  const q = quoteState(l, ls, key);
  const picked = slotOf(key) === 'picked';
  const est = estimate(pricing, q.spec);
  const fin = est.total == null ? null : finalTotal(q, est);
  const diff = specDiff(ls, q.spec);
  const changed = quoteChanged(q);
  const title = picked ? 'Estimated price' : Number.isFinite(ls.budget?.high) ? 'Fits the budget' : 'Your quote';
  const badge = picked ? (diff.length ? 'Adjusted' : '') : diff.length ? 'Suggested' : 'As picked';
  const sub = picked ? (diff.length ? 'Adjusted from what the customer picked' : 'What the customer picked') : diff.length ? `${diff.length} change${diff.length === 1 ? '' : 's'} from the customer's picks` : 'Same as the customer picked';
  const head = `<div class="calc-head"><p class="calc-sub">${sub}</p>${changed ? `<button type="button" class="qreset" data-act="quote-reset" data-q="${esc(key)}">${UNDO_SVG}<span>Back to calculated</span></button>` : badge ? `<span class="qbadge">${badge}</span>` : ''}</div>`;
  const num = est.total == null
    ? (est.blocked ? `<p class="calc-empty calc-blocked">${esc(est.blocked)}.</p>` : `<p class="calc-empty">Missing in your prices: ${est.missing.map(esc).join(', ')}.</p>${picked ? '<button type="button" class="btn small" data-tab="pricing">Set prices</button>' : ''}`)
    : `<p class="calc-num" data-qk="${esc(key)}" data-count="${Math.round(fin)}" data-from="${Math.round(q.animFrom ?? fin)}">${money(q.animFrom ?? fin)}</p><div class="bm-wrap">${budgetMeter(fin, ls.budget, ls.budgetLabel) || (ls.budgetLabel ? `<p class="calc-diff">Budget ${esc(ls.budgetLabel)}</p>` : '')}</div>${priceControl(key, q, est)}${est.disclosures?.length ? `<p class="calc-terms">${esc(est.disclosures.join(' · '))}</p>` : ''}`;
  const tags = diff.length ? `<ul class="qdiff" aria-label="Changed from the customer's picks">${diff.map((c) => `<li><span>${esc(c.what)}</span>${esc(c.from)} <i aria-hidden="true">→</i> <b>${esc(c.to)}</b></li>`).join('')}</ul>` : '';
  const controls = quoteControls(key, ls, q.spec);
  const gen = est.total != null || q.msg != null || q.busy
    ? `<button type="button" class="btn qgo" data-act="quote-gen" data-qk="${esc(key)}" ${est.total == null || q.busy ? 'disabled' : ''}><span class="qgo-spark" aria-hidden="true"></span>${q.msg != null ? 'Generate again' : 'Generate quote message'}</button><div class="qmsg-wrap" data-qk="${esc(key)}">${quoteMessageView(l, q, key)}</div>`
    : '';
  // Cijela kartica je sklopljena (Ognjen 22.11.2026): u zaglavlju naslov, cijena i stanje budžeta, klik je otvara.
  // Otvorena ostaje otvorena dok se stranica ne osvježi (i kroz ponovno crtanje kartice).
  const bn = fin == null ? null : budgetNote(fin, ls.budget);
  const sum = `<summary class="calc-fold-sum"><span class="calc-fold-t"><span class="calc-title">${title}</span>${q.msg != null ? '<span class="calc-fold-tag">Message ready</span>' : ''}${!picked && q.show ? '<span class="calc-fold-tag on-page">On sales page</span>' : ''}</span>
    ${changed ? undoBtn(key, ' in-sum') : ''}<span class="calc-fold-r">${fin == null ? '<em>Missing prices</em>' : `<b>${money(fin)}</b>${bn ? `<em class="${bn.cls}">${bn.text}</em>` : ''}`}</span><i class="calc-fold-x" aria-hidden="true"></i></summary>`;
  // Fits the budget ide na stranicu kupca samo kad je uključeno (da se može poslati kasnije, npr. poslije 3-5 dana).
  const showRow = picked ? '' : `<label class="qshow"><input type="checkbox" data-qshow="${esc(key)}" ${q.show ? 'checked' : ''} /><span><b>Show on sales page</b><em>${q.show ? "Option 2 is on the customer's page" : "Hidden from the customer's page until you turn it on"}</em></span></label>${!q.show && q.msg != null ? '<p class="qshow-note">Turn this on before you send the message, so the page shows both options.</p>' : ''}`;
  return `<details class="calc-box calc-fold${picked ? '' : ' quote'}" data-qbox="${esc(key)}" ${q.boxOpen ? 'open' : ''}>${sum}<div class="calc-fold-body">${head}${num}${showRow}${tags}${controls}${est.total != null ? breakdown(adjusted(est, q)) : ''}${gen}</div></details>`;
}
// Stanje budžeta za zaglavlje sklopljene kartice (isti račun kao traka budžeta).
function budgetNote(total, b) {
  if (!b) return null;
  if (Number.isFinite(b.high) && total > b.high) return { cls: 'is-over', text: `${money(total - b.high)} over` };
  if (total < b.low) return { cls: 'is-under', text: `${money(b.low - total)} under` };
  return { cls: 'is-in', text: 'In budget' };
}

function calcView(l) {
  const ls = leadSpec(l);
  if (!ls) return '';
  if (!P.me.pricing) {
    return `<aside class="calc" data-calc="${esc(l.id)}"><div class="calc-box"><p class="calc-title">Estimated price</p><p class="calc-empty">Add your prices and the estimate for every lead appears here.</p><button type="button" class="btn small" data-tab="pricing">Set prices</button></div>
      <div class="calc-box"><p class="calc-title">Fits the budget</p><p class="calc-empty">Specs that fit the customer's budget, which you can adjust and turn into a quote message.</p></div></aside>`;
  }
  return `<aside class="calc" data-calc="${esc(l.id)}">${offerBox(l, ls, `${l.id}|p`)}${offerBox(l, ls, l.id)}</aside>`;
}

// Samo kalkulator tog leada se crta ponovo (bez skoka stranice), brojevi klize od stare do nove cijene.
function renderCalc(id) {
  const l = P.leads.find((x) => x.id === id);
  const el = app.querySelector(`aside[data-calc="${CSS.escape(id)}"]`);
  if (!l || !el) return;
  const a = document.activeElement;
  const focus = a?.closest?.(`aside[data-calc="${CSS.escape(id)}"]`) ? ['q', 'qf', 'qv', 'qd', 'qrange', 'qprice'].filter((k) => a.dataset[k] != null).map((k) => `[data-${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}="${CSS.escape(a.dataset[k])}"]`).join('') : '';
  el.outerHTML = calcView(l);
  const box = app.querySelector(`aside[data-calc="${CSS.escape(id)}"]`);
  if (focus) box?.querySelector(focus)?.focus();
  for (const n of box?.querySelectorAll('[data-count]') || []) {
    if (Q[n.dataset.qk]) delete Q[n.dataset.qk].animFrom;
    countTo(n, Number(n.dataset.from), Number(n.dataset.count), () => {});
  }
  for (const k of [id, `${id}|p`]) if (Q[k]?.reveal) finishReveal(k);
}
function countTo(el, from, to, done) {
  if (from === to || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = money(to); done(); return; }
  const t0 = performance.now();
  const step = (t) => {
    const k = Math.max(0, Math.min(1, (t - t0) / 420));
    const e = 1 - Math.pow(1 - k, 3);
    el.textContent = money(from + (to - from) * e);
    if (k < 1) requestAnimationFrame(step); else done();
  };
  el.classList.add('ticking');
  setTimeout(() => el.classList.remove('ticking'), 450);
  requestAnimationFrame(step);
}
function finishReveal(key) {
  const q = Q[key];
  const sel = `aside[data-calc="${CSS.escape(qkLead(key))}"] .qout[data-qk="${CSS.escape(key)}"]`;
  const first = app.querySelector(sel);
  if (!q || !first) return;
  const words = first.querySelectorAll('.qw').length;
  const ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.min(words, 160) * 14 + 650;
  clearTimeout(q.revealTimer);
  q.revealTimer = setTimeout(() => {
    q.reveal = false;
    const box = app.querySelector(sel);
    if (!box) return;
    const r = box.querySelector('.qreveal');
    const ta = box.querySelector('.qtext');
    if (r) r.remove();
    if (ta) { ta.hidden = false; ta.style.height = 'auto'; ta.style.height = `${ta.scrollHeight + 2}px`; }
    box.classList.remove('revealing');
  }, ms);
}

function quoteEdit(key, field, value, delta) {
  const id = qkLead(key);
  const l = P.leads.find((x) => x.id === id);
  const ls = l && leadSpec(l);
  const q = Q[key];
  if (!ls || !q) return;
  const s = { ...q.spec };
  if (field === 'top' || field === 'bottom') {
    const r = rowsOf(s.teeth);
    const n = Math.max(0, Math.min(10, (field === 'top' ? r.top : r.bottom) + Number(delta)));
    if ((field === 'top' ? n + r.bottom : r.top + n) === 0) return;
    const orig = rowsOf(ls.spec.teeth);
    const top = field === 'top' ? rowIds('T', n, orig.topIds) : rowIds('T', r.top, r.topIds);
    const bottom = field === 'bottom' ? rowIds('B', n, orig.bottomIds) : rowIds('B', r.bottom, r.bottomIds);
    s.teeth = [...top, ...bottom].join(',');
    s.units = top.length + bottom.length;
  } else if (field === 'certified') { if (value === 'yes') s.certified = true; else delete s.certified; }
  else if (field === 'build') { if (value === (PR().weights?.pendantDefault === 'solid' ? 'solid' : 'hollow')) delete s.build; else s.build = value; }
  else s[field] = value;
  if (field === 'metal') {
    if (isDental(value)) { s.coverage = ''; s.stones = ''; s.karat = ''; }
    else if (isGold(value) && !s.karat) s.karat = ls.choices.karats.find((k) => !/silver|925/i.test(k)) || '';
    else if (!isGold(value)) s.karat = '';
  }
  if (field === 'coverage') {
    // Izbor leda iz forme: nivo za račun + dijelovi sata (bezel, face, bracelet) i tačan naziv za poruku.
    const o = ls.opts.ice?.[value];
    Object.assign(s, value ? (o ? iceFields(o) : { coverage: value, ice: '', iceParts: '' }) : { coverage: '', ice: '', iceParts: '' });
    if (value && !s.stones) s.stones = ls.choices.stones[0] || 'default';
    if (!value) { s.stones = ''; s.clarity = ''; }
  }
  if (field === 'stones' && !/natural/i.test(value)) s.clarity = '';
  if (field === 'stones' && /natural/i.test(value) && !s.clarity) s.clarity = ls.opts.clarity[0] || '';
  const prev = estimate(PR(), q.spec);
  if (prev.total != null) q.animFrom = Math.round(finalTotal(q, prev));
  q.spec = s;
  // Nove specifikacije = nova izračunata cijena; ručna cijena se ne prenosi na drugi komad.
  q.price = null;
  queueAdjSave(key);
  renderCalc(id);
}
function quoteReset(key) {
  const q = Q[key];
  if (!q) return;
  const prev = estimate(PR(), q.spec);
  if (prev.total != null) q.animFrom = Math.round(finalTotal(q, prev));
  q.spec = { ...q.suggested };
  q.price = q.basePrice ?? null;
  queueAdjSave(key);
  renderCalc(qkLead(key));
}

// ---------- Konačna cijena (slider i upis, 22.11.2026) ----------
// Dok se vuče, mijenjaju se samo broj, traka budžeta i natpis; pri puštanju se kartica crta ponovo, izmjena se
// sačuva, a stara cijena u gotovoj poruci se zamijeni novom (i u poruci Fits the budget kad se mijenja Estimated price).
function priceLive(key, value) {
  const id = qkLead(key);
  const l = P.leads.find((x) => x.id === id);
  const ls = l && leadSpec(l);
  const q = Q[key];
  if (!ls || !q) return;
  const est = estimate(PR(), q.spec);
  if (est.total == null) return;
  const calc = Math.round(est.total);
  const v = Math.max(1, Math.min(5e6, Math.round(Number(value) || 0)));
  if (q.priceFrom == null) q.priceFrom = Math.round(finalTotal(q, est));
  q.price = v === calc ? null : v;
  const box = app.querySelector(`.qprice[data-qk="${CSS.escape(key)}"]`)?.closest('.calc-box');
  if (!box) return;
  const n = box.querySelector(`.calc-num[data-qk="${CSS.escape(key)}"]`);
  if (n) n.textContent = money(v);
  const meter = box.querySelector('.bm-wrap');
  if (meter && ls.budget) meter.innerHTML = budgetMeter(v, ls.budget, ls.budgetLabel);
  const range = box.querySelector('[data-qrange]');
  const input = box.querySelector('[data-qprice]');
  if (range && document.activeElement !== range) range.value = v;
  if (range) range.style.setProperty('--p', `${((Number(range.value) - range.min) / Math.max(1, range.max - range.min)) * 100}%`);
  if (input && document.activeElement !== input) input.value = v;
  const foot = box.querySelector('.qprice-foot');
  if (foot) foot.innerHTML = priceFoot(calc, v, q);
}
function priceCommit(key) {
  const q = Q[key];
  if (!q) return;
  const est = estimate(PR(), q.spec);
  if (est.total == null) return;
  const from = q.priceFrom;
  delete q.priceFrom;
  const to = Math.round(finalTotal(q, est));
  if (from != null && from !== to) {
    swapPrice(key, from, to);
    if (slotOf(key) === 'picked') swapPrice(qkLead(key), from, to, true);
  }
  queueAdjSave(key);
  renderCalc(qkLead(key));
}
// Gotova poruka: "$2,500" postaje nova cijena (samo ako je stara cijena tačno u tekstu); ostale izmjene traže Generate again.
function swapPrice(key, from, to, other = false) {
  const q = Q[key];
  if (!q || q.msg == null || q.busy) return;
  const a = money(from);
  const b = money(to);
  if (!q.msg.includes(a)) return;
  q.msg = q.msg.split(a).join(b);
  if (!other) q.msgFor = sigOf(q);
  if (q.savedAt) queueQuoteSave(key);
}

// Izbori i cijena se čuvaju sami (pola sekunde poslije zadnje izmjene); stranica kupca ih čita odatle.
const adjTimers = {};
function queueAdjSave(key) {
  clearTimeout(adjTimers[key]);
  adjTimers[key] = setTimeout(() => saveAdjNow(key), 500);
}
async function saveAdjNow(key, { keepalive = false } = {}) {
  clearTimeout(adjTimers[key]);
  delete adjTimers[key];
  const q = Q[key];
  if (!q?.spec) return;
  const id = qkLead(key);
  const slot = slotOf(key);
  const body = { slot, spec: q.spec, price: q.price ?? null, ...(slot === 'fit' ? { show: q.show === true } : {}) };
  try {
    const res = await fetch(`/api/portal/leads/${encodeURIComponent(id)}/quote`, { method: 'PUT', credentials: 'same-origin', keepalive, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error('save');
    rememberQuote(id, slot, { spec: q.spec, price: q.price ?? null, ...(slot === 'fit' ? { show: q.show === true } : {}) });
  } catch {
    adjTimers[key] = setTimeout(() => saveAdjNow(key), 4000);
  }
}

// Poruka: server je piše (Workers AI) iz konačnih izbora i konačne cijene; animacija traje bar ~1,4 s.
const GEN_STEPS = ['Reading the specs', 'Checking the price', 'Writing the message', 'Polishing the wording'];
async function quoteGenerate(key) {
  const id = qkLead(key);
  const l = P.leads.find((x) => x.id === id);
  const ls = l && leadSpec(l);
  const q = Q[key];
  if (!ls || !q || q.busy) return;
  const spec = q.spec;
  const est = estimate(PR(), spec);
  if (est.total == null) return;
  const fin = finalTotal(q, est);
  Object.assign(q, { busy: true, error: '', step: GEN_STEPS[0] });
  renderCalc(id);
  let k = 0;
  const tick = setInterval(() => {
    k = Math.min(k + 1, GEN_STEPS.length - 1);
    q.step = GEN_STEPS[k];
    const el = app.querySelector(`aside[data-calc="${CSS.escape(id)}"] .qmsg-wrap[data-qk="${CSS.escape(key)}"] .qgen-step`);
    if (el) { el.classList.remove('swap'); void el.offsetWidth; el.textContent = q.step; el.classList.add('swap'); }
  }, 900);
  const slot = slotOf(key);
  // Poruka zaključava cijenu (žive cijene metala ne mijenjaju već poslatu ponudu); "Use calculated" je otključava.
  const priceBefore = q.price;
  if (q.price == null) q.price = Math.round(fin);
  const body = { ...quoteBody(ls, spec, adjusted(est, q)), slot, spec, price: q.price, msgFor: sigOf(q) };
  body.total = Math.round(fin);
  // "Fits the budget" sa izmjenama: poruka kaže šta se mijenja u odnosu na Estimated price (kako je zlatar ostavi)
  // i novu cijenu naspram njene konačne cijene.
  if (slot === 'fit') {
    const pq = Q[`${id}|p`] || quoteState(l, ls, `${id}|p`);
    const pe = estimate(PR(), pq.spec);
    const orig = pe.total == null ? null : finalTotal(pq, pe);
    body.changes = specDiff({ ...ls, spec: pq.spec }, spec);
    if (body.changes.length && orig != null && Math.round(orig) !== body.total) Object.assign(body, { mode: 'fit', originalTotal: Math.round(orig), inBudget: !Number.isFinite(ls.budget?.high) || fin <= ls.budget.high });
  }
  const t0 = Date.now();
  try {
    const res = await api(`/api/portal/leads/${encodeURIComponent(id)}/quote`, { method: 'POST', body: JSON.stringify(body), json: true });
    await new Promise((ok) => setTimeout(ok, Math.max(0, 1400 - (Date.now() - t0))));
    Object.assign(q, { msg: res.message, source: res.source, msgFor: sigOf(q), reveal: true, edited: false, savedAt: res.saved?.at || null, saveError: '' });
    if (res.saved) rememberQuote(id, slot, res.saved);
  } catch (err) {
    q.error = err.message || 'Could not write the message. Try again.';
    q.price = priceBefore;
  } finally {
    clearInterval(tick);
    q.busy = false;
    renderCalc(id);
  }
}

// ---------- Čuvanje izmjena poruke (19.11.2026) ----------
// Svaka izmjena u polju se sačuva sama (pola sekunde poslije kucanja, odmah kad polje izgubi fokus ili se stranica zatvori).
const SAVE_DELAY = 600;
const saveTimers = {};
function savedLabel(q) {
  if (q.saving) return 'Saving…';
  if (q.saveError) return q.saveError;
  if (!q.savedAt) return '';
  return `${q.edited ? 'Edited' : 'Saved'} ${stz(q.savedAt, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`;
}
function showSaved(key) {
  const el = app.querySelector(`[data-qsaved="${CSS.escape(key)}"]`);
  if (el && Q[key]) el.textContent = savedLabel(Q[key]);
}
function rememberQuote(id, slot, saved) {
  const l = P.leads.find((x) => x.id === id);
  if (!l) return;
  l.quotes = { ...(l.quotes || {}), [slot]: { ...(l.quotes?.[slot] || {}), ...saved } };
  leadStore.update(id, { quotes: l.quotes }, P.counts);
}
function queueQuoteSave(key) {
  const q = Q[key];
  if (!q) return;
  q.dirty = true;
  clearTimeout(saveTimers[key]);
  saveTimers[key] = setTimeout(() => saveQuoteNow(key), SAVE_DELAY);
}
async function saveQuoteNow(key, { keepalive = false } = {}) {
  clearTimeout(saveTimers[key]);
  const q = Q[key];
  if (!q || !q.dirty || q.msg == null || !q.savedAt) return;
  const id = qkLead(key);
  const slot = key.endsWith('|p') ? 'picked' : 'fit';
  const msg = q.msg;
  q.dirty = false;
  q.saving = true;
  showSaved(key);
  try {
    const res = await fetch(`/api/portal/leads/${encodeURIComponent(id)}/quote`, { method: 'PUT', credentials: 'same-origin', keepalive, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ slot, message: msg, msgFor: q.msgFor || undefined }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Could not save');
    Object.assign(q, { edited: true, savedAt: data.at, saveError: '' });
    rememberQuote(id, slot, { msg, edited: true, at: data.at, msgFor: q.msgFor });
  } catch (err) {
    q.dirty = true;
    q.saveError = 'Not saved, retrying…';
    clearTimeout(saveTimers[key]);
    saveTimers[key] = setTimeout(() => saveQuoteNow(key), 4000);
  } finally {
    q.saving = false;
    showSaved(key);
    const head = app.querySelector(`.qout[data-qk="${CSS.escape(key)}"] .qout-head em`);
    if (head && q.edited) head.textContent = 'edited';
  }
}
// Zatvaranje taba ili odlazak sa stranice: nesačuvana izmjena ide odmah (keepalive preživi zatvaranje).
const flushQuotes = () => {
  for (const k of Object.keys(Q)) if (Q[k]?.dirty) saveQuoteNow(k, { keepalive: true });
  for (const k of Object.keys(adjTimers)) saveAdjNow(k, { keepalive: true });
};
// Otvorena kartica ponude ostaje otvorena kroz ponovno crtanje.
app.addEventListener('toggle', (e) => { const k = e.target.dataset?.qbox; if (k && Q[k]) Q[k].boxOpen = e.target.open; }, true);
addEventListener('pagehide', flushQuotes);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushQuotes(); });

// ---------- Bookings (19.11.2026) ----------
// Kupci koji su na svojoj stranici kliknuli Reserve with a deposit ili Book an appointment. Obavještenje u portalu:
// broj novih na tabu i traka na vrhu; provjera svakih 60 s, otvaranje taba ih označi kao viđene.
async function loadBookings() {
  try { P.bookings = await api('/api/portal/bookings'); } catch { P.bookings = P.bookings || null; }
}
async function pollBookings() {
  const before = P.bookings?.unseen || 0;
  const lastBefore = P.bookings?.items?.[0]?.lastAt || 0;
  await loadBookings();
  const changed = (P.bookings?.unseen || 0) !== before || (P.bookings?.items?.[0]?.lastAt || 0) !== lastBefore;
  if (!changed) return;
  // Bez ponovnog crtanja cijele stranice (zlatar možda kuca poruku): samo tab i traka.
  const nav = app.querySelector('nav.tabs');
  if (nav) nav.outerHTML = portalTabs();
  const al = app.querySelector('.bk-alert');
  const html = bookingAlert();
  if (al) al.outerHTML = html || '<span hidden></span>';
  else if (html) app.querySelector('nav.tabs')?.insertAdjacentHTML('afterend', html);
  if (P.tab === 'bookings' && !P.bkDirty && !app.querySelector('.bk-list textarea:focus')) render();
}
async function openBookings() {
  await Promise.all([loadBookings(), api('/api/portal/booking').then((r) => { P.bookingCfg = r; }).catch(() => {})]);
  render();
  if (!P.bookings?.unseen || readOnly()) return;
  try { await api('/api/portal/bookings/seen', { method: 'POST' }); } catch {}
}
const BK_LABEL = { deposit: 'Reserve with a deposit', appointment: 'Book an appointment' };
const OPTION_LABEL = { picked: 'Option 1 · Their design', fit: 'Option 2 · Fits the budget' };
function bookingAlert() {
  const n = P.bookings?.unseen || 0;
  if (!n || P.tab === 'bookings') return '';
  const ap = (P.bookings.appointments || []).find((x) => x.isNew);
  const dp = (P.bookings.deposits || []).find((x) => x.isNew);
  const it = P.bookings.items.find((x) => x.isNew);
  const first = ap || dp || it;
  const what = ap ? `booked ${ap.kind === 'online' ? 'an online consultation' : 'a studio visit'} for ${apptWhen(ap.start)}` : dp ? (dp.paidAt ? 'paid the deposit' : dp.fulfillment ? 'answered the next-step questions' : 'came back from the deposit page')
    : it?.actions[0]?.action === 'appointment' ? 'wants to book an appointment' : 'wants to reserve with a deposit';
  return `<div class="bk-alert" role="status"><span class="bk-dot" aria-hidden="true"></span><p><b>${n === 1 ? `${esc(first.name)} ${what}` : `${n} new booking requests`}</b><span>${n === 1 ? (ap ? 'It is on the Bookings tab and in GoHighLevel.' : 'Open Bookings for the details and the next step.') : `Latest: ${esc(first.name)} ${what}.`}</span></p><button type="button" class="btn small" data-act="see-bookings">View bookings</button></div>`;
}
function bookingClicksView() {
  const b = P.bookings;
  const intro = '<h2 class="bk-h">Button presses</h2><p class="note bk-intro">Customers who pressed <b>Reserve with a deposit</b> or <b>Book an appointment</b> on their page.</p>';
  if (!b.items.length) return `${intro}<p class="empty">None yet.</p>`;
  const rows = b.items.map((x) => {
    const acts = x.actions.slice(0, 6).map((a) => `<li class="${a.at > b.seenAt ? 'is-new' : ''}"><b>${esc(BK_LABEL[a.action] || a.action)}</b>${a.option ? `<span>${esc(OPTION_LABEL[a.option] || a.option)}${a.total ? ` · ${money(a.total)}` : ''}</span>` : ''}<time>${esc(when(a.at))}</time>${a.at > b.seenAt ? '<em>New</em>' : ''}</li>`).join('');
    return `<article class="bk${x.isNew ? ' is-new' : ''}">
      <div class="bk-img">${x.img ? `<img src="${esc(x.img)}" alt="" width="96" height="96" loading="lazy" data-zoom tabindex="0" />` : '<span>No picture</span>'}</div>
      <div class="bk-main">
        <div class="bk-top"><h3>${esc(x.name)}</h3><span class="pill">${esc(x.piece ? x.piece[0].toUpperCase() + x.piece.slice(1) : 'Piece')}</span><span class="pill s-${esc(x.status)}">${esc((STATUSES.find(([v]) => v === x.status) || [, x.status])[1])}</span></div>
        <div class="contact"><span class="cpair"><a href="mailto:${esc(x.email)}">${esc(x.email)}</a>${copyBtn(x.email, 'email', x.id, 'email')}</span><span class="cpair"><a href="tel:${esc(String(x.phone).replace(/[^\d+]/g, ''))}">${esc(x.phone)}</a>${copyBtn(x.phone, 'phone number', x.id, 'phone')}</span></div>
        <ul class="bk-acts">${acts}</ul>
        <div class="bk-links"><button type="button" class="btn small" data-see-lead="${esc(x.email)}">See lead</button>${x.page ? `<a class="btn small ghost" href="${esc(x.page)}?preview=1" target="_blank" rel="noopener">Open their page ↗</a>` : ''}<span class="bk-views">${x.views ? `Page viewed ${x.views}×` : ''}</span></div>
      </div>
    </article>`;
  }).join('');
  return `${intro}<div class="bk-list">${rows}</div>`;
}

// Termini, depoziti i podešavanje kalendara (25.11.2026).
const apptWhen = (t, o = {}) => { const tz = P.bookings?.booking?.tz; try { return new Date(t).toLocaleString('en-US', { timeZone: tz || undefined, weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', ...o }); } catch { return when(t); } };
const apptDay = (t) => apptWhen(t, { hour: undefined, minute: undefined, weekday: 'long', month: 'long' });
const APPT_ST = { booked: 'Booked', done: 'Done', noshow: 'No-show', cancelled: 'Cancelled' };
// Kalendar termina u Bookings (30.11.2026, Ognjen): desna polovina gornjeg dijela, mjesec po danima,
// ikonica za posjetu studiju i za online; prelaz mišem pokaže sve termine tog dana, klik vodi do termina u listi.
const IC_STUDIO = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9l1.5-5h15L21 9"/><path d="M3 9h18v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M5 13.5V20h14v-6.5"/><path d="M10 20v-4h4v4"/></svg>';
const IC_ONLINE = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="M15.5 10.5l6-3.5v10l-6-3.5z"/></svg>';
function bookingCalendar() {
  const b = P.bookings;
  if (!b) return '<aside class="bkc" aria-busy="true"><p class="empty" role="status">Loading calendar…</p></aside>';
  const tz = b.booking?.tz || undefined;
  const ymd = (t) => { try { return new Date(t).toLocaleDateString('en-CA', { timeZone: tz }); } catch { return new Date(t).toISOString().slice(0, 10); } };
  const today = ymd(Date.now());
  const [ty, tm] = today.split('-').map(Number);
  const first = new Date(Date.UTC(ty, tm - 1 + (P.bkMonth || 0), 1));
  const y = first.getUTCFullYear(), m = first.getUTCMonth();
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7;   // ponedjeljak prvi
  const byDay = {};
  for (const a of b.appointments || []) {
    if (a.status === 'cancelled') continue;
    (byDay[ymd(a.start)] ||= []).push(a);
  }
  Object.values(byDay).forEach((l) => l.sort((p, q) => p.start - q.start));
  const tm12 = (t) => apptWhen(t, { weekday: undefined, month: undefined, day: undefined });
  const kindOf = (a) => (a.kind === 'online' ? 'online' : 'studio');
  const howOf = (a) => (a.kind === 'online' ? (a.via === 'video' ? 'Video call' : 'Phone call') : a.purpose === 'mold' ? 'Studio · mold' : a.purpose === 'pickup' ? 'Studio · pick up' : 'Studio visit');
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push('<div class="bkc-d out" aria-hidden="true"></div>');
  let monthCount = 0;
  for (let d = 1; d <= days; d++) {
    const key = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const list = byDay[key] || [];
    monthCount += list.length;
    const past = key < today;
    const chips = list.slice(0, 2).map((a) => `<button type="button" class="bkc-a ${kindOf(a)} st-${esc(a.status)}" data-bkc-go="${esc(a.id)}" aria-label="${esc(`${howOf(a)}, ${tm12(a.start)}, ${a.name}`)}">${kindOf(a) === 'online' ? IC_ONLINE : IC_STUDIO}<span>${esc(tm12(a.start).replace(':00', '').replace(/\s?([AP])M$/i, (_, x) => x.toLowerCase()))}</span></button>`).join('');
    const more = list.length > 2 ? `<span class="bkc-more">+${list.length - 2}</span>` : '';
    const pop = list.length ? `<div class="bkc-pop" role="tooltip"><b>${esc(new Date(Date.UTC(y, m, d)).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' }))}</b>${list.map((a) => `<button type="button" class="bkc-row ${kindOf(a)} st-${esc(a.status)}" data-bkc-go="${esc(a.id)}"><i>${kindOf(a) === 'online' ? IC_ONLINE : IC_STUDIO}</i><span class="t">${esc(tm12(a.start))}</span><span class="n">${esc(a.name)}</span><span class="h">${esc(howOf(a))}${a.status !== 'booked' ? ` · ${esc(APPT_ST[a.status] || a.status)}` : ''}</span></button>`).join('')}</div>` : '';
    cells.push(`<div class="bkc-d${key === today ? ' today' : ''}${past ? ' past' : ''}${list.length ? ' has' : ''}" ${list.length ? 'tabindex="0"' : ''}><span class="bkc-n">${d}</span><div class="bkc-as">${chips}${more}</div>${pop}</div>`);
  }
  while (cells.length % 7) cells.push('<div class="bkc-d out" aria-hidden="true"></div>');
  const title = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return `<aside class="bkc" aria-label="Appointments calendar">
    <div class="bkc-head"><h2>${esc(title)}</h2><span class="bkc-count">${monthCount ? `${monthCount} appointment${monthCount === 1 ? '' : 's'}` : 'No appointments'}</span>
      <div class="bkc-nav"><button type="button" class="bkc-btn" data-bk-month="-1" aria-label="Previous month">${CHEV[0]}</button>${P.bkMonth ? '<button type="button" class="bkc-btn txt" data-bk-month="0">Today</button>' : ''}<button type="button" class="bkc-btn" data-bk-month="1" aria-label="Next month">${CHEV[1]}</button></div></div>
    <div class="bkc-wd" aria-hidden="true">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((x) => `<span>${x}</span>`).join('')}</div>
    <div class="bkc-grid">${cells.join('')}</div>
    <div class="bkc-legend"><span class="studio">${IC_STUDIO}Studio visit</span><span class="online">${IC_ONLINE}Online consultation</span>${b.booking?.tzLabel ? `<span class="tz">Times in ${esc(b.booking.tzLabel)}</span>` : ''}</div>
  </aside>`;
}
function bookingsView() {
  const b = P.bookings;
  if (!b) return '<p class="empty" role="status">Loading bookings…</p>';
  return `${bookingSettingsView()}${appointmentsView(b)}${depositsView(b)}${bookingClicksView()}`;
}
function apptRow(a) {
  const ro = readOnly();
  const how = a.kind === 'online' ? (a.via === 'video' ? 'Video call' : 'Phone call · you call them') : a.purpose === 'mold' ? 'At the studio · mold' : a.purpose === 'pickup' ? 'At the studio · pick up' : 'At the studio';
  const time = apptWhen(a.start, { weekday: undefined, month: undefined, day: undefined });
  return `<article class="ap ap-${esc(a.status)}${a.isNew ? ' is-new' : ''}" data-ap="${esc(a.id)}">
    <div class="ap-time"><b>${esc(time)}</b><span>${a.kind === 'online' ? 'Online' : 'Visit'}</span></div>
    <div class="bk-img">${a.img ? `<img src="${esc(a.img)}" alt="" width="72" height="72" loading="lazy" data-zoom tabindex="0" />` : '<span>No picture</span>'}</div>
    <div class="ap-main">
      <div class="bk-top"><h3>${esc(a.name)}</h3>${a.ref ? `<span class="lead-ref">${esc(a.ref)}</span>` : ''}<span class="pill">${esc(a.label)}</span>${a.status !== 'booked' ? `<span class="pill ap-st">${esc(APPT_ST[a.status] || a.status)}</span>` : ''}${a.isNew ? '<span class="pill ap-new">New</span>' : ''}</div>
      <p class="ap-how">${esc(how)}${a.piece ? ` · ${esc(a.piece[0].toUpperCase() + a.piece.slice(1))}` : ''}${a.option === 'fit' ? ' · Option 2' : a.option === 'picked' ? ' · Option 1' : ''}${a.ghl === 'calendar' ? ' · in your GoHighLevel calendar' : a.ghl === 'note' ? ' · note and tags in GoHighLevel' : ''}</p>
      ${a.ghl === 'error' ? `<p class="ap-ghlerr" role="alert"><b>Not in your GoHighLevel calendar yet${a.ghlNoted ? ' (the note and tags are on the contact)' : ''}.</b> GoHighLevel answered: ${esc(a.ghlError || 'no details')} <button type="button" class="btn small" data-ap-ghl="${esc(a.id)}">Try again</button></p>` : ''}
      ${a.note ? `<p class="ap-note">"${esc(a.note)}"</p>` : ''}
      <div class="contact"><span class="cpair"><a href="tel:${esc(String(a.phone).replace(/[^\d+]/g, ''))}">${esc(a.phone)}</a>${copyBtn(a.phone, 'phone number')}</span><span class="cpair"><a href="mailto:${esc(a.email)}">${esc(a.email)}</a>${copyBtn(a.email, 'email')}</span></div>
      <div class="bk-links">${a.status === 'booked' && !ro ? `<button type="button" class="btn small" data-ap-set="done" data-ap-id="${esc(a.id)}">Done</button><button type="button" class="btn small ghost" data-ap-set="noshow" data-ap-id="${esc(a.id)}">No-show</button><button type="button" class="btn small ghost" data-ap-set="cancelled" data-ap-id="${esc(a.id)}">Cancel</button>` : ''}<button type="button" class="btn small ghost" data-see-lead="${esc(a.email)}">See lead</button>${a.page ? `<a class="btn small ghost" href="${esc(a.page)}?preview=1" target="_blank" rel="noopener">Their page ↗</a>` : ''}</div>
    </div></article>`;
}
function appointmentsView(b) {
  const list = b.appointments || [];
  const now = Date.now();
  const up = list.filter((a) => a.end > now && a.status !== 'cancelled');
  const past = list.filter((a) => !(a.end > now && a.status !== 'cancelled')).reverse();
  let last = '';
  const rows = up.map((a) => { const d = apptDay(a.start); const h = d !== last ? `<h3 class="day-head"><span>${esc(d)}</span></h3>` : ''; last = d; return h + apptRow(a); }).join('');
  const tz = b.booking?.tzLabel ? ` Times in ${esc(b.booking.tzLabel)}.` : '';
  return `<section class="bk-sec"><h2 class="bk-h">Appointments</h2>
    ${b.booking?.enabled ? `<p class="note bk-intro">Booked by customers on their design page.${tz}</p>` : '<p class="note bk-intro">The calendar is off. Turn it on above and customers book an online consultation or a studio visit on their design page.</p>'}
    ${up.length ? `<div class="ap-list">${rows}</div>` : '<p class="empty">No upcoming appointments.</p>'}
    ${past.length ? `<details class="ap-past"><summary>Past and cancelled (${past.length})</summary><div class="ap-list">${past.map(apptRow).join('')}</div></details>` : ''}
  </section>`;
}
function depositsView(b) {
  const list = b.deposits || [];
  if (!list.length) return '';
  const rows = list.map((x) => `<article class="bk dp${x.isNew ? ' is-new' : ''}">
    <div class="bk-img">${x.img ? `<img src="${esc(x.img)}" alt="" width="96" height="96" loading="lazy" data-zoom tabindex="0" />` : '<span>No picture</span>'}</div>
    <div class="bk-main">
      <div class="bk-top"><h3>${esc(x.name)}</h3>${x.ref ? `<span class="lead-ref">${esc(x.ref)}</span>` : ''}<span class="pill ${x.paidAt ? 'on' : ''}">${x.paidAt ? `Deposit paid${x.amount ? ` · ${money(x.amount)}` : ''}` : x.returnedAt ? 'Came back from the payment page' : 'No deposit recorded'}</span></div>
      <p class="ap-how">${x.paidAt ? `Paid ${esc(when(x.paidAt))}` : x.returnedAt ? `Returned ${esc(when(x.returnedAt))}, payment not confirmed by GoHighLevel yet` : ''}${x.smsAt ? ' · next-step text sent' : x.smsError ? ` · <span class="ghl-bad">text not sent: ${esc(x.smsError)}</span>` : ''}</p>
      ${x.fulfillment ? `<p class="dp-ff"><b>Next step:</b> ${esc(x.fulfillment.text)}</p>` : `<p class="dp-ff dp-wait">Waiting for their answer: in the area or not, studio visit or shipping.${x.nextUrl ? ` <span class="cpair">Link for them${copyBtn(location.origin + x.nextUrl, 'next-step link')}</span>` : ''}</p>`}
      <div class="bk-links"><button type="button" class="btn small ghost" data-see-lead="${esc(x.email)}">See lead</button>${x.page ? `<a class="btn small ghost" href="${esc(x.page)}?preview=1" target="_blank" rel="noopener">Their page ↗</a>` : ''}</div>
    </div></article>`).join('');
  return `<section class="bk-sec"><h2 class="bk-h">Deposits and next steps</h2><div class="bk-list">${rows}</div></section>`;
}
const BK_DAYS = [['mon', 'Monday'], ['tue', 'Tuesday'], ['wed', 'Wednesday'], ['thu', 'Thursday'], ['fri', 'Friday'], ['sat', 'Saturday'], ['sun', 'Sunday']];
function bookingSettingsView() {
  const r = P.bookingCfg;
  if (!r) return '';
  const c = r.settings;
  const opt = (vals, cur, fmt = (v) => `${v} min`) => vals.map((v) => `<option value="${v}" ${Number(cur) === v ? 'selected' : ''}>${fmt(v)}</option>`).join('');
  const g = P.me.ghl?.calendars || {};
  return `<details class="bk-set form-card" ${P.bkSetOpen ? 'open' : ''} data-bk-set>
    <summary><h2>Calendar on customer pages</h2><span class="pill ${c.enabled ? 'on' : ''}">${c.enabled ? 'On' : 'Off'}</span></summary>
    <p class="faint">"Book an appointment" on the customer's page shows your open times: a short online consultation to go over their design and close the sale, or a visit to the studio. Bookings show below, on the lead and in GoHighLevel.${g.online || g.visit ? ' Open times come from your GoHighLevel calendar where one is picked (Forms → GoHighLevel); your hours below are used for the rest.' : ''}</p>
    <label class="ghl-on"><input type="checkbox" data-bk="enabled" ${c.enabled ? 'checked' : ''} /><span><b>Show the calendar on customer pages</b><em>Off: the button only records the request, as before.</em></span></label>
    <div class="bks-grid">
      <div class="bks-kind"><label class="pcheck"><input type="checkbox" data-bk="online.on" ${c.kinds.online.on ? 'checked' : ''} /><span><b>Online consultation</b></span></label>
        <label><span>Length</span><select class="in" data-bk="online.minutes">${opt([5, 10, 15, 20, 30], c.kinds.online.minutes)}</select></label>
        <label><span>Video call link (optional)</span><input class="in" type="url" data-bk="online.video" value="${esc(c.kinds.online.video || '')}" placeholder="https://meet.google.com/… or Zoom" /></label>
        <label class="pcheck"><input type="checkbox" data-bk="online.meet" ${c.kinds.online.meet ? 'checked' : ''} ${g.online ? '' : 'disabled'} /><span>Google Meet link for each video call<em>${g.online ? 'Made by your GoHighLevel calendar. Needs Google connected and Google Meet as the meeting location (see the GoHighLevel setup guide).' : 'Pick the online consultation calendar in Forms → GoHighLevel first.'}</em></span></label>
        <p class="hint">Without a link or Google Meet it is a phone call: you call the customer at the time they picked. With either, they can choose phone or video.</p></div>
      <div class="bks-kind"><label class="pcheck"><input type="checkbox" data-bk="visit.on" ${c.kinds.visit.on ? 'checked' : ''} /><span><b>Studio visit</b></span></label>
        <label><span>Length</span><select class="in" data-bk="visit.minutes">${opt([15, 20, 30, 45, 60, 90], c.kinds.visit.minutes)}</select></label>
        <p class="hint">Also used for the mold or pick up visit after a deposit.</p></div>
    </div>
    <h3 class="bks-h">Opening hours</h3>
    <div class="bks-hours">${BK_DAYS.map(([k, label]) => { const h = c.hours[k]; return `<div class="bks-day"><label class="pcheck"><input type="checkbox" data-bk-open="${k}" ${h ? 'checked' : ''} /><span>${label}</span></label><input class="in" type="time" step="900" data-bk-from="${k}" value="${esc(h?.[0] || '10:00')}" ${h ? '' : 'disabled'} /><span class="faint">to</span><input class="in" type="time" step="900" data-bk-to="${k}" value="${esc(h?.[1] || '18:00')}" ${h ? '' : 'disabled'} /></div>`; }).join('')}</div>
    <div class="bks-grid bks-more">
      <label><span>Time zone</span><select class="in" data-bk="tz">${r.timezones.map(([v, t]) => `<option value="${esc(v)}" ${c.tz === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <label><span>Start times every</span><select class="in" data-bk="step">${opt([10, 15, 20, 30, 60], c.step)}</select></label>
      <label><span>Break between appointments</span><select class="in" data-bk="buffer">${opt([0, 5, 10, 15, 30], c.buffer)}</select></label>
      <label><span>Earliest booking</span><select class="in" data-bk="notice">${opt([0, 1, 2, 4, 12, 24, 48], c.notice, (v) => (v ? `${v} hour${v === 1 ? '' : 's'} ahead` : 'Right away'))}</select></label>
      <label><span>Bookable days ahead</span><select class="in" data-bk="days">${opt([7, 14, 21, 30, 60], c.days, (v) => `${v} days`)}</select></label>
      <label><span>Closed on (dates)</span><input class="in" type="text" data-bk="closed" value="${esc((c.closed || []).join(', '))}" placeholder="2026-12-25, 2027-01-01" /></label>
    </div>
    <h3 class="bks-h">After the deposit</h3>
    <div class="bks-grid">
      <label><span>Your state, for "Are you in …?"</span><input class="in" type="text" data-bk="region" maxlength="30" value="${esc(c.region || '')}" placeholder="Colorado" /></label>
      <label class="pcheck bks-kit"><input type="checkbox" data-bk="moldKit" ${c.moldKit ? 'checked' : ''} /><span>Grillz customers out of state get a mold kit by mail</span></label>
    </div>
    <div class="pfoot"><button type="button" class="btn gold" data-act="bk-save">Save calendar</button><span class="psaved" data-bk-msg role="status"></span></div>
  </details>`;
}
function readBooking() {
  const box = app.querySelector('[data-bk-set]');
  const v = (k) => box.querySelector(`[data-bk="${k}"]`);
  const hours = Object.fromEntries(BK_DAYS.map(([k]) => [k, box.querySelector(`[data-bk-open="${k}"]`).checked ? [box.querySelector(`[data-bk-from="${k}"]`).value, box.querySelector(`[data-bk-to="${k}"]`).value] : null]));
  return {
    enabled: v('enabled').checked, tz: v('tz').value, step: Number(v('step').value), buffer: Number(v('buffer').value), notice: Number(v('notice').value), days: Number(v('days').value),
    closed: v('closed').value.split(/[\s,]+/).filter(Boolean), region: v('region').value, moldKit: v('moldKit').checked, hours,
    kinds: { online: { on: v('online.on').checked, minutes: Number(v('online.minutes').value), video: v('online.video').value.trim(), meet: !!v('online.meet')?.checked }, visit: { on: v('visit.on').checked, minutes: Number(v('visit.minutes').value) } },
  };
}
async function saveBooking() {
  const msg = app.querySelector('[data-bk-msg]');
  const body = readBooking();
  const bad = Object.entries(body.hours).find(([, h]) => h && !(h[0] < h[1]));
  if (bad) { if (msg) msg.textContent = `${BK_DAYS.find(([k]) => k === bad[0])[1]}: the closing time must be after the opening time.`; return; }
  if (msg) msg.textContent = 'Saving…';
  try {
    P.bookingCfg = await api('/api/portal/booking', { method: 'PUT', body: JSON.stringify({ settings: body }), json: true });
    P.bkSetOpen = true;
    P.bkDirty = false;
    await loadBookings();
    render();
    const m2 = app.querySelector('[data-bk-msg]');
    if (m2) m2.textContent = P.bookingCfg.settings.enabled ? 'Saved. Customers can book on their pages now.' : 'Saved.';
  } catch (err) { if (msg) msg.textContent = err.message || 'Could not save.'; }
}
// Podešavanje kalendara: dan bez radnog vremena gasi polja; dok zlatar mijenja, osvježavanje taba ne briše upisano.
app.addEventListener('change', (e) => {
  const d = e.target.dataset?.bkOpen;
  if (d) app.querySelectorAll(`[data-bk-from="${d}"], [data-bk-to="${d}"]`).forEach((el) => { el.disabled = !e.target.checked; });
  if (e.target.closest?.('[data-bk-set]')) P.bkDirty = true;
});
app.addEventListener('input', (e) => { if (e.target.closest?.('[data-bk-set]')) P.bkDirty = true; });
app.addEventListener('toggle', (e) => { if (e.target.matches?.('[data-bk-set]')) P.bkSetOpen = e.target.open; }, true);
// Slika koja se ne učita (30.11.2026: crni kvadrat umjesto rendera i prazne sličice inspiracije) ne ostaje crna:
// okvir kaže da se nije učitala i nudi ponovni pokušaj; greška ide u konzolu sa adresom radi dijagnoze.
app.addEventListener('error', (e) => {
  const img = e.target;
  if (img?.tagName !== 'IMG' || !img.closest('.shot, .thumbs, .bk-img')) return;
  const box = img.closest('.shot') || img.closest('figure') || img.parentElement;
  if (!box || box.classList.contains('img-broken')) return;
  console.warn('[portal] image failed', img.currentSrc || img.src);
  box.classList.add('img-broken');
  box.insertAdjacentHTML('beforeend', `<span class="img-fail" role="status">Picture didn't load<button type="button" class="btn small ghost" data-img-retry>Try again</button></span>`);
}, true);
app.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-img-retry]');
  if (!b) return;
  e.stopPropagation();
  const box = b.closest('.img-broken');
  const img = box?.querySelector('img');
  if (!img) return;
  box.classList.remove('img-broken');
  b.parentElement.remove();
  const u = new URL(img.getAttribute('src'), location.href);
  u.searchParams.set('r', Date.now().toString(36));
  img.loading = 'eager';
  img.src = u.pathname + u.search;
}, true);
// Traka "See other generations" ostaje otvorena kroz ponovna crtanja liste.
app.addEventListener('toggle', (e) => { const id = e.target.dataset?.gen; if (id) { if (e.target.open) P.genOpen.add(id); else P.genOpen.delete(id); } }, true);
async function setApptStatus(id, status) {
  if (status === 'cancelled' && !(await JLUI.confirm('Cancel this appointment? It is cancelled in GoHighLevel too. Let the customer know.'))) return;
  try { await api(`/api/portal/appointments/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ status }), json: true }); await loadBookings(); render(); }
  catch (err) { JLUI.alert(err.message || 'Could not change the appointment.'); }
}

// ---------- Tab Pricing: tabela cijena zlatara ----------
// Primjer računa kamenja u Pricing tabu (22.11.2026): bira se komad i kamen, račun ide iz cijena upisanih u polja
// (i prije Save), korak po korak kao u "How it's priced".
const PEX_PIECES = [
  { key: 'chain', label: 'Chain 20" × 10 mm', spec: { type: 'chain', lengthIn: 20, widthMm: 10, coverage: 'full' } },
  { key: 'ring', label: 'Ring size 8, 1 ct center', spec: { type: 'ring', ringSize: 8, coverage: 'half', centerCt: 1 } },
  { key: 'pendant', label: 'Pendant 2"', spec: { type: 'pendant', sizeIn: 2, coverage: 'full' } },
  { key: 'watch', label: 'Watch 40 mm bust-down', spec: { type: 'watch', caseMm: 40, coverage: 'full' } },
];
const PEX = { piece: 'chain', stone: null };
function pexPrice(path) {
  const el = app.querySelector(`[data-price="${CSS.escape(path)}"]`);
  const v = el ? Number(el.value) : path.split('.').reduce((o, k) => o?.[k], P.me.pricing || {});
  return Number.isFinite(v) && v > 0 ? v : null;
}
const pexStones = () => [...new Map(Object.values(P.me.formSpecs || {}).flatMap((s) => (s.stones || []).filter((o) => o.value !== 'none').map((o) => o.label)).filter(Boolean).map((x) => [pkey(x), x])).values()];
function stoneExample(stones, pr = PR()) {
  const list = stones.length ? stones : ['Lab-grown diamonds'];
  const stone = list.find((x) => x === PEX.stone) || list.find((x) => /lab/i.test(x)) || list[0];
  const piece = PEX_PIECES.find((x) => x.key === PEX.piece) || PEX_PIECES[0];
  const lay = stoneLayout(piece.spec);
  const cover = { full: 'fully iced', half: 'half iced', accents: 'accents' }[piece.spec.coverage];
  const n = lay.count.toLocaleString('en-US');
  const e = estimate(pr, { ...piece.spec, metal: piece.spec.type === 'watch' ? 'Stainless steel' : '', stones: stone });
  const keep = e.lines.filter((l) => /^(Stones|Pavé|Setting|Center stone|Stud stones|Prong|Moissanite)/.test(l.label));
  const rows = [
    ['Surface to cover', `${piece.label}, ${cover}`, `${lay.area.toLocaleString('en-US')} mm²`],
    ['Stones that fit', `${lay.d} mm round stones, packed with room for the prongs`, `${n} stones`],
    ...keep.map((l) => { const m = l.label.match(/^([^:]+):\s*(.*)$/); return [m ? m[1] : l.label, m ? m[2] : '', money(l.amount)]; }),
  ];
  const total = keep.reduce((t, l) => t + l.amount, 0);
  const chart = keep.some((l) => /chart/.test(l.label));
  const watch = keep.some((l) => /watch price list/.test(l.label));
  return `<p class="pex-title">Example: how an estimate is worked out</p>
    <div class="qchips pex-chips" role="group" aria-label="Example piece">${PEX_PIECES.map((x) => `<button type="button" class="qchip ${x.key === piece.key ? 'on' : ''}" aria-pressed="${x.key === piece.key}" data-pex-piece="${x.key}">${esc(x.label)}</button>`).join('')}</div>
    <div class="qchips pex-chips" role="group" aria-label="Example stone">${list.map((x) => `<button type="button" class="qchip ${x === stone ? 'on' : ''}" aria-pressed="${x === stone}" data-pex-stone="${esc(x)}">${esc(x)}</button>`).join('')}</div>
    <ol class="pex-steps">${rows.map(([a, b, c]) => `<li><span class="pex-a">${esc(a)}</span><span class="pex-b">${esc(b)}</span><b>${c}</b></li>`).join('')}</ol>
    <p class="pex-total"><span>${watch ? 'Stones, setting and labor' : 'Stones and setting'} in this estimate</span><b>${keep.length ? money(total) : '<i>add a price</i>'}</b></p>
    <p class="hint">${chart ? 'From the diamond chart: retail price per stone × stones, plus setting labor per stone (no markup).' : watch ? 'From the watch price list (no markup).' : 'Per carat: carats × your price per carat, plus setting per stone.'} Metal, piece labor and your markup come on top.</p>`;
}
function renderStoneExample() { renderPriceExamples(); }
let pexTimer = 0;
const schedulePriceExamples = () => { clearTimeout(pexTimer); pexTimer = setTimeout(renderPriceExamples, 150); };

// ---------- Žive cijene metala u Pricing tabu (22.11.2026) ----------
// Polje sa data-mkt je zaključano dok je Live (pokazuje današnju cijenu); zlatarev broj ostaje u data-custom.
const mktOf = (label) => (/platinum/i.test(label) ? 'platinum' : /silver|925/i.test(label) ? 'silver' : null);
const mktGram = (k, factor = 1) => (P.me.market?.[k] > 0 ? Math.round(P.me.market[k] * factor * 100) / 100 : null);
function mktInp(k, path, custom, factor = 1) {
  const live = isLive(P.me.pricing, k) && mktGram(k) != null;
  const v = live ? mktGram(k, factor) : custom;
  return `<input class="in pin ${live ? 'is-live' : ''}" type="number" min="0" step="0.01" inputmode="decimal" data-price="${esc(path)}" data-mkt="${k}" data-factor="${factor}" data-custom="${custom ?? ''}" value="${v ?? ''}" ${live ? 'disabled title="Live market price. Switch to Custom to enter your own."' : ''} />`;
}
function mktNote(k) {
  const m = P.me.market;
  if (!(m?.[k] > 0)) return '<span class="pmkt-off">Live price not available right now; your custom price is used.</span>';
  const at = m[`${k}At`] ? new Date(m[`${k}At`]).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
  return `Today $${Number(m[`${k}Oz`]).toLocaleString('en-US', { maximumFractionDigits: 2 })}/oz = <b>$${mktGram(k).toFixed(2)}/g</b>${at ? ` · ${esc(at)}` : ''}`;
}
function mktRow(m, pr) {
  const live = isLive(pr, m.key);
  const seg = `<div class="pseg" role="group" aria-label="${esc(m.label)} price source"><button type="button" class="${live ? 'on' : ''}" aria-pressed="${live}" data-live="${m.key}" data-on="1">Live</button><button type="button" class="${live ? '' : 'on'}" aria-pressed="${!live}" data-live="${m.key}" data-on="0">Custom</button></div>`;
  const input = m.key === 'gold' ? mktInp('gold', 'goldSpot', pr.goldSpot) : '';
  return `<div class="pmkt" data-mkt-row="${m.key}"><div class="pmkt-top"><span class="pmkt-l">${esc(m.label)}, $ per gram</span>${seg}</div>
    ${input ? `<div class="pmkt-in">${input}</div>` : `<p class="pmkt-where">${live ? 'Live price is used for every metal with this name.' : 'Enter your price in "Metal price per gram".'}</p>`}
    <p class="pmkt-note">${mktNote(m.key)}</p></div>`;
}
function setLive(k, on) {
  if (!P.me.pricing) P.me.pricing = {};
  P.me.pricing.live = { ...(P.me.pricing.live || {}), [k]: on };
  for (const b of app.querySelectorAll(`[data-live="${k}"]`)) { const me = (b.dataset.on === '1') === on; b.classList.toggle('on', me); b.setAttribute('aria-pressed', String(me)); }
  for (const el of app.querySelectorAll(`[data-mkt="${k}"]`)) {
    const live = on && mktGram(k) != null;
    if (live) { if (!el.disabled) el.dataset.custom = el.value; el.value = mktGram(k, Number(el.dataset.factor) || 1); }
    else if (el.disabled) el.value = el.dataset.custom || '';
    el.disabled = live;
    el.classList.toggle('is-live', live);
  }
  const where = app.querySelector(`[data-mkt-row="${k}"] .pmkt-where`);
  if (where) where.textContent = on ? 'Live price is used for every metal with this name.' : 'Enter your price in "Metal price per gram".';
}

// ---------- Težine lanaca iz 14K kataloga (25.11.2026) ----------
// Stilovi lanca/narukvice iz formi zlatara, uz red kataloga koji im daje grame (zlatar ga može promijeniti).
const CW_EX = { chain: { widthMm: 8, lengthIn: 22 }, bracelet: { widthMm: 8, lengthIn: 8 } };
function chainStyles() {
  const out = new Map();
  for (const s of Object.values(P.me.formSpecs || {})) for (const [t, list] of Object.entries(s.styles || {})) for (const o of list) {
    const k = pkey(o.value);
    if (!out.has(k)) out.set(k, { key: k, label: o.label.replace(/-+$/, ''), types: new Set() });
    out.get(k).types.add(t);
  }
  return [...out.values()].map((x) => ({ ...x, types: [...x.types] }));
}
const cwLineOf = (k) => { const m = P.me.pricing?.chainWeights?.map; return m && Object.prototype.hasOwnProperty.call(m, k) ? m[k] : defaultChainLine(k); };
function cwExample(styleKey, lineKey, type) {
  if (!lineKey) return '<span class="pcw-ex off">Uses grams per piece from Weight and labor</span>';
  // Primjer na širini koju katalog ima (najbliža 8 mm), da tanki stilovi (Box, Cable) ne pokazuju razvučen broj.
  const line = chainLine(lineKey);
  const base = CW_EX[type] || CW_EX.chain;
  const mm = line ? line.rows.map((r) => r.mm).reduce((b, x) => (Math.abs(x - base.widthMm) < Math.abs(b - base.widthMm) ? x : b)) : base.widthMm;
  const ex = { ...base, widthMm: mm };
  const w = chainWeight({ chainWeights: { on: true, map: { [styleKey]: lineKey } } }, { type, style: styleKey, metal: 'Yellow gold', karat: '14K', ...ex });
  return w && !w.out ? `<span class="pcw-ex">${type === 'bracelet' ? 'Bracelet' : 'Chain'} ${ex.widthMm} mm × ${ex.lengthIn}" in 14K = <b>${w.grams} g</b></span>` : '';
}
function chainWeightsView(pr) {
  const cw = pr.chainWeights || {};
  const styles = chainStyles();
  const lens = (line) => [...new Set(line.rows.flatMap((r) => Object.keys(r.w).map(Number)))].sort((a, b) => a - b);
  const opt = (sel) => `<option value="" ${sel === '' ? 'selected' : ''}>Grams per piece</option>${CHAIN_CATALOG.map((l) => `<option value="${l.key}" ${sel === l.key ? 'selected' : ''}>${esc(l.label)} (${esc(l.code)})</option>`).join('')}`;
  const rows = styles.map((st) => { const lk = cwLineOf(st.key); const t = st.types.includes('chain') ? 'chain' : 'bracelet'; return `<div class="pcw-row"><span class="pcw-name">${esc(st.label)}<small>${st.types.map((x) => (x === 'chain' ? 'Chain' : 'Bracelet')).join(' · ')}</small></span><select class="in pcw-sel" data-cw-style="${esc(st.key)}" data-cw-type="${t}" aria-label="Catalog weights for ${esc(st.label)}">${opt(lk)}</select><span class="pcw-exw" data-cw-ex="${esc(st.key)}">${cwExample(st.key, lk, t)}</span></div>`; }).join('');
  const tiles = CHAIN_CATALOG.map((l) => {
    const ls = lens(l);
    const rs = [...l.rows].sort((a, b) => b.mm - a.mm);
    return `<figure class="pcw-tile"><img src="/library/chain-catalog/${esc(l.image)}.webp" alt="${esc(l.label)} chain" width="480" height="120" decoding="async" /><figcaption><b>${esc(l.label)}</b><span>${esc(l.code)} · ${rs[rs.length - 1].mm} to ${rs[0].mm} mm</span></figcaption>
      <details><summary>Weights in grams</summary><div class="pcw-table" style="grid-template-columns: 52px repeat(${ls.length}, minmax(34px, 1fr))"><span class="pcw-hd pcw-mm">mm</span>${ls.map((x) => `<span class="pcw-hd">${x}"</span>`).join('')}${rs.map((r) => `<span class="pcw-mm">${r.mm}</span>${ls.map((x) => `<span>${r.w[x] != null ? r.w[x] : ''}</span>`).join('')}`).join('')}</div></details></figure>`;
  }).join('');
  return `<h2 class="psec">Chain and bracelet weights</h2>
    <div class="pcard2 pwide pcw">
      <label class="pcheck"><input type="checkbox" data-cw-on ${cw.on ? 'checked' : ''} /><span>Price the metal of chains and bracelets by the weight chart below: style, width and length give the grams (14K yellow gold), other karats and metals are worked out by weight (10K × 0.89, 18K × 1.19, silver × 0.79, platinum × 1.64). Off = grams per piece from Weight and labor.</span></label>
      <p class="hint">Width between two rows of the chart = in between; a little wider or thinner than the chart = the nearest row scaled by width; far outside the chart (for example a 8 mm box chain) = grams per piece. Lengths that are not listed use grams per inch. Styles with no chart (tennis, flat Cuban, Byzantine…) keep grams per piece.</p>
      ${styles.length ? `<h3 class="pcw-h">Your styles</h3><div class="pcw-rows">${rows}</div>` : '<p class="hint">No chain or bracelet styles in your forms.</p>'}
      <h3 class="pcw-h">The chart</h3>
      <div class="pcw-grid">${tiles}</div>
    </div>`;
}
// Pricing tab (27.11.2026, redizajn): podtabovi umjesto jedne duge strane. Svi podtabovi su u stranici (samo sakriveni),
// pa Save čita svako polje kao i ranije, a prelazak između podtabova ne briše ništa što još nije sačuvano.
const PR_TABS = [
  ['metal', 'Metals & labor'], ['stones', 'Diamonds & stones'], ['watch', 'Watches'], ['grillz', 'Grillz'], ['chains', 'Chains'], ['quote', 'Quote & alerts'],
];
P.prTab = safe(() => localStorage.getItem('jl_pr_tab')) || 'metal';
const DIA_RANGES = [['all', 'All sizes'], ['1-2', '1–2 mm'], ['2.1-3', '2.1–3 mm'], ['3.1-5', '3.1–5 mm'], ['5.1-7', '5.1–7 mm'], ['7.1-10', '7.1–10 mm']];
P.diaRange = P.diaRange || 'all';
const inRange = (mm, r) => { if (r === 'all') return true; const [a, b] = r.split('-').map(Number); return mm >= a - 1e-9 && mm <= b + 1e-9; };
// Tabela dijamanata: maloprodajna cijena po kamenu (natural, lab, ušteda) i rad ugradnje po kamenu, grupisana zaglavlja.
function diamondChartView(pr) {
  const d = pr.diamonds || {};
  const chart = d.chart || {};
  const keys = Object.keys({ ...SUGGESTED_PRICING.diamonds.chart, ...chart }).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
  const cell = (k, c, ph) => `<input class="dt-in" type="number" min="0" step="${c === 'ct' ? '0.001' : '1'}" inputmode="decimal" data-price="diamonds.chart.${k}.${c}" value="${chart[k]?.[c] ?? ''}" placeholder="${ph ?? ''}" aria-label="${c} at ${Number(k.slice(1)) / 10} mm" />`;
  const rows = keys.map((k) => {
    const mm = Number(k.slice(1)) / 10;
    const r = chart[k] || {};
    const save = r.natural > 0 && r.lab > 0 ? Math.round((1 - r.lab / r.natural) * 100) : null;
    return `<tr data-dia-row data-mm="${mm}" ${inRange(mm, P.diaRange) ? '' : 'hidden'}><th scope="row">${mm.toFixed(1)}</th><td>${cell(k, 'ct')}</td><td>${cell(k, 'natural')}</td><td>${cell(k, 'lab')}</td><td class="dt-save" data-dia-save>${save != null ? `${save}%` : ''}</td><td>${cell(k, 'pave')}</td><td>${cell(k, 'prong')}</td><td>${cell(k, 'bezel')}</td></tr>`;
  }).join('');
  return `<div class="pcard2 pwide dchart">
      <div class="dchart-head"><div><h3>Diamond chart</h3><p class="hint">Retail price for one stone and setting labor per stone, by size (round brilliant, G-H, VS2-SI1). A piece with many stones: price per stone × stones + labor × stones. Natural and lab diamonds in every estimate use this chart; moissanite stays per carat.</p></div>
        <label class="pswitch"><input type="checkbox" data-dia-on ${d.on !== false && Object.keys(chart).length ? 'checked' : ''} /><span aria-hidden="true"></span><b>Use the chart</b></label></div>
      <div class="dchips" role="group" aria-label="Sizes">${DIA_RANGES.map(([v, l]) => `<button type="button" class="dchip ${P.diaRange === v ? 'on' : ''}" aria-pressed="${P.diaRange === v}" data-dia-range="${v}">${l}</button>`).join('')}</div>
      <div class="dt-wrap"><table class="dt">
        <colgroup><col class="c-mm" /><col /><col /><col /><col class="c-save" /><col /><col /><col /></colgroup>
        <thead><tr class="dt-groups"><th></th><th></th><th colspan="3">Stone price, retail, $ each</th><th colspan="3">Setting labor, $ per stone</th></tr>
        <tr><th scope="col">Size, mm</th><th scope="col">Carat</th><th scope="col">Natural</th><th scope="col">Lab</th><th scope="col">Lab saves</th><th scope="col">Pavé</th><th scope="col">Prong</th><th scope="col">Bezel</th></tr></thead>
        <tbody>${rows}</tbody></table></div>
    </div>`;
}
function diamondRulesView(pr) {
  const r = { ...(pr.diamondRules || {}) };
  const ex = pr.settingExtra || {};
  const row = (k, label, unit, hint) => `<label class="prow"><span>${label}${hint ? `<small>${hint}</small>` : ''}</span><span class="punit">${unit === '$' ? '<i>$</i>' : ''}<input class="in pin" type="number" min="0" step="0.5" inputmode="decimal" data-price="diamondRules.${k}" value="${r[k] ?? ''}" />${unit === '%' ? '<i>%</i>' : ''}</span></label>`;
  const extraKeys = [...new Set([...Object.keys(SUGGESTED_PRICING.settingExtra), ...Object.keys(ex)])];
  return `<div class="pcard2"><h3>Chart rules</h3>
      ${row('vvs', 'Better grade', '%', 'D-F color, VVS, IF, Flawless: added to the chart price')}
      ${row('si2', 'Lower grade', '%', 'I-J color, SI2, I1: taken off the chart price')}
      ${row('fancy', 'Fancy shapes discount', '%', 'oval, emerald, princess, pear, cushion vs round; 0 = no discount')}
      ${row('certified', 'GIA / IGI certified', '%', 'added to the stone price compared to the regular chart')}
      ${row('complex', 'Complex work', '%', 'added to setting labor for the settings listed below')}
      <label class="prow"><span>Complex settings<small>words, separated by commas, matched in the setting and ring style</small></span><input class="in pin-text" type="text" maxlength="120" data-plist="diamondRules.complexSettings" value="${esc((r.complexSettings || []).join(', '))}" placeholder="invisible, tension" /></label>
      ${row('platinum', 'Platinum labor', '%', 'added to setting labor on platinum pieces')}
      ${row('customerStone', 'Customer stone fee', '$', 'per stone the customer brings')}</div>
    <div class="pcard2"><h3>Minimum labor per piece</h3>
      ${row('paveMin', 'Pavé, stones up to 4 mm', '$')}
      ${row('paveMinLarge', 'Pavé, stones over 4 mm', '$')}
      ${row('prongMin', 'Prong', '$')}
      ${row('bezelMin', 'Bezel', '$')}
      <h3 class="ph3-gap">Other setting work, $</h3>
      ${extraKeys.map((k) => `<label class="prow"><span>${esc(k[0].toUpperCase() + k.slice(1))}</span><span class="punit"><i>$</i><input class="in pin" type="number" min="0" step="1" inputmode="decimal" data-price="settingExtra.${esc(k)}" value="${ex[k] ?? ''}" /></span></label>`).join('')}
      <p class="hint">Used for quotes you build by hand and by the portal assistant; the automatic estimate uses pavé for iced surfaces and prong for center stones.</p></div>`;
}
// Sat: gotov cjenovnik za moissanite (nerđajući čelik) i živi primjeri za 40 mm sat.
function watchView(pr) {
  const w = pr.watch?.moissanite || {};
  const inp2 = (k) => `<span class="punit"><i>$</i><input class="in pin" type="number" min="0" step="1" inputmode="decimal" data-price="watch.moissanite.${k}" value="${w[k] ?? ''}" /></span>`;
  return `<div class="pgrid2">
      <div class="pcard2"><h3>Moissanite watch price list</h3><p class="hint">Stainless steel watches, final price with stones, setting and labor (no markup).</p>
        <div class="wgrid"><span class="wgrid-h">Whole watch</span>
          <label class="prow"><span>Fully iced</span>${inp2('full')}</label>
          <label class="prow"><span>Half iced</span>${inp2('half')}</label>
          <span class="wgrid-h">By part</span>
          <label class="prow"><span>Face (dial)</span>${inp2('face')}</label>
          <label class="prow"><span>Bezel</span>${inp2('bezel')}</label>
          <label class="prow"><span>Bracelet</span>${inp2('bracelet')}</label>
          <label class="prow"><span>All 3 parts</span>${inp2('all')}</label></div>
        <p class="hint">Two parts are added up (face + bezel = both prices); all three use the All 3 price.</p></div>
      <div class="pcard2"><h3>Natural and lab diamond watches</h3>
        <p class="hint">Stones come from the diamond chart (price per stone × the stones that cover the watch), setting and labor from this price list, the same work as a moissanite watch. The chart alone would add pavé labor for every one of about 1,600 stones.</p>
        <div class="wex" data-wex aria-live="polite">${watchExamples(PR())}</div></div>
    </div>
    <div class="pgap">${watchRulesView(pr)}</div>`;
}
function watchExamples(pr) {
  const base = { type: 'watch', metal: 'Stainless steel', caseMm: 40 };
  const cols = [['Fully iced', { coverage: 'full' }], ['Half iced', { coverage: 'half' }], ['Bezel only', { coverage: 'half', iceParts: 'bezel' }]];
  const stones = [['Moissanite', 'Moissanite'], ['Lab diamonds', 'Lab-grown diamonds'], ['Natural diamonds', 'Natural diamonds']];
  const val = (st, o) => { const e = estimate(pr, { ...base, stones: st, ...o }); return e.total != null ? money(e.total) : '<i>add prices</i>'; };
  return `<table class="wex-t"><caption>Example: 40 mm stainless steel watch</caption><thead><tr><th></th>${cols.map(([l]) => `<th scope="col">${l}</th>`).join('')}</tr></thead>
    <tbody>${stones.map(([l, st]) => `<tr><th scope="row">${l}</th>${cols.map(([, o]) => `<td>${val(st, o)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
function renderPriceExamples() {
  const pr = applyMarket(readPricing(), P.me.market);
  const w = app.querySelector('[data-wex]');
  if (w) w.innerHTML = watchExamples(pr);
  const el = app.querySelector('[data-pex]');
  if (el) el.innerHTML = stoneExample(pexStones(), pr);
  for (const tr of app.querySelectorAll('[data-mrow]')) {
    const c = tr.querySelector('[data-minst]');
    if (c) { const st = Number(tr.querySelector('[data-price$=".stone"]')?.value) || 0; const lb = Number(tr.querySelector('[data-price$=".labor"]')?.value) || 0; c.textContent = st || lb ? `$${(Math.round((st + lb) * 100) / 100).toLocaleString('en-US')}` : ''; }
    const f = tr.querySelector('[data-minst-fancy]');
    if (f) { const st = Number(tr.querySelector('[data-price$=".stone"]')?.value) || 0; const cl = Number(app.querySelector('[data-price="moissanite.labor.center"]')?.value) || 0; f.textContent = st ? `$${(Math.round((st + cl) * 100) / 100).toLocaleString('en-US')}` : ''; }
  }
  for (const tr of app.querySelectorAll('[data-dia-row]')) {
    const n = Number(tr.querySelector('[data-price$=".natural"]')?.value); const l = Number(tr.querySelector('[data-price$=".lab"]')?.value);
    const c = tr.querySelector('[data-dia-save]'); if (c) c.textContent = n > 0 && l > 0 ? `${Math.round((1 - l / n) * 100)}%` : '';
  }
}

function pricingView() {
  const pr = P.me.pricing || {};
  const specs = Object.values(P.me.formSpecs || {});
  const uniq = (list) => [...new Map(list.filter(Boolean).map((x) => [pkey(x), x])).values()];
  const metals = uniq(specs.flatMap((s) => (s.metal || []).map((o) => o.label)));
  const stones = uniq(specs.flatMap((s) => (s.stones || []).filter((o) => o.value !== 'none').map((o) => o.label)));
  const cuts = uniq(specs.flatMap((s) => (s.cut || []).map((o) => o.label)));
  const allPieces = uniq(specs.flatMap((s) => (s.type || []).map((o) => o.value))).filter((x) => PIECES.includes(x));
  const pieces = allPieces.filter((x) => x !== 'grillz');
  const ro = '';
  const inp = (path, v, ph = '') => `<input class="in pin" type="number" min="0" step="0.01" inputmode="decimal" data-price="${esc(path)}" value="${v ?? ''}" placeholder="${esc(ph)}" ${ro} />`;
  const g = pr.grillz || {};
  const colName = { '10k': '10K', '14k': '14K', '18k': '18K', silver: 'Silver', platinum: 'Platinum' };
  const grid = (title, hint, rows, path, cols, rowName) => `<div class="pcard2 pwide"><h3>${title}</h3>${hint ? `<p class="hint">${hint}</p>` : ''}<div class="ptable pt-modern" style="grid-template-columns: minmax(0, 1.3fr) repeat(${cols.length}, minmax(0, 1fr))"><span class="pt-h"></span>${cols.map((c) => `<span class="pt-h">${esc(colName[c] || c)}</span>`).join('')}
      ${rows.map((r) => `<span class="pt-r">${esc(rowName(r))}</span>${cols.map((c) => inp(`${path}.${r}.${c}`, g[path.split('.')[1]]?.[r]?.[c])).join('')}`).join('')}</div></div>`;
  const list = (title, hint, keys, path, label) => `<div class="pcard2"><h3>${title}</h3>${hint ? `<p class="hint">${hint}</p>` : ''}${keys.map((k) => `<label class="prow"><span>${esc(label ? label(k) : k)}</span>${inp(`${path}.${pkey(k)}`, path.split('.').slice(1).reduce((o, x) => o?.[x], g)?.[pkey(k)])}</label>`).join('')}</div>`;
  const addKeys = uniq([...cuts.filter((c) => !/^(polished|solid)$/i.test(c)), ...Object.keys(g.additions || {}), ...Object.keys(SUGGESTED_PRICING.grillz.additions)]);
  // Svaki rez koji forma nudi ima red i za dental gold (District 19.11.2026: falili Pineapple Cut i Weed Cut); prazno = ne računa se.
  const dentalKeys = uniq([...Object.keys(g.designs || {}), ...Object.keys(SUGGESTED_PRICING.grillz.designs), 'pineapple cut', 'weed cut', ...cuts.filter((c) => !/^(polished|solid|open face)$/i.test(c))]);
  const cap = (k) => k.replace(/\b\w/g, (m) => m.toUpperCase()).replace(/\b3d\b/i, '3D');
  const hasGrillz = allPieces.includes('grillz');
  const hasWatch = pieces.includes('watch') || !!pr.watch?.moissanite;
  const hasChains = pieces.some((x) => x === 'chain' || x === 'bracelet') || !!pr.chainWeights?.on;
  const tabs = PR_TABS.filter(([k]) => (k === 'grillz' ? hasGrillz : k === 'watch' ? hasWatch : k === 'chains' ? hasChains : true));
  const cur = tabs.some(([k]) => k === P.prTab) ? P.prTab : tabs[0][0];
  const pane = (k, html) => `<div class="ppane" data-ppane="${k}" role="tabpanel" aria-labelledby="prt-${k}" ${k === cur ? '' : 'hidden'}>${html}</div>`;
  const grillzPane = hasGrillz ? `
    <p class="hint">Final prices, no markup. Sets are top and bottom with 6 or more teeth on each row; anything else is priced row by row from "Bottom or top only". A count that is not on the list is priced at the next size up. Leave a box empty where you do not offer it.</p>
    <div class="pgrid2">
      ${grid('Sets (top and bottom), $', '', ['6', '8', '10', '12'], 'grillz.sets', GRILLZ_COLS, (r) => `${r} x ${r}`)}
      ${grid('Bottom or top only, $', '', ['fangs', '2', '3', '4', '6', '8', '10', '12'], 'grillz.row', GRILLZ_COLS, (r) => (r === 'fangs' ? '2 fangs & backbar' : `${r} teeth`))}
      ${grid('Diamond iced teeth, $ per tooth', 'Price for one iced tooth. 18K and platinum use the 14K price plus the metal difference. Leave Moissanite empty to price moissanite from the pave sets below.', ['lab', 'natural si1', 'natural vvs1', 'moissanite'], 'grillz.iced', ICED_COLS, (r) => (r === 'lab' ? 'Lab diamond' : r === 'natural si1' ? 'Natural diamond SI1' : r === 'natural vvs1' ? 'Natural diamond VVS1' : 'Moissanite'))}
      <div class="pcard2"><h3>Moissanite & silver iced out sets, pave, $</h3>${['6', '8', '10'].map((r) => `<label class="prow"><span>${r} x ${r}</span>${inp(`grillz.moissanite.${r}`, g.moissanite?.[r])}</label>`).join('')}</div>
      <div class="pcard2"><h3>Moissanite by setting, $ per tooth</h3><p class="hint">Silver iced tooth with moissanite for each setting the customer can pick. It replaces the pave set price for that setting; gold adds the gold vs silver difference.</p>${[['invisible', 'Invisible'], ['jumbo', 'Jumbo'], ['mosaic', 'Mosaic']].map(([k, l]) => `<label class="prow"><span>${l}</span>${inp(`grillz.moissaniteSetting.${k}`, g.moissaniteSetting?.[k])}</label>`).join('')}</div>
      <div class="pcard2"><h3>Dental gold (non-precious), $</h3>${['6', '8', '10'].map((r) => `<div class="prow2"><b>${r} teeth</b><label><span>Set ${r} on ${r}</span>${inp(`grillz.dental.set.${r}`, g.dental?.set?.[r])}</label><label><span>Bottom or top</span>${inp(`grillz.dental.row.${r}`, g.dental?.row?.[r])}</label></div>`).join('')}</div>
      <div class="pcard2"><h3>Molding fee, $</h3><label class="prow"><span>Gold, silver, platinum</span>${inp('grillz.molding.metal', g.molding?.metal)}</label><label class="prow"><span>Dental gold</span>${inp('grillz.molding.dental', g.molding?.dental)}</label></div>
      ${list('Additions, $ per tooth', '', addKeys, 'grillz.additions', cap)}
      ${list('Dental gold designs, $ per tooth', '', dentalKeys, 'grillz.designs', cap)}
    </div>` : '';
  const metalPane = `<div class="pgrid2">
      <div class="pcard2 pmkt-card"><h3>Metal prices and markup</h3>
        <p class="hint">Live = today's market price per gram (updates on its own); Custom = your own price. Grillz use their own price list, not these.</p>
        ${MARKET_METALS.map((m) => mktRow(m, pr)).join('')}
        <p class="hint">Gold metals use the gold price × karat purity (10K, 14K, 18K) unless you set their own price in the next card.</p>
        <label class="prow"><span>Gold markup, %<small>gold, white gold, rose gold and two-tone (not dental gold): on metal and labor</small></span>${inp('markupGold', pr.markupGold)}</label>
        <label class="prow"><span>Markup on other metals, %<small>silver, platinum and the rest: on metal and labor. Fixed prices (diamond and moissanite charts, watch and grillz price lists, rush fees) have no markup</small></span>${inp('markup', pr.markup)}</label></div>
      <div class="pcard2"><h3>Metal price per gram, $</h3>${metals.map((m) => { const mk = mktOf(m); return `<label class="prow"><span>${esc(m)}</span>${mk ? mktInp(mk, `metals.${pkey(m)}`, pr.metals?.[pkey(m)], /sterling|925/i.test(m) ? 0.925 : 1) : inp(`metals.${pkey(m)}`, pr.metals?.[pkey(m)], /gold|two.?tone/i.test(m) && !/dental/i.test(m) ? 'from gold price' : '')}</label>`; }).join('') || '<p class="hint">No metals in your forms yet.</p>'}</div>
      <div class="pcard2"><h3>Weight and labor</h3><p class="hint">Grams per piece. Rings, earrings and pendants use the weight charts below when they are on.</p>${pieces.includes('watch') ? '<p class="hint">Watch: leave grams empty when you ice the customer\'s own watch (no metal in the price). Watch labor is used only when the watch price list has no price for that choice.</p>' : ''}${pieces.map((pc) => `<div class="prow2"><b>${esc(pc[0].toUpperCase() + pc.slice(1))}</b><label><span>Grams</span>${inp(`grams.${pc}`, pr.grams?.[pc], pc === 'watch' ? 'own watch' : '')}</label><label><span>Labor, $</span>${inp(`labor.${pc}`, pr.labor?.[pc])}</label></div>`).join('') || '<p class="hint">No pieces in your forms yet.</p>'}</div>
    </div>
    ${weightsView(pr)}`;
  const stonesPane = `${diamondChartView(pr)}
    <div class="prules pgap">${diamondRulesView(pr)}</div>
    ${moissViews(pr)}
    <div class="pgrid2 pgap">
      <div class="pcard2 pwide pstones"><h3>Other stones, $ per carat</h3>
        <p class="hint">Stones with no chart (moissanite when its chart is off, and every stone when the diamond chart is off) are priced per carat: the estimate works out how many stones cover the piece at its size, how big they are and how many carats that makes. Center stone = the ring's center stone and stud earrings.</p>
        <div class="pst-grid"><div class="pst-table">
          <div class="ptable pt-modern" style="grid-template-columns: minmax(0, 1.3fr) repeat(2, minmax(0, 1fr))"><span class="pt-h"></span><span class="pt-h">Small stones</span><span class="pt-h">Center stone</span>
          ${[...stones, 'Default (no stone type chosen)'].map((st) => { const k = /^default/i.test(st) ? 'default' : pkey(st); return `<span class="pt-r">${esc(st)}</span>${inp(`stones.${k}.ct`, pr.stones?.[k]?.ct)}${inp(`stones.${k}.center`, pr.stones?.[k]?.center)}`; }).join('')}
          <span class="pt-r">Setting, $ per stone</span>${inp('setting', pr.setting)}<span></span></div>
          <p class="hint">Per carat only (chart off): natural VS is × 1.25, VVS × 1.5 and Flawless × 2.</p></div>
          <div class="pex" data-pex aria-live="polite">${stoneExample(stones, PR())}</div></div></div>
    </div>`;
  const quotePane = `<div class="pcard2 pwide pinfo"><h3>Store info under every quote message</h3><p class="hint">Address, hours, turnaround, out of state terms. It is added word for word at the end of every quote message.</p>
      <textarea class="in" rows="8" data-quote-info maxlength="1200" placeholder="Your store, address, hours, turnaround times…">${esc(pr.quoteInfo || '')}</textarea>
      <h3 class="plinks-h">Buttons on customer pages</h3><p class="hint">Where "Reserve with a deposit" and "Book an appointment" go (for example a payment link or your booking page). Leave empty and the customer's request shows on the lead, so you can contact them.</p>
      <label class="prow"><span>Deposit link</span><input class="in" type="url" data-link="depositUrl" placeholder="https://" value="${esc(pr.depositUrl || '')}" /></label>
      <label class="prow"><span>Booking link</span><input class="in" type="url" data-link="bookingUrl" placeholder="https://" value="${esc(pr.bookingUrl || '')}" /></label>
      <label class="prow"><span>Offer valid for, hours</span>${inp('offerHours', pr.offerHours, '48')}</label>
      <p class="hint">The customer's page shows a countdown from your latest quote (and again when you turn on Fits the budget). Empty = 48 hours, 0 = no countdown.</p>
      <h3 class="plinks-h">Offer timeline on customer pages</h3>
      <ol class="otl" aria-label="How the offer moves"><li class="otl-gold"><b>Start</b><span>held ${esc(String(pr.offerHours ?? 48))} h</span></li><li class="otl-yellow"><b>24 h left</b><span>turns yellow</span></li><li class="otl-red"><b>12 h left</b><span>turns red</span></li><li class="otl-red"><b>Last hour</b><span>final call</span></li><li class="otl-grey"><b>Expired</b><span>offers locked</span></li><li class="otl-green"><b>Refreshed</b><span>new price, held again</span></li></ol>
      <label class="pcheck"><input type="checkbox" data-offer-auto ${Number(pr.offer?.autoreveal ?? 1) !== 0 ? 'checked' : ''} /><span>When the price is far over the customer's budget, show a blurred "we might have something cooking for you" card and reveal the option closer to their budget after the hours below (your Fits the budget choices, or worked out from your prices).</span></label>
      <label class="prow"><span>Reveal the budget option after, hours</span>${inp('offer.reveal', pr.offer?.reveal, '8')}</label>
      <label class="prow"><span>"Far over budget" = price above the budget × <small>for example 1.5 = 50% over the top of the budget</small></span>${inp('offer.far', pr.offer?.far, '1.5')}</label>
      <label class="prow"><span>Refreshed quote unlocks after, hours</span>${inp('offer.refreshwait', pr.offer?.refreshwait, '12')}</label>
      <label class="prow"><span>Refreshed quote is held for, hours</span>${inp('offer.refreshhours', pr.offer?.refreshhours, '24')}</label>
      <label class="prow"><span>Gold may move by, % <small>more than this and you send the new price yourself</small></span>${inp('offer.metalmove', pr.offer?.metalmove, '3')}</label>
      <label class="prow"><span>Discount on the refreshed quote, %</span>${inp('offer.discount', pr.offer?.discount, '0')}</label>
      <p class="hint">When the offer expires the customer's options are locked and they can press "Request a refreshed quote". You get a notification. After the hours above the new price unlocks on its own if gold moved less than the % above; otherwise send them a new quote.</p></div>
    ${quoteTermsView(pr)}
    <div class="pcard2 pwide pinfo palerts pgap"><h3>New lead alerts and first message</h3>
      ${P.me.mail ? '' : '<p class="hint pwarn">Email sending is not switched on yet. Your JewelryLead team turns it on; what you save here starts working then.</p>'}
      <label class="prow"><span>Email me about every new lead</span><input class="in" type="text" data-notify="alertEmails" placeholder="you@store.com, sales@store.com" value="${esc((pr.alertEmails || []).join(', '))}" /></label>
      <p class="hint">Up to 5 addresses, separated by commas. Each alert has the customer's details, their design page and the ready quote message. Reply to the alert to answer the customer directly.</p>
      <label class="prow"><span>Customer replies go to</span><input class="in" type="email" data-notify="replyTo" placeholder="you@store.com" value="${esc(pr.replyTo || '')}" /></label>
      <label class="pcheck"><input type="checkbox" data-notify="autoSend" ${pr.autoSend ? 'checked' : ''} /><span>Email the Estimated price message to every new customer automatically, a few minutes after they send the form, nights and weekends included. Only new leads nobody has answered yet. Needs the reply address above.</span></label></div>`;
  return `<section class="pricing">
    <div class="phead"><div><h2>Pricing</h2><p class="hint">Your prices for the estimate next to every lead. Only you see them; change any price at any time.</p></div>
      <div class="pfill"><button type="button" class="btn small" data-act="fill-pricing">Fill suggested prices</button><span class="hint">Fills only empty fields (grillz and diamond chart from the District price lists of Nov 2026). Then Save.</span></div></div>
    <div class="ptabs" role="tablist" aria-label="Pricing sections">${tabs.map(([k, l]) => `<button type="button" role="tab" id="prt-${k}" class="ptab ${k === cur ? 'on' : ''}" aria-selected="${k === cur}" data-prtab="${k}">${l}</button>`).join('')}</div>
    ${pane('metal', metalPane)}
    ${pane('stones', stonesPane)}
    ${hasWatch ? pane('watch', watchView(pr)) : ''}
    ${hasGrillz ? pane('grillz', grillzPane) : ''}
    ${hasChains ? pane('chains', chainWeightsView(pr).replace(/^\s*<h2 class="psec">[^<]*<\/h2>/, '')) : ''}
    ${pane('quote', quotePane)}
    <div class="pfoot psticky"><button class="btn gold" data-act="save-pricing">Save changes</button><span class="psaved" role="status"></span><span class="pfoot-hint">Saves every section, not only the open one.</span></div>
  </section>`;
}

function readPricing() {
  const out = { metals: {}, grams: {}, labor: {}, stones: {}, cuts: { ...(P.me.pricing?.cuts || {}) }, grillz: {} };
  for (const el of app.querySelectorAll('[data-price]')) {
    // Moissanite i težine su tabele sa redovima: čita ih pricing-extra.js (readExtra) niže.
    if (/^(moissanite|weights)\./.test(el.dataset.price)) continue;
    // Live polje: čuva se zlatarev broj (za Custom), ne današnja cijena.
    if (el.disabled && el.dataset.mkt) { if (el.dataset.custom === '') continue; }
    else if (el.value === '') continue;
    const parts = el.dataset.price.split('.');
    let o = out;
    for (const k of parts.slice(0, -1)) o = o[k] ||= {};
    o[parts[parts.length - 1]] = Number(el.disabled && el.dataset.mkt ? el.dataset.custom : el.value);
  }
  out.live = Object.fromEntries(MARKET_METALS.map((m) => [m.key, isLive(P.me.pricing, m.key)]));
  // Tekst, prekidači i lista (uslovi ponude, pravila sata, složena ugradnja); bez polja u stranici ostaje sačuvano.
  const setPath = (path, v) => { const ks = path.split('.'); let o = out; for (const k of ks.slice(0, -1)) o = o[k] ||= {}; o[ks[ks.length - 1]] = v; };
  for (const el of app.querySelectorAll('[data-pbool]')) setPath(el.dataset.pbool, el.checked);
  for (const el of app.querySelectorAll('[data-pstr]')) setPath(el.dataset.pstr, el.value.trim());
  for (const el of app.querySelectorAll('[data-plist]')) setPath(el.dataset.plist, el.value.split(/[\s,;]+/).map((x) => x.trim().toLowerCase()).filter(Boolean));
  for (const k of ['rush', 'terms', 'watchRules']) if (!out[k] && P.me.pricing?.[k]) out[k] = P.me.pricing[k];
  if (out.diamondRules && !Array.isArray(out.diamondRules.complexSettings) && P.me.pricing?.diamondRules?.complexSettings) out.diamondRules.complexSettings = P.me.pricing.diamondRules.complexSettings;
  Object.assign(out, readExtra(app, P.me.pricing));
  const oa = app.querySelector('[data-offer-auto]');
  if (oa) out.offer = { ...(out.offer || {}), autoreveal: oa.checked ? 1 : 0 };
  else if (P.me.pricing?.offer) out.offer = { ...P.me.pricing.offer, ...(out.offer || {}) };
  // Tabela dijamanata (27.11.2026): prekidač; redovi stižu iz data-price polja (diamonds.chart.m30.natural...).
  const dOn = app.querySelector('[data-dia-on]');
  if (dOn) out.diamonds = { ...(out.diamonds || {}), on: dOn.checked };
  else if (P.me.pricing?.diamonds) out.diamonds = P.me.pricing.diamonds;
  for (const k of ['diamondRules', 'settingExtra', 'watch']) if (!out[k] && P.me.pricing?.[k] && !app.querySelector(`[data-price^="${k}."]`)) out[k] = P.me.pricing[k];
  const info = app.querySelector('[data-quote-info]');
  out.quoteInfo = info ? info.value : P.me.pricing?.quoteInfo || '';
  for (const el of app.querySelectorAll('[data-link]')) out[el.dataset.link] = el.value.trim();
  // Obavještenja i prva poruka (21.11.2026); bez kartice (npr. drugi tab) ostaju sačuvana podešavanja.
  const ae = app.querySelector('[data-notify="alertEmails"]');
  out.alertEmails = ae ? ae.value.split(/[\s,;]+/).filter(Boolean) : P.me.pricing?.alertEmails || [];
  const rt = app.querySelector('[data-notify="replyTo"]');
  out.replyTo = rt ? rt.value.trim() : P.me.pricing?.replyTo || '';
  const as = app.querySelector('[data-notify="autoSend"]');
  out.autoSend = as ? as.checked : P.me.pricing?.autoSend === true;
  // Težine lanaca: prekidač i red kataloga za svaki stil (sve što zlatar vidi, i podrazumijevani izbori).
  const cwOn = app.querySelector('[data-cw-on]');
  if (cwOn) out.chainWeights = { on: cwOn.checked, map: Object.fromEntries([...app.querySelectorAll('[data-cw-style]')].map((el) => [el.dataset.cwStyle, el.value])) };
  else if (P.me.pricing?.chainWeights) out.chainWeights = P.me.pricing.chainWeights;
  return out;
}

const readOnly = () => P.me?.session.kind === 'view-as';

const leadStore = createLeadStore(api);
let leadRequest = 0;
JLUI.watchLimits();
boot();
async function boot() {
  app.innerHTML = '<div class="center"><p class="faint">Loading your portal…</p></div>';
  // Token iz adrese (ili starog načina čuvanja u browseru) se zamijeni za kolačić pa nestane.
  const hash = location.hash;
  const legacyView = safe(() => JSON.parse(sessionStorage.getItem('aik_portal') || 'null'))?.token || safe(() => JSON.parse(localStorage.getItem('aik_view_as') || 'null'))?.token;
  const token = hash.match(/[#&]k=([a-z0-9]{20,})/)?.[1] || hash.match(/[#&]v=([a-z0-9]{20,})/)?.[1] || legacyView || safe(() => localStorage.getItem('aik_client'));
  // Link nosi id onboardinga (svaka forma ima svoj); stari linkovi imaju samo onboarding=1.
  const onboardingParam = new URLSearchParams(location.search).get('onboarding');
  const onboardingRequested = !!onboardingParam;
  if (onboardingParam && onboardingParam !== '1') P.obQuery = `?onboarding=${encodeURIComponent(onboardingParam)}`;
  if (hash) history.replaceState(null, '', location.pathname + location.search);
  safe(() => { sessionStorage.removeItem('aik_portal'); localStorage.removeItem('aik_view_as'); localStorage.removeItem('aik_client'); });
  if (token) {
    try { await api('/api/portal/session', { method: 'POST', body: JSON.stringify({ token }), json: true }); }
    catch (e) { return ended('This link no longer works', 'Ask your JewelryLead team for a new portal link.'); }
  }
  // Brzina (22.11.2026): lista upita i Bookings kreću odmah, uporedo sa /me.
  const listsReady = Promise.all([loadLeads(), loadBookings(), loadNotif()]);
  try {
    P.me = await api(`/api/portal/me${P.obQuery || ''}`);
  } catch (e) {
    return ended('Your portal', 'Open the portal link your JewelryLead team sent you.');
  }
  initChatbot({ api, esc, when, readOnly, rerender: () => render(), app, P });
  initMetals({ api, esc, readOnly, rerender: () => render(), app, P });
  initWorkflows({ api, esc, readOnly, rerender: () => render(), app, P });
  initCalculator({ esc, readOnly, P, PR, breakdown, budgetMeter, openLead: openLeadFromCalculator, clearLeads: () => leadStore.clear(), goTab: (tab) => app.querySelector(`.tab[data-tab="${tab}"]`)?.click() });
  // A new setup draft must not hide a client's existing forms or enquiries.
  P.onboardingFlow = hasDraftOnboarding() && (onboardingRequested || (!P.me.forms.length && !P.me.stats.leads));
  P.tab = P.onboardingFlow ? 'onboarding' : 'leads';
  await listsReady;
  document.title = `${P.me.client.name} · JewelryLead`;
  render();
  // AI asistent portala (26.11.2026): pomoć za korištenje i pitanja o brojevima; svoj modul, ne dira render().
  import('/portal/assistant.js').then((m) => m.mount({ api, store: P.me.client.name, goTab: (tab) => app.querySelector(`.tab[data-tab="${tab}"]`)?.click() })).catch(() => {});
  setInterval(tick, 30_000);
  setInterval(pollBookings, 60_000);
  setInterval(pollNotif, 60_000);
  setInterval(pollLeads, 8_000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pollLeads(); });
}

// Calculator: "Open lead" vodi na lead u tabu Leads i otvori karticu Estimated price (kao oznaka "To approve").
async function openLeadFromCalculator(email, id) {
  P.archivedView = false; P.tab = 'leads'; P.q = email || ''; P.status = ''; P.piece = ''; P.video = ''; P.day = ''; P.tag = ''; P.budget = '';
  leadStore.clear();
  if (await loadLeads()) render();
  const key = `${id}|p`;
  const box = app.querySelector(`details[data-qbox="${CSS.escape(key)}"]`);
  if (box) { box.open = true; if (Q[key]) Q[key].boxOpen = true; box.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
}
const obUrl = (path) => path + (P.obQuery || '');
async function api(path, opts = {}) {
  const res = await fetch(path, { ...opts, credentials: 'same-origin', headers: { ...(opts.json ? { 'content-type': 'application/json' } : {}) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.error || `HTTP ${res.status}`); e.status = res.status; e.data = data; throw e; }
  return data;
}

// Render the selected filter immediately; only its current request may update the cards.
// quiet = pretraga: crta se samo lista kartica, polje za pretragu se ne dira (kucanje se ne prekida).
async function loadLeads(more = false, quiet = false) {
  const seq = ++leadRequest;
  P.loading = !more;
  P.loadingMore = more;
  P.loadError = '';
  const result = leadStore.load({ status: P.status, q: P.q, day: P.day, dfrom: rangeFrom(), piece: P.piece, video: P.video, tag: P.tag, budget: P.budget, archived: P.archivedView, before: more ? P.next : null, previous: P.leads });
  // Brzina (22.11.2026): iz keša nema međukoraka; sa servera stare kartice ostaju zatamnjene, "Loading" tek poslije 0,6 s.
  P.loading = false;
  let done = false;
  const draw = quiet ? renderResults : render;
  if (P.me && !more) {
    setTimeout(() => { if (!done && seq === leadRequest) { P.busy = true; draw(); } }, 60);
    setTimeout(() => { if (!done && seq === leadRequest) { P.loading = true; draw(); } }, 600);
  } else if (P.me) render();
  try {
    const r = await result;
    done = true;
    if (seq !== leadRequest || !r) return false;
    P.leads = r.leads;
    P.next = r.next;
    P.counts = r.counts;
    P.days = r.days || {};
    if (r.pieces && Object.keys(r.pieces).length) P.pieces = r.pieces;
    if (r.videoModels?.length) P.videoModels = r.videoModels;
    if (r.tags) P.tagCounts = r.tags;
    if (r.budgets) P.budgets = r.budgets;
    P.archivedCount = r.archived || 0;
  } catch (error) {
    if (seq !== leadRequest) return false;
    P.loadError = 'Could not load leads. Please try again.';
  }
  done = true;
  if (seq !== leadRequest) return false;
  P.loading = P.loadingMore = P.busy = false;
  return true;
}

// Novi lead se pojavi sam (1.12.2026, Ognjen: "da se ne mora refresh"). Svakih 8 s jedan mali upit (vrijeme najnovijeg
// leada); tek kad stigne nešto novo, povuče se prva stranica sa istim filterima. Nova kartica se ubaci na vrh bez crtanja
// ostatka liste, pa otvorene kartice, kucanje i skrol ostaju. Kad novi upit pripada kupcu koji već ima karticu (grupa
// "See other generations"), lista se tiho nacrta ponovo, ali tek kad zlatar ne kuca u nekom polju.
let leadPeek = 0, leadPolling = false, freshWaiting = [];
const topLeadAt = () => P.leads.reduce((m, l) => Math.max(m, Number(l.created_at) || 0), 0);
const leadFiltered = () => !!(P.status || P.q || P.day || P.piece || P.video || P.tag || P.budget);
const typingInList = () => { const a = document.activeElement; return !!a && !!a.closest?.('.lead-results') && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName); };
function markFresh(ids) {
  for (const id of ids) {
    const el = app.querySelector(`article.lead[data-lead-id="${CSS.escape(id)}"]`);
    if (!el) continue;
    el.classList.add('is-fresh');
    el.addEventListener('animationend', () => el.classList.remove('is-fresh'), { once: true });
  }
}
// Brojevi u filterima, kalendar dana i "Leads" na vrhu prate novu listu.
function refreshLeadBar(added = 0) {
  const tpl = document.createElement('template');
  tpl.innerHTML = leadsView(false);
  const fr = app.querySelector('.lead-bar .frows'), nf = tpl.content.querySelector('.frows');
  if (fr && nf) fr.replaceWith(nf);
  const cal = app.querySelector('.lead-cal');
  if (cal) cal.innerHTML = P.chartHtml || '';
  if (added && !leadFiltered() && P.me?.stats) {
    P.me.stats.leads += added; P.me.stats.recent += added;
    const b = app.querySelectorAll('.stats .stat b');
    if (b[0]) b[0].textContent = P.me.stats.leads;
    if (b[1]) b[1].textContent = P.me.stats.recent;
  }
}
function insertFreshLeads(fresh) {
  const box = app.querySelector('.lead-results');
  if (!box || !app.querySelector('.lead-bar')) { render(); return markFresh(fresh.map((l) => l.id)); }
  const ids = new Set(fresh.map((l) => l.id));
  const tpl = document.createElement('template');
  tpl.innerHTML = leadsView(true);   // osvježi i P.groups
  const alone = fresh.every((l) => P.groups.has(l.id) && !(P.groups.get(l.id) || []).length);
  const nodes = [...tpl.content.childNodes];
  const cut = nodes.findIndex((n) => n.nodeType === 1 && n.matches('article.lead') && !ids.has(n.dataset.leadId));
  const firstOld = box.querySelector(':scope > article.lead');
  if (alone && cut > 0 && firstOld && firstOld.dataset.leadId === nodes[cut].dataset.leadId) {
    const y = firstOld.getBoundingClientRect().top;
    // Naslov dana iznad prve stare kartice zamjenjuje novi (sa novim brojem leadova u danu).
    while (box.firstChild && box.firstChild !== firstOld) box.firstChild.remove();
    firstOld.before(...nodes.slice(0, cut));
    // Zlatar koji čita niže u listi ostaje na istom mjestu; ko gleda vrh, vidi kako nova kartica ulazi.
    if (y < 0) window.scrollBy(0, firstOld.getBoundingClientRect().top - y);
  } else if (!typingInList()) {
    renderResults();
  } else {
    freshWaiting = [...freshWaiting, ...ids];
    return refreshLeadBar(fresh.length);
  }
  refreshLeadBar(fresh.length);
  markFresh(ids);
}
async function pollLeads() {
  if (leadPolling || document.hidden || !P.me || P.tab !== 'leads' || P.archivedView || P.loading || P.busy || P.loadingMore) return;
  if (freshWaiting.length && !typingInList()) { const w = freshWaiting; freshWaiting = []; renderResults(); markFresh(w); }
  leadPolling = true;
  try {
    const { at } = await api('/api/portal/leads/latest');
    if (!at || at <= Math.max(topLeadAt(), leadPeek)) return;
    leadPeek = at;
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries({ status: P.status, q: P.q, day: P.day, dfrom: rangeFrom(), piece: P.piece, video: P.video, tag: P.tag, budget: P.budget })) if (v) qs.set(k, v);
    qs.set('tz', new Date().getTimezoneOffset());
    const r = await api(`/api/portal/leads?${qs}`);
    if (P.tab !== 'leads' || P.archivedView || P.loading || P.busy) return;
    const known = new Set(P.leads.map((l) => l.id));
    const top = topLeadAt();
    const fresh = (r.leads || []).filter((l) => !known.has(l.id) && Number(l.created_at) > top);
    leadStore.clear();
    P.counts = r.counts || P.counts;
    if (r.days) P.days = r.days;
    if (r.pieces && Object.keys(r.pieces).length) P.pieces = r.pieces;
    if (r.tags) P.tagCounts = r.tags;
    if (r.budgets) P.budgets = r.budgets;
    if (!fresh.length) return refreshLeadBar();
    P.leads = [...fresh, ...P.leads];
    insertFreshLeads(fresh);
  } catch { /* sljedeći krug pokušava ponovo */ } finally { leadPolling = false; }
}

function ended(title, text) {
  app.innerHTML = `<div class="center"><div><h1>${esc(title)}</h1><p style="color:var(--ink-faint)">${esc(text)}</p></div></div>`;
}

const minsLeft = () => Math.max(0, Math.round((P.me.session.expiresAt - Date.now()) / 60000));
function tick() {
  if (P.me.session.expiresAt && Date.now() > P.me.session.expiresAt) {
    return P.me.session.kind === 'client' ? ended('This link has expired', 'Ask your JewelryLead team for a new portal link.') : ended('Session ended', 'The admin view lasts one hour. Open it again from the builder.');
  }
  const el = document.getElementById('left');
  if (el) el.textContent = `${minsLeft()} min`;
}

// Slike kupaca: pristup preko kolačića portala (bez tokena u adresi).
const media = (key) => `/media/${key}`;

const hasDraftOnboarding = () => P.me.onboarding?.status === 'draft';
function portalTabs() {
  const unseen = P.bookings?.unseen || 0;
  const nUnseen = P.tab === 'notifications' ? 0 : P.notif?.unseen || 0;
  const nAttn = Number(P.notif?.attention) || 0;
  const tabs = [['leads', 'Leads'], ...(calculatorOn() ? [['calculator', 'Calculator']] : []), ['forms', 'Forms'], ['pricing', 'Pricing'], ['bookings', `Bookings${unseen ? ` <span class="tab-badge" aria-label="${unseen} new">${unseen}</span>` : ''}`], ['stats', 'Stats'], ['metals', 'Metal movement'], ['notifications', `Notifications${nUnseen ? ` <span class="tab-badge nbadge" aria-label="${nUnseen} new">${nUnseen > 99 ? '99+' : nUnseen}</span>` : ''}`], ['workflows', `Workflows${nAttn ? ` <span class="tab-badge nbadge" aria-label="${nAttn} need attention">${nAttn > 99 ? '99+' : nAttn}</span>` : ''}`], ...(P.me.pageAssistant ? [['chatbot', 'AI chatbot']] : []), ...(P.onboardingFlow && hasDraftOnboarding() ? [['onboarding', 'Store setup']] : [])];
  return `<nav class="tabs" aria-label="Client portal">${tabs.map(([key, label]) => `<button class="tab ${P.tab === key ? 'on' : ''}" data-tab="${key}" ${P.tab === key ? 'aria-current="page"' : ''}>${label}</button>`).join('')}</nav>`;
}

function render() {
  queueMicrotask(() => { if (P.notif) floatNotif(); });
  const { client, forms, stats, session } = P.me;
  if (!hasDraftOnboarding()) {
    P.onboardingFlow = false;
    if (new URLSearchParams(location.search).has('onboarding')) {
      const url = new URL(location.href); url.searchParams.delete('onboarding'); history.replaceState(null, '', url.pathname + url.search);
    }
  }
  if (P.onboardingFlow && hasDraftOnboarding() && P.tab === 'onboarding') return renderOnboarding();
  if (P.tab === 'onboarding') P.tab = 'forms';
  const banner = session.kind === 'view-as'
    ? `<div class="viewas"><div class="wrap"><span>Admin view</span><span class="grow">Viewing as <b>${esc(client.name)}</b>, read-only. Ends in <b id="left">${minsLeft()} min</b>.</span><button class="btn warn" data-act="exit">Exit view</button></div></div>`
    : '';
  app.innerHTML = `
    ${banner}
    <header class="head"><div class="wrap">
      <div class="client">${client.logo ? `<img src="${esc(client.logo)}" alt="" />` : ''}<div><h1>${esc(client.name)}</h1><small>${esc(client.website || 'Client portal')}</small></div></div>
      <span class="powered">Powered by <a href="https://jewelrylead.com/" target="_blank" rel="noopener">JewelryLead</a></span>
      ${session.kind === 'client' ? '<button class="btn" data-act="signout" title="Remove the portal from this device">Sign out</button>' : ''}
    </div></header>
    <main class="wrap ${P.tab === 'leads' || P.tab === 'chatbot' || P.tab === 'calculator' ? 'wide' : P.tab === 'workflows' ? 'midwide' : ''}">
      ${portalTabs()}
      ${bookingAlert()}
      ${P.tab === 'bookings' ? '<div class="bk-split"><div class="bk-left">' : ''}${P.tab === 'stats' || P.tab === 'notifications' || P.tab === 'chatbot' || P.tab === 'metals' || P.tab === 'workflows' || P.tab === 'calculator' ? '' : `<div class="stats">
        <div class="stat">Leads<b>${stats.leads}</b></div>
        <div class="stat">Last 30 days<b>${stats.recent}</b></div>
        <div class="stat">AI renders<b>${stats.renders}</b></div>
        <div class="stat">Videos<b>${stats.films || 0}</b></div>
        <div class="stat">Avg picture time<b>${secs(stats.renderMs)}</b></div>
        <div class="stat">Avg video time<b>${secs(stats.filmMs)}</b></div>
        ${speedTile(P.me.speed)}
      </div>
      ${P.tab === 'leads' ? '' : usageView()}`}${P.tab === 'bookings' ? `</div>${bookingCalendar()}</div>` : ''}
      ${P.me.onboarding?.status === 'submitted' || P.me.onboarding?.status === 'building' ? `<div class="ob-sent"><b>Thank you, we have your answers.</b> We are building your form now and it will appear under Forms. Your leads will show up here as soon as customers use it.</div>` : ''}
      ${P.tab === 'leads' ? leadsView() : P.tab === 'pricing' ? pricingView() : P.tab === 'bookings' ? bookingsView() : P.tab === 'stats' ? statsView() : P.tab === 'notifications' ? notifView() : P.tab === 'chatbot' ? chatbotView() : P.tab === 'metals' ? metalsView() : P.tab === 'workflows' ? workflowsView() : P.tab === 'calculator' ? '' : formsView()}
      ${P.tab === 'calculator' ? '' : '<p class="note">Want to change a form, add styles or questions? Contact your JewelryLead team.</p>'}
    </main>`;
  syncCalculator();
}

// AI potrošnja ovog mjeseca naspram mjesečnog budžeta (vidi je i zlatar; trošak po formi ne).
function usageView() {
  const u = P.me.usage;
  if (!u) return '';
  const money = (n) => `$${(n || 0).toFixed(2)}`;
  const pct = Math.min(100, (u.spent / u.limit) * 100);
  const over = u.spent >= u.limit;
  const resets = new Date(u.resetsAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  return `
    <div class="usage ${over ? 'over' : pct >= 80 ? 'near' : ''}">
      <div class="usage-top"><span>AI usage this month</span><b>${money(u.spent)} <small>of ${money(u.limit)}</small></b></div>
      <div class="usage-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${u.limit}" aria-valuenow="${u.spent}" aria-label="AI usage this month"><i style="width:${pct.toFixed(1)}%"></i></div>
      <small>${over ? 'Your monthly allowance is used up. Your form keeps working; your JewelryLead team will reach out.' : `${money(u.limit - u.spent)} left · resets ${esc(resets)}`}</small>
    </div>`;
}

// Samo lista ispod filtera (pretraga 22.11.2026: Ognjen nije mogao kucati jer je svaki rezultat crtao i polje za pretragu).
function renderResults() {
  const box = app.querySelector('.lead-results');
  if (P.tab !== 'leads' || !box) return render();
  box.innerHTML = leadsView(true);
  const cal = app.querySelector('.lead-cal');
  if (cal) cal.innerHTML = P.chartHtml || '';
  const s = app.querySelector('[data-search]');
  if (s && s.value.trim() !== P.q) filterCardsNow(s.value);
}
function leadsView(resultsOnly = false) {
  const total = Object.values(P.counts).reduce((a, b) => a + b, 0);
  if (!total && !P.q && !P.piece && !P.video && !P.tag && !P.budget && !P.archivedView && !P.archivedCount && !P.loading && !P.loadError) return usageView() + '<p class="empty">No leads yet. They appear here as soon as a customer finishes one of your forms.</p>';
  const forms = P.me.forms.filter((f) => f.leads);
  // Jedna traka (Ognjen 24.11.2026): lijevo pretraga i filteri u redovima sa natpisom, desno kalendar.
  const frow = (label, chips) => (chips ? `<div class="frow"><span class="frow-l">${label}</span>${chips}</div>` : '');
  // Archived je crveni čip poslije Lost (Ognjen 24.11.2026); All i brojevi po statusu su samo aktivni leadovi.
  const statusChips = `<div class="chips" role="group" aria-label="Filter by status"><button class="chip ${P.status || P.archivedView ? '' : 'on'}" data-status="">All <span>${total}</span></button>${STATUSES.map(([v, l]) => `<button class="chip ${!P.archivedView && P.status === v ? 'on' : ''}" data-status="${v}">${l} <span>${P.counts[v] || 0}</span></button>`).join('')}<button class="chip chip-arch ${P.archivedView ? 'on' : ''}" data-archived-view="1" aria-pressed="${P.archivedView}" ${P.archivedCount || P.archivedView ? '' : 'disabled'}>Archived <span>${P.archivedCount}</span></button></div>`;
  const formChips = forms.length > 1
    ? `<div class="chips" role="group" aria-label="Filter by form"><button class="chip ${P.form ? '' : 'on'}" data-form="">All</button>${forms.map((f) => `<button class="chip ${P.form === f.id ? 'on' : ''}" data-form="${esc(f.id)}">${esc(f.name)}</button>`).join('')}</div>`
    : '';
  // Filter po komadu (District 19.11.2026): grillz, privjesci, prstenje... sa brojem upita.
  const PIECE_NAMES = { grillz: 'Grillz', pendant: 'Pendants', ring: 'Rings', chain: 'Chains', bracelet: 'Bracelets', earrings: 'Earrings', watch: 'Watches' };
  const pieceList = Object.entries(P.pieces || {}).sort((a, b) => b[1] - a[1]);
  const pieceChips = pieceList.length > 1 || P.piece
    ? `<div class="chips" role="group" aria-label="Filter by piece"><button class="chip ${P.piece ? '' : 'on'}" data-piece="" aria-pressed="${!P.piece}">All</button>${pieceList.map(([v, n]) => `<button class="chip ${P.piece === v ? 'on' : ''}" data-piece="${esc(v)}" aria-pressed="${P.piece === v}">${esc(PIECE_NAMES[v] || v[0].toUpperCase() + v.slice(1))} <span>${n}</span></button>`).join('')}</div>`
    : '';
  // Filter po video modelu (22.11.2026): svaki upit ima do tri videa (kupčev + dva za poređenje); čip pokazuje broj, a title vrijeme i cijenu.
  const vm = P.videoModels || [];
  const videoChips = vm.length > 1 || P.video
    ? `<div class="chips" role="group" aria-label="Filter by video model"><button class="chip ${P.video ? '' : 'on'}" data-video="" aria-pressed="${!P.video}">All</button>${vm.map((m) => `<button class="chip ${P.video === m.key ? 'on' : ''}" data-video="${esc(m.key)}" aria-pressed="${P.video === m.key}" title="${esc(`${m.label}${m.customer ? ', the video your customer sees' : ', only in your portal'}${m.ms ? `, about ${secs(m.ms)} to make` : ''}, about $${Number(m.cost).toFixed(2)} per video`)}">${m.customer ? 'Customer' : m.key === 'sales' ? 'Sales page' : esc(m.label)} <span>${m.count}</span></button>`).join('')}</div>`
    : '';
  // Budžet kupca i tagovi (District 24.11.2026) kao čipovi sa brojem upita.
  const budgetList = Object.entries(P.budgets || {}).map(([v, n]) => ({ v, n, label: budgetLabelOf(v) })).sort((a, b) => (parseBudget(a.label)?.low ?? 1e12) - (parseBudget(b.label)?.low ?? 1e12));
  const budgetChips = budgetList.length > 1 || P.budget
    ? `<div class="chips" role="group" aria-label="Filter by budget"><button class="chip ${P.budget ? '' : 'on'}" data-budget="" aria-pressed="${!P.budget}">All</button>${budgetList.map((b) => `<button class="chip ${P.budget === b.v ? 'on' : ''}" data-budget="${esc(b.v)}" aria-pressed="${P.budget === b.v}" aria-label="Budget ${esc(b.label)}">${esc(shortBudget(b.label))} <span>${b.n}</span></button>`).join('')}</div>`
    : '';
  // Tagovi su uvijek u traci (Ognjen 24.11.2026): ponuđeni + oni koje zlatar koristi; tag bez ijednog leada je izblijeđen.
  const tagNames = [...new Set([...TAG_PRESETS, ...Object.keys(P.tagCounts || {})])];
  const tagChips = `<div class="chips" role="group" aria-label="Filter by tag"><button class="chip ${P.tag ? '' : 'on'}" data-ftag="" aria-pressed="${!P.tag}">All</button>${tagNames.map((t) => {
    const n = P.tagCounts?.[t] || 0;
    return `<button class="chip ${P.tag === t ? 'on' : ''}" data-ftag="${esc(t)}" aria-pressed="${P.tag === t}" ${n || P.tag === t ? '' : 'disabled'}>${esc(t)} <span>${n}</span></button>`;
  }).join('')}</div>`;
  const search = `<label class="search"><span class="sr-only">Search leads</span><input class="in" type="search" data-search placeholder="Search name, email, phone, lead or order ID" value="${esc(P.q)}" /></label>`;
  const list = P.form ? P.leads.filter((l) => l.formId === P.form) : P.leads;
  const perDay = dayCounts(list);
  let lastDay = '';
  // Isti kupac (isti mejl, bez mejla isti telefon) = jedna kartica sa najnovijim upitom; stariji upiti se otvaraju
  // ispod nje trakom "See other generations from this lead (N)" (30.11.2026, Ognjen).
  const gkey = (l) => String(l.email || '').trim().toLowerCase() || String(l.phone || '').replace(/\D/g, '') || l.id;
  const byKey = new Map();
  for (const l of list) { const k = gkey(l); if (!byKey.has(k)) byKey.set(k, []); byKey.get(k).push(l); }
  P.groups = new Map([...byKey.values()].map((g) => [g[0].id, g.slice(1)]));
  const prim = [...byKey.values()].map((g) => g[0]);
  const cardHtml = (l) => {
    const last = l.renders[l.renders.length - 1];
    const photos = l.photos.map((p) => `<figure><img src="${media(p.key)}" alt="${esc(p.label)}" width="64" height="64" loading="lazy" data-zoom tabindex="0" /><figcaption>${esc(p.label)}</figcaption></figure>`).join('');
    // Izmjene koje je kupac tražio: sličica nosi broj, a cijeli tekst stoji ispod (ranije se vidio samo početak).
    const capOf = (r, k) => (k === 0 ? 'First render' : r.tweak ? `Change ${k}: ${r.tweak}` : `Render ${k + 1}`);
    // Renderi su u slideru u lijevoj koloni (29.11.2026); ovdje ostaju samo fotografije kupca.
    const changes = l.renders.map((r, k) => (k && r.tweak ? `<li><b>Change ${k}</b>${esc(r.tweak)}</li>` : '')).join('');
    const sel = `<select class="status-sel s-${esc(l.status)}" data-lead-status="${esc(l.id)}" aria-label="Status of ${esc(l.name)}" ${readOnly() ? 'disabled title="Admin view is read-only. The client changes the status in their own portal."' : ''}>${STATUSES.map(([v, t]) => `<option value="${v}" ${l.status === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
    return `<article class="lead has-calc${P.busy ? ' busy' : ''}" data-lead-id="${esc(l.id)}" data-find="${esc([l.name, l.email, l.phone, l.ref, l.ref?.replace(/^L-0*/, ''), l.order?.no].filter(Boolean).join(' ').toLowerCase())}">
        <div class="shot-col">${mediaBox(l)}${pageBox(l)}</div>
        <div>
          ${leadHead(l, sel)}
          ${bookingLine(l)}
          ${orderBox(l)}
          ${specSheet(l.details)}
          ${l.vision ? `<p class="vision">"${esc(l.vision)}"</p>` : ''}
          ${flowBox(l, flowOf(l.id), { esc })}
          ${photos ? `<div class="thumbs">${photos}</div>` : ''}
          ${changes ? `<div class="changes"><p class="changes-title">Changes the customer asked for</p><ol>${changes}</ol></div>` : ''}
          ${tagsRow(l)}
          <label class="lead-note"><span class="sr-only">Note</span><textarea class="in" rows="1" data-lead-note="${esc(l.id)}" placeholder="Add a note (quote sent, follow up Friday…)" ${readOnly() ? 'disabled' : ''}>${esc(l.note)}</textarea></label>
          ${readOnly() ? '' : `<div class="lead-acts">${l.archivedAt ? `<span class="lead-arch-on">Archived ${esc(when(l.archivedAt))} · pick a status above to restore it there, or</span><button type="button" class="lead-act" data-restore="${esc(l.id)}">Restore as ${esc((STATUSES.find(([v]) => v === l.status) || [, 'New'])[1])}</button>` : `<button type="button" class="lead-act" data-archive="${esc(l.id)}">Archive lead</button>`}</div>`}
        </div>
        ${calcView(l)}
      </article>`;
  };
  const cards = P.loading && !P.leads?.length ? '<p class="empty" role="status">Loading leads…</p>' : P.loadError ? `<p class="empty" role="alert">${esc(P.loadError)} <button class="btn" data-act="retry-leads">Try again</button></p>` : prim.map((l) => {

    const k = dayKey(l.created_at);
    const head = k !== lastDay ? `<h3 class="day-head"><span>${esc(dayTitle(k))}</span><b>${perDay[k] || 1} lead${(perDay[k] || 1) === 1 ? '' : 's'}</b></h3>` : '';
    lastDay = k;
    const rest = (P.groups.get(l.id) || []);
    const gen = rest.length ? `<details class="lead-gen" data-gen="${esc(l.id)}" ${P.genOpen.has(l.id) ? 'open' : ''}><summary><span>See other generations from this lead</span><b>${rest.length}</b><i aria-hidden="true"></i></summary><div class="lead-gen-list">${rest.map(cardHtml).join('')}</div></details>` : '';
    return `${head}${cardHtml(l)}${gen}`;
  }).join('') || `<p class="empty">${P.archivedView ? 'No archived leads.' : P.day ? `No leads on ${esc(dayTitle(P.day))}.` : 'No leads match.'}</p>`;
  const more = P.next && !P.loading && !P.loadError ? `<div class="more"><button class="btn" data-act="more" ${P.loadingMore ? 'disabled' : ''}>${P.loadingMore ? 'Loading…' : 'Show older leads'}</button></div>` : '';
  // Traka ostaje i kad izabrani dan nema leadova, da se može izabrati drugi dan ili "All days".
  const chart = !P.loading && !P.loadError && (list.length || P.day) ? daysChart(perDay) : '';
  P.chartHtml = chart;
  if (resultsOnly) return `${cards}${more}`;
  return `<section class="lead-bar"><div class="filters">${usageView()}${search}<div class="frows">${frow('Status', statusChips)}${frow('Piece', pieceChips)}${frow('Budget', budgetChips)}${frow('Tags', tagChips)}${frow('Video', videoChips)}${frow('Form', formChips)}</div></div><aside class="lead-cal">${chart}</aside></section><div class="lead-results">${cards}${more}</div>`;
}

// Stranica kupca (19.11.2026): link ispod slike, otvaranje bez brojanja posjete, posjete i klikovi na Deposit / Book.
const ACTION_LABEL = { deposit: 'Asked to place a deposit', appointment: 'Asked for an appointment' };
const when = (t) => stz(t, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
// Praćenje narudžbe (23.11.2026): Won lead ima broj narudžbe i fazu izrade; kupac je vidi na sajtu radnje
// (broj + svoj mejl). Klik na fazu je pomjera, poruka kupcu se čuva kad se polje napusti.
const ORDER_LABELS = ['Order placed', 'CAD approved', 'Wax & cast', 'Stone setting', 'Polish', 'Ready for pick up'];
// Termin, depozit i odgovor poslije depozita na kartici leada (25.11.2026).
function bookingLine(l) {
  const bits = [];
  if (l.appt) bits.push(`<span class="bl-i bl-appt"><b>${esc(l.appt.label)}</b> ${esc(l.appt.when)}${l.appt.kind === 'online' ? ` · ${l.appt.via === 'video' ? 'video' : 'you call them'}` : ''}</span>`);
  if (l.deposit) bits.push(`<span class="bl-i bl-dep"><b>${l.deposit.paidAt ? `Deposit paid${l.deposit.amount ? ` ${money(l.deposit.amount)}` : ''}` : 'Back from the deposit page'}</b></span>`);
  if (l.fulfillment) bits.push(`<span class="bl-i"><b>Next step:</b> ${esc(l.fulfillment.text)}</span>`);
  else if (l.deposit && l.nextUrl) bits.push(`<span class="bl-i bl-wait">Next-step answer not in yet <span class="cpair">${copyBtn(location.origin + l.nextUrl, 'next-step link')}</span></span>`);
  return bits.length ? `<div class="bline">${bits.join('')}</div>` : '';
}
function orderBox(l) {
  const o = l.order;
  if (!o || l.status !== 'won') return '';
  const ro = readOnly();
  const steps = o.stages.map((s, i) => `<li class="ord-s ${i < o.stage ? 'done' : i === o.stage ? 'now' : ''}"><button type="button" data-order-stage="${i}" data-order-lead="${esc(l.id)}" ${ro ? 'disabled' : ''} aria-pressed="${i === o.stage}" title="${s.at ? `Reached ${esc(when(s.at))}` : `Move the order to ${esc(s.label)}`}"><i aria-hidden="true"></i><span>${esc(s.label || ORDER_LABELS[i])}</span>${s.at ? `<small>${esc(stz(s.at, { month: 'short', day: 'numeric' }, 'toLocaleDateString'))}</small>` : ''}</button></li>`).join('');
  return `<div class="ord" data-order-box="${esc(l.id)}">
    <div class="ord-top"><p class="ord-t">Order <b>${esc(o.no)}</b>${copyBtn(o.no, 'order ID')}</p><span class="ord-saved" role="status" aria-live="polite"></span></div>
    <ol class="ord-steps">${steps}</ol>
    ${o.stage === o.stages.length - 1 ? `<div class="ord-pick">${o.pickedAt
      ? `<p class="ord-picked"><b>Picked up</b> ${esc(stz(o.pickedAt, { month: 'short', day: 'numeric' }, 'toLocaleDateString'))}${ro ? '' : ` <button type="button" class="linkbtn" data-order-pick="0" data-order-lead="${esc(l.id)}">Undo</button>`}</p>`
      : `<button type="button" class="btn small primary" data-order-pick="1" data-order-lead="${esc(l.id)}" ${ro ? 'disabled' : ''}>Mark picked up</button><span class="faint">When the customer has the piece. This starts the thank-you and review request.</span>`}</div>` : ''}
    <div class="ord-flags">
      <label><input type="checkbox" data-order-flag="gift" data-order-lead="${esc(l.id)}" ${o.gift ? 'checked' : ''} ${ro ? 'disabled' : ''} /> Gift or surprise</label>
      ${o.gift ? `<label class="ord-occ">Occasion date <input class="in" type="date" data-order-occ="${esc(l.id)}" value="${esc(o.occasion || '')}" ${ro ? 'disabled' : ''} /></label>` : ''}
      <label><input type="checkbox" data-order-flag="remake" data-order-lead="${esc(l.id)}" ${o.remake ? 'checked' : ''} ${ro ? 'disabled' : ''} /> Remake or fix open</label>
    </div>
    <p class="ord-help">${o.gift ? (o.occasion ? 'The review request waits until 2 days after the occasion, and goes only to the buyer.' : 'Add the occasion date: the review request waits until 2 days after it (so a photo never spoils the surprise).') : o.remake ? 'The review request waits until you untick this.' : 'Review request: the day after pick up (grillz 3 days), if Automations are on in Forms → GoHighLevel.'}</p>
    <label class="ord-note"><span>Message on the tracking page <small>optional</small></span><input class="in" type="text" maxlength="500" data-order-note="${esc(l.id)}" value="${esc(o.note)}" placeholder="e.g. Stones arrived, setting starts Monday" ${ro ? 'disabled' : ''} /></label>
    <p class="ord-help">Send the customer this order ID. They track the piece on your website with it and their email (${esc(l.email)}).${l.prodBoard?.on ? ' On the GoHighLevel production board (order ID and specs only); stages your workers set there show here.' : ''}</p>
  </div>`;
}
async function saveOrder(id, body) {
  const box = app.querySelector(`[data-order-box="${CSS.escape(id)}"]`);
  const note = box?.querySelector('.ord-saved');
  try {
    const r = await api(`/api/portal/leads/${encodeURIComponent(id)}/order`, { method: 'PATCH', body: JSON.stringify(body), json: true });
    const l = P.leads.find((x) => x.id === id);
    if (l && r.order) { l.order = r.order; leadStore.update(id, { order: r.order }, P.counts); }
    if (box && l && ['stage', 'picked', 'gift', 'occasion', 'remake'].some((k) => k in body)) box.outerHTML = orderBox(l);
    const n = app.querySelector(`[data-order-box="${CSS.escape(id)}"] .ord-saved`);
    if (n) { n.textContent = 'Saved'; setTimeout(() => { n.textContent = ''; }, 1600); }
  } catch (err) { JLUI.alert(err.message); }
}

function pageBox(l) {
  const pg = l.page;
  if (!pg?.url) return '';
  const full = `${location.origin}${pg.url}`;
  const acts = (pg.actions || []).slice(-3).reverse().map((a) => `<li><b>${esc(ACTION_LABEL[a.action] || a.action)}</b>${a.option === 'fit' ? ' · Option 2' : a.option === 'picked' ? ' · Option 1' : ''}${a.custom ? ` <em class="lpage-custom">(${esc(a.custom)})</em>` : ''}<span>${esc(when(a.at))}</span></li>`).join('');
  return `<div class="lpage"><p class="lpage-t">Customer page</p>
    <div class="lpage-row"><a class="lpage-link" href="${esc(pg.url)}?preview=1" target="_blank" rel="noopener" title="${esc(full)}">Open page ↗</a>${copyBtn(full, 'customer page link')}</div>
    <p class="lpage-v">${pg.views ? `Viewed ${pg.views}× · last ${esc(when(pg.lastView))}` : 'Not opened yet'}</p>
    ${acts ? `<ul class="lpage-acts">${acts}</ul>` : ''}
    ${l.chat ? `<button type="button" class="lpage-chat${l.chat.handoff ? ' needs' : ''}" data-lead-chat="${esc(l.id)}" data-lead-name="${esc(l.name || '')}">Assistant chat · ${l.chat.turns} question${l.chat.turns === 1 ? '' : 's'}${l.chat.handoff ? ' · needs you' : ''}</button>` : ''}</div>`;
}

// Copy pored mejla i telefona (District 19.11.2026): jedan klik kopira, ikonica se na trenutak pretvori u kvačicu.
const COPY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const DONE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// lead + kind: kopiranje mejla ili telefona se bilježi kao korak (21.11.2026, dokaz brzine odgovora).
const copyBtn = (v, what, lead = '', kind = '') => (v ? `<button type="button" class="copy-btn" data-copy="${esc(v)}" ${lead ? `data-copy-lead="${esc(lead)}" data-copy-what="${esc(kind)}"` : ''} data-label="Copy ${what}" aria-label="Copy ${what}" title="Copy ${what}">${COPY_ICON}</button>` : '');
// Korak iz portala za dnevnik leada; admin pregled se ne broji, greška ne smeta zlataru.
const track = (id, body) => { if (readOnly() || !id) return; api(`/api/portal/leads/${encodeURIComponent(id)}/events`, { method: 'POST', body: JSON.stringify(body), json: true }).catch(() => {}); };
// Vrijeme do prvog odgovora (statistika na vrhu i red na kartici leada).
const mins = (m) => (m < 1 ? '< 1 min' : m < 60 ? `${Math.round(m)} min` : m < 48 * 60 ? `${Math.round((m / 60) * 10) / 10} h` : `${Math.round(m / 1440)} days`);
function speedTile(sp) {
  if (!sp) return '';
  return `<div class="stat" title="Time from a new lead to the first reply: a copied quote message, status Contacted, Quoted or Won, or the automatic first email. Last 30 days.">First reply, median<b>${esc(sp.medianMin == null ? 'Not yet' : mins(sp.medianMin))}</b><small class="stat-sub">${sp.replied} of ${sp.leads} lead${sp.leads === 1 ? '' : 's'} answered${sp.auto ? ` · ${sp.auto} automatically` : ''}</small></div>`;
}
function replyLine(l) {
  const bits = [];
  if (l.autoSentAt) bits.push(`First message emailed automatically ${when(l.autoSentAt)}`);
  else if (l.firstReplyAt) bits.push(`First reply ${when(l.firstReplyAt)} (${mins((l.firstReplyAt - l.created_at) / 60_000)} after the lead)`);
  if (l.alertedAt) bits.push(`Alert emailed to you ${when(l.alertedAt)}`);
  return bits.length ? `<p class="reply-line">${bits.map(esc).join(' · ')}</p>` : '';
}
async function copyText(btn, text) {
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch {
    const ta = Object.assign(document.createElement('textarea'), { value: text });
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta); ta.select();
    try { ok = document.execCommand('copy'); } catch {}
    ta.remove();
  }
  if (!ok) return false;
  clearTimeout(btn._t);
  btn.classList.add('done'); btn.innerHTML = DONE_ICON; btn.setAttribute('aria-label', 'Copied'); btn.title = 'Copied';
  btn._t = setTimeout(() => { btn.classList.remove('done'); btn.innerHTML = COPY_ICON; btn.setAttribute('aria-label', btn.dataset.label || 'Copy'); btn.title = btn.dataset.label || 'Copy'; }, 1400);
  return true;
}

function formsView() {
  return P.me.forms.map((f) => {
    return `
      <div class="form-card">
        <div class="row"><h2>${esc(f.name)}</h2><span class="pill">${esc(f.label)}</span><span class="pill">Active</span><a class="btn" href="/f/${esc(f.id)}" target="_blank" rel="noopener">Open form ↗</a></div>
        <div class="fstats"><span><b>${f.leads}</b> lead${f.leads === 1 ? '' : 's'}</span><span><b>${f.renders}</b> AI render${f.renders === 1 ? '' : 's'}</span><span>Last lead: <b>${f.lastLead ? esc(day(f.lastLead)) : 'none yet'}</b></span>${f.leads ? `<button class="btn" data-see="${esc(f.id)}">See leads</button>` : ''}</div>
      </div>`;
  }).join('') + ghlCard() || '<p class="empty">No forms yet.</p>';
}

// GoHighLevel (24.11.2026, priprema): svaki novi lead ide kao kontakt + bilješka + opportunity u izabrani pipeline.
const GHL_STAGE_LABELS = [['new', 'New'], ['contacted', 'Contacted'], ['quoted', 'Quoted'], ['won', 'Won'], ['lost', 'Lost']];
function ghlCard() {
  const g = P.me.ghl || {};
  // Upisano a nesačuvano ostaje kroz ponovno crtanje (Load pipelines, greška).
  const dr = P.ghlDraft || {};
  const pipes = P.ghlPipes || null;
  const pipe = pipes?.find((x) => x.id === (P.ghlPick ?? g.pipelineId)) || null;
  const stages = { ...(pipe?.guess || {}), ...(pipe && pipe.id === g.pipelineId ? g.stages : {}) };
  const status = !g.connected ? 'Not connected' : g.enabled ? 'On: new leads go to GoHighLevel' : 'Connected, sending is off';
  const last = g.lastError && (!g.lastOk || g.lastError.at > g.lastOk) ? `<p class="ghl-err" role="alert">Last error ${esc(when(g.lastError.at))}: ${esc(g.lastError.msg)}</p>` : g.lastOk ? `<p class="ghl-ok">Last lead sent ${esc(when(g.lastOk))}</p>` : '';
  return `<section class="form-card ghl" data-ghl>
    <div class="row"><h2>GoHighLevel</h2><span class="pill ${g.enabled ? 'on' : ''}">${esc(status)}</span></div>
    <p class="faint ghl-intro">Every new lead becomes a contact in your GoHighLevel sub-account with tags, a note with all their choices and their design page, and an opportunity in your pipeline. Status changes here move the opportunity.</p>
    <div class="ghl-grid">
      <label><span>Private Integration token</span><input class="in" type="password" autocomplete="off" data-ghl-f="token" value="${esc(dr.token || '')}" placeholder="${g.tokenHint ? `Saved ${esc(g.tokenHint)} · paste to replace` : 'pit-…'}" /></label>
      <label><span>Location ID</span><input class="in" type="text" data-ghl-f="locationId" value="${esc(dr.locationId ?? g.locationId ?? '')}" placeholder="Sub-account ID" /></label>
    </div>
    <div class="ghl-acts"><button type="button" class="btn small" data-act="ghl-load">${pipes ? 'Reload pipelines' : 'Load pipelines'}</button><span class="ghl-msg" role="status">${esc(P.ghlMsg || '')}</span></div>
    ${pipes ? `<div class="ghl-grid"><label><span>Sales pipeline (customer leads with name, email and phone)</span><select class="in" data-ghl-pipe>${pipes.filter((pl) => pl.id === pipe?.id || pl.id !== (P.ghlProdPick ?? g.prod?.pipelineId)).map((pl) => `<option value="${esc(pl.id)}" ${pipe?.id === pl.id ? 'selected' : ''}>${esc(pl.name)}</option>`).join('')}</select></label></div>
      ${pipe && (/prod|work|bench|order|shop/i.test(pipe.name) || pipe.id === g.prod?.pipelineId) ? `<p class="ghl-err" role="alert">"${esc(pipe.name)}" looks like the production pipeline. Customer details go to the sales pipeline; pick your sales pipeline here and the production pipeline below.</p>` : ''}
      ${pipe ? `<div class="ghl-stages">${GHL_STAGE_LABELS.map(([k, t]) => `<label><span>${t} →</span><select class="in" data-ghl-stage="${k}"><option value="">${k === 'new' ? 'Pick a stage' : 'Keep the stage'}</option>${pipe.stages.map((st) => `<option value="${esc(st.id)}" ${stages[k] === st.id ? 'selected' : ''}>${esc(st.name)}</option>`).join('')}</select></label>`).join('')}</div>` : ''}` : g.pipelineId ? '<p class="faint">Pipeline saved. Load pipelines to change it.</p>' : ''}
    <div class="ghl-grid">
      <label><span>Tags on every contact</span><input class="in" type="text" data-ghl-f="tags" value="${esc((dr.tags || g.tags || ['jewelrylead']).join(', '))}" /></label>
      <div class="ghl-checks"><label><input type="checkbox" data-ghl-f="pieceTag" ${g.pieceTag !== false ? 'checked' : ''} /> Tag with the piece (jewelrylead grillz…)</label><label><input type="checkbox" data-ghl-f="note" ${g.note !== false ? 'checked' : ''} /> Add a note with their choices</label></div>
    </div>
    <label class="ghl-on"><input type="checkbox" data-ghl-f="enabled" ${g.enabled ? 'checked' : ''} ${g.connected || P.ghlTokenTyped ? '' : 'disabled'} /><span><b>Send new leads to GoHighLevel</b><em>Every lead that arrives from now on. Your tags and status changes follow.</em></span></label>
    <label class="ghl-on"><input type="checkbox" data-ghl-f="backfill" ${g.backfill ? 'checked' : ''} ${g.connected || P.ghlTokenTyped ? '' : 'disabled'} /><span><b>Also send the leads you already have</b><em>${g.counts ? `${g.counts.waiting} not in GoHighLevel yet. ` : ''}They go in oldest first, about 12 every 5 minutes, each into the stage of its status here. Archived leads are never sent. If your GoHighLevel has automations on new contacts, they will run for these too.</em></span></label>
    ${ghlProdView(g, pipes, pipe)}
    ${ghlBookingView(g)}
    ${ghlAutoView(g)}
    ${g.counts && (g.counts.sent || g.counts.failed) ? `<p class="ghl-count">In GoHighLevel: <b>${g.counts.sent}</b> sent${g.counts.waiting ? ` · ${g.counts.waiting} waiting` : ''}${g.counts.failed ? ` · <button type="button" class="ghl-bad ghl-failbtn" data-act="ghl-failed">${g.counts.failed} failed</button>` : ''}${g.counts.renaming ? ` · lead ID being added to ${g.counts.renaming}` : ''}</p>` : ''}
    ${P.ghlFailed ? ghlFailedView(P.ghlFailed) : ''}
    <div class="ghl-acts"><button type="button" class="btn primary small" data-act="ghl-save">Save</button>${g.connected ? '<button type="button" class="btn small warn" data-act="ghl-disconnect">Disconnect</button>' : ''}</div>
  </section>`;
}
// Leadovi koji nisu prošli u GHL (25.11.2026): razlog po leadu + Retry failed.
function ghlFailedView(list) {
  if (!list.length) return '<p class="faint">No failed leads.</p>';
  return `<div class="ghl-failed"><div class="ghl-acts"><button type="button" class="btn small primary" data-act="ghl-retry">Retry failed (${list.length})</button><span class="faint">Leads tried 5 times stop on their own; Retry sends them again.</span></div>
    <ul>${list.map((f) => `<li><b>${esc(f.ref || '')}</b> ${esc(f.name)} <span class="faint">${esc(stz(f.at, { month: 'short', day: 'numeric' }, 'toLocaleDateString'))} · ${f.tries} tries</span><br /><span class="ghl-bad">${esc(f.error || '')}</span></li>`).join('')}</ul></div>`;
}
// Proizvodna tabla za radnike (25.11.2026): poseban pipeline, kartice samo sa brojem narudžbe i specifikacijama.
const GHL_ORDER_LABELS = [['placed', 'Order placed'], ['cad', 'CAD approved'], ['cast', 'Wax & cast'], ['setting', 'Stone setting'], ['polish', 'Polish'], ['ready', 'Ready for pick up']];
function ghlProdView(g, pipes, salesPipe) {
  const pr = g.prod || {};
  const opts = (pipes || []).filter((pl) => pl.id !== (salesPipe?.id || g.pipelineId));
  // Bez sačuvanog izbora: pipeline koji se zove Production / Orders / Workshop se predloži sam.
  const pick = opts.find((x) => x.id === (P.ghlProdPick ?? pr.pipelineId)) || (P.ghlProdPick == null && !pr.pipelineId ? opts.find((x) => /prod|order|work|bench|shop/i.test(x.name)) : null) || null;
  const stages = { ...(pick?.guessOrder || {}), ...(pick && pick.id === pr.pipelineId ? pr.stages : {}) };
  const users = P.ghlUsers || null;
  const assign = users ? `<select class="in" data-ghl-p="assignTo"><option value="">Nobody (not recommended)</option>${users.map((u) => `<option value="${esc(u.id)}" data-name="${esc(u.name)}" ${pr.assignTo === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select>`
    : `<input class="in" type="text" data-ghl-p="assignTo" value="${esc(pr.assignTo || '')}" placeholder="${pr.assignName ? esc(pr.assignName) : 'User ID from Settings > My Staff'}" />`;
  const c = g.counts || {};
  return `<div class="ghl-prod" data-ghl-prod>
    <h3>Production board for workers</h3>
    <p class="faint">Won orders also go to a separate production pipeline, on a card that has only the order number (like DJ-7K4Q9) and the specs: no name, email, phone, address, price or customer page. Workers move the card through the stages; the stage shows here and on the customer's order tracking page. Stage changes here move the card too.</p>
    <p class="faint ghl-how">In GoHighLevel give each worker a user (Settings > My Staff) and turn on <b>Only assigned data</b> for Contacts, Opportunities and Conversations. Production cards are assigned to the user below, so workers see only those cards, never your sales contacts.</p>
    ${pipes ? (opts.length ? `<div class="ghl-grid"><label><span>Production pipeline</span><select class="in" data-ghl-ppipe><option value="">Pick a pipeline</option>${opts.map((pl) => `<option value="${esc(pl.id)}" ${pick?.id === pl.id ? 'selected' : ''}>${esc(pl.name)}</option>`).join('')}</select></label></div>
      ${pick ? `<div class="ghl-stages">${GHL_ORDER_LABELS.map(([k, t]) => `<label><span>${t} →</span><select class="in" data-ghl-pstage="${k}"><option value="">${k === 'placed' ? 'Pick a stage' : 'Keep the stage'}</option>${pick.stages.map((st) => `<option value="${esc(st.id)}" ${stages[k] === st.id ? 'selected' : ''}>${esc(st.name)}</option>`).join('')}</select></label>`).join('')}</div>` : ''}`
      : '<p class="faint">Make a second pipeline in GoHighLevel (for example "Production" with Order placed, CAD approved, Wax & cast, Stone setting, Polish, Ready for pick up), then Reload pipelines.</p>')
      : pr.pipelineId ? '<p class="faint">Production pipeline saved. Load pipelines to change it.</p>' : '<p class="faint">Load pipelines above to pick the production pipeline.</p>'}
    <div class="ghl-grid"><label><span>Assign production cards to</span>${assign}</label><div class="ghl-acts"><button type="button" class="btn small" data-act="ghl-users">${users ? 'Reload users' : 'Load users'}</button></div></div>
    <div class="ghl-checks"><label><input type="checkbox" data-ghl-p="vision" ${pr.vision ? 'checked' : ''} /> Also show the customer's own description of the design (emails and phone numbers in it are removed; names they wrote stay)</label></div>
    <label class="ghl-on"><input type="checkbox" data-ghl-p="enabled" ${pr.enabled ? 'checked' : ''} ${g.connected ? '' : 'disabled'} /><span><b>Send Won orders to the production board</b><em>${c.orders ? `${c.onBoard || 0} of ${c.orders} orders on the board. ` : ''}New Won leads go right away; orders you already have go about 10 every 5 minutes. Stages from the board come back here within 5 minutes.</em></span></label>
  </div>`;
}
// Kalendar i depozit (25.11.2026): GHL kalendar po vrsti termina, webhook za uplatu depozita, SMS sa sljedećim korakom.
function ghlBookingView(g) {
  const cals = P.ghlCals || null;
  const cur = g.calendars || {};
  const sel = (k) => cals ? `<select class="in" data-ghl-cal="${k}"><option value="">My hours from the Bookings tab</option>${cals.map((c) => `<option value="${esc(c.id)}" ${cur[k] === c.id ? 'selected' : ''}>${esc(c.name)}${c.minutes ? ` · ${c.minutes} min` : ''}</option>`).join('')}</select>`
    : `<input class="in" type="text" disabled value="${cur[k] ? 'GoHighLevel calendar saved' : 'My hours from the Bookings tab'}" />`;
  const lh = g.lastHook;
  return `<div class="ghl-prod ghl-book" data-ghl-book>
    <h3>Appointments and deposits</h3>
    <p class="faint">Customers book an online consultation or a studio visit on their design page (turn it on in the Bookings tab). Every booking adds a note and tags to the contact. Pick a GoHighLevel calendar to take the open times from it and put the booking on it too; without one, your hours from the Bookings tab are used.</p>
    <div class="ghl-grid"><label><span>Online consultation calendar</span>${sel('online')}</label><label><span>Studio visit calendar</span>${sel('visit')}</label></div>
    <div class="ghl-acts"><button type="button" class="btn small" data-act="ghl-calendars">${cals ? 'Reload calendars' : 'Load calendars'}</button><span class="faint">Needs the "View Calendars" and "Edit Calendar Events" scopes on the token.</span></div>
    <h3 class="ghl-sub">Deposit paid → next step</h3>
    <p class="faint">"Reserve with a deposit" opens your deposit link (Pricing tab) with the customer's name, email and phone filled in. When the payment goes through, a GoHighLevel workflow tells JewelryLead, and the customer is asked whether they are in your area, if they come to the studio (and when) or if you ship the mold kit or the piece. Their answers go to the lead and to the contact (note, tags, shipping address).</p>
    ${g.hookUrl ? `<div class="ghl-hook"><code>${esc(g.hookUrl)}</code>${copyBtn(g.hookUrl, 'webhook address')}</div>
      <ol class="ghl-steps"><li>In GoHighLevel: Automation → Workflows → Create workflow.</li><li>Trigger: <b>Payment Received</b> (or <b>Order Submitted</b> for your deposit order form).</li><li>Action: <b>Webhook</b>, method POST, URL above. Save and publish.</li><li>On the payment link: redirect after payment to <code>https://jewelrylead.com/deposit/done</code>, so the customer lands back on their page with the questions.</li></ol>
      <p class="faint">${lh ? `Last call ${esc(when(lh.at))}: ${lh.matched ? `matched lead ${esc(lh.ref || '')}` : lh.ignored ? `ignored (${esc(lh.ignored)})` : 'no lead with that email or phone'}.` : 'No deposit received through the webhook yet.'}</p>`
      : `<div class="ghl-acts"><button type="button" class="btn small" data-act="ghl-hook">Create the webhook address</button></div>`}
    <div class="ghl-checks"><label><input type="checkbox" data-ghl-f="smsNext" ${g.smsNext ? 'checked' : ''} /> Text the customer the link to the next-step questions right after the deposit, from your GoHighLevel number (needs the "Edit Conversation Messages" scope)</label></div>
  </div>`;
}
// Automations (27.11.2026): JewelryLead javlja GHL workflowima kad ide koja poruka (tag + polja kontakta).
const EV_GROUPS = [['offer', 'Quote follow-ups (abandoned quote)'], ['appts', 'Appointment reminders'], ['reviews', 'Pick up and review request']];
function ghlAutoView(g) {
  if (!g.connected) return '';
  const a = g.auto || {};
  const defs = g.eventDefs || {};
  const fields = g.fields || {};
  const nFields = Object.keys(fields).length;
  const total = (g.fieldDefs || []).length;
  const evs = g.events || [];
  const badge = (st) => `<span class="ev-st ev-${esc(st)}">${esc({ sent: 'Sent', failed: 'Failed', holdout: 'Control group', sending: 'Sending' }[st] || st)}</span>`;
  return `<div class="ghl-prod ghl-auto" data-ghl-auto>
    <h3 class="ghl-sub">Automations for your GoHighLevel workflows</h3>
    <p class="ghl-how"><button type="button" class="btn small" data-tab="workflows">Open the Workflows tab</button> <span class="faint">Manage everything about automations there: what is live, texts through Quo, and the history.</span></p>
    <p class="faint ghl-how">JewelryLead knows when a quote is about to expire, when an appointment is coming up and when a piece is picked up. At the right moment it fills the customer's JL fields on the contact and adds a tag (for example <code>jl offer 24h left</code>). Each GoHighLevel workflow starts on its tag, sends the text or email, and removes the tag. Nothing is sent until you build and publish those workflows.</p>
    <div class="ghl-acts"><button type="button" class="btn small" data-act="ghl-fields">${nFields ? 'Check the JL fields again' : 'Create the JL fields in GoHighLevel'}</button><span class="faint">${nFields ? `${nFields} of ${total} fields ready` : 'Needs the "View Custom Fields" and "Edit Custom Fields" scopes on the token.'}</span></div>
    ${nFields ? `<details class="ghl-ref"><summary>Fields to use in your messages</summary><ul>${(g.fieldDefs || []).map(([k, name]) => `<li><code>{{${esc(fields[k] || `contact.${k}`)}}}</code> <span class="faint">${esc(name.replace(/^JL /, ''))}</span>${copyBtn(`{{${fields[k] || `contact.${k}`}}}`, name)}</li>`).join('')}</ul></details>` : ''}
    <details class="ghl-ref"><summary>Tags and when they are added</summary>${EV_GROUPS.map(([gk, gl]) => `<p class="ghl-refh">${esc(gl)}</p><ul>${Object.entries(defs).filter(([, d]) => d[1] === gk).map(([, d]) => `<li><code>${esc(d[0])}</code>${copyBtn(d[0], 'tag')} <span class="faint">${esc(d[2])}</span></li>`).join('')}</ul>`).join('')}</details>
    <div class="ghl-checks">${EV_GROUPS.map(([k, t]) => `<label><input type="checkbox" data-ghl-a="${k}" ${a[k] !== false ? 'checked' : ''} /> ${esc(t)}</label>`).join('')}</div>
    <div class="ghl-grid">
      <label><span>Control group (no quote follow-ups)</span><select class="in" data-ghl-a="holdout">${[[0, 'None'], [10, '10% of leads (recommended, to measure)'], [20, '20% of leads']].map(([v, t]) => `<option value="${v}" ${Number(a.holdout ?? 10) === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label><span>Review request after pick up</span><select class="in" data-ghl-a="reviewDays">${[0, 1, 2, 3].map((d) => `<option value="${d}" ${Number(a.reviewDays ?? 1) === d ? 'selected' : ''}>${d ? `${d} day${d > 1 ? 's' : ''} later` : 'Same day'}</option>`).join('')}</select></label>
      <label><span>Grillz review request</span><select class="in" data-ghl-a="grillzReviewDays">${[1, 2, 3, 5, 7].map((d) => `<option value="${d}" ${Number(a.grillzReviewDays ?? 3) === d ? 'selected' : ''}>${d} day${d > 1 ? 's' : ''} after pick up</option>`).join('')}</select></label>
    </div>
    <label class="ghl-on"><input type="checkbox" data-ghl-a="on" ${a.on ? 'checked' : ''} ${g.enabled ? '' : 'disabled'} /><span><b>Send automation tags to GoHighLevel</b><em>${g.enabled ? `Counts from the moment you turn it on: older leads do not get messages they missed.${nFields ? '' : ' Create the JL fields first, or your messages will have empty links.'}` : 'Turn on "Send new leads to GoHighLevel" first.'}</em></span></label>
    ${evs.length ? `<details class="ghl-ref" ${evs.some((e) => e.status === 'failed') ? 'open' : ''}><summary>Last automation tags (${evs.length})</summary><ul class="ev-list">${evs.map((e) => `<li>${badge(e.status)} <code>${esc(e.tag || e.ev)}</code> <span>${esc(e.ref ? `${e.ref} · ` : '')}${esc(e.name)}</span> <span class="faint">${esc(when(e.at))}</span>${e.error ? `<br /><span class="ghl-bad">${esc(e.error)}</span>` : ''}</li>`).join('')}</ul></details>` : ''}
  </div>`;
}
function ghlRead() {
  const box = app.querySelector('[data-ghl]');
  const v = (f) => box?.querySelector(`[data-ghl-f="${f}"]`);
  const body = { locationId: v('locationId')?.value.trim() || '', tags: (v('tags')?.value || '').split(',').map((x) => x.trim()).filter(Boolean), pieceTag: !!v('pieceTag')?.checked, note: !!v('note')?.checked, enabled: !!v('enabled')?.checked, backfill: !!v('backfill')?.checked };
  const tok = v('token')?.value.trim();
  if (tok) body.token = tok;
  if (v('smsNext')) body.smsNext = !!v('smsNext').checked;
  const av = (f) => box?.querySelector(`[data-ghl-a="${f}"]`);
  if (av('on')) body.auto = { on: !!av('on').checked, offer: !!av('offer')?.checked, appts: !!av('appts')?.checked, reviews: !!av('reviews')?.checked, holdout: Number(av('holdout')?.value), reviewDays: Number(av('reviewDays')?.value), grillzReviewDays: Number(av('grillzReviewDays')?.value) };
  const cals = box?.querySelectorAll('select[data-ghl-cal]');
  if (cals?.length) body.calendars = Object.fromEntries([...cals].map((el) => [el.dataset.ghlCal, el.value]));
  const pipe = box?.querySelector('[data-ghl-pipe]');
  if (pipe) { body.pipelineId = pipe.value; body.stages = Object.fromEntries([...box.querySelectorAll('[data-ghl-stage]')].map((el) => [el.dataset.ghlStage, el.value])); }
  const pv = (f) => box?.querySelector(`[data-ghl-p="${f}"]`);
  if (pv('enabled')) {
    const as = pv('assignTo');
    body.prod = { enabled: !!pv('enabled').checked, vision: !!pv('vision')?.checked, assignTo: as?.value.trim() || '', assignName: as?.selectedOptions?.[0]?.dataset.name || '' };
    // Polje bez upisa a sa sačuvanim korisnikom: ostaje sačuvani.
    if (as?.tagName === 'INPUT' && !as.value.trim() && P.me.ghl?.prod?.assignTo) { delete body.prod.assignTo; delete body.prod.assignName; }
    const pp = box.querySelector('[data-ghl-ppipe]');
    if (pp) { body.prod.pipelineId = pp.value; body.prod.stages = Object.fromEntries([...box.querySelectorAll('[data-ghl-pstage]')].map((el) => [el.dataset.ghlPstage, el.value])); }
  }
  return body;
}
async function ghlAction(act) {
  const body = ghlRead();
  P.ghlDraft = body;
  try {
    if (act === 'calendars') {
      P.ghlMsg = 'Loading calendars…'; render();
      const r = await api('/api/portal/ghl/calendars', { method: 'POST', body: JSON.stringify({ token: body.token, locationId: body.locationId }), json: true });
      P.ghlCals = r.calendars; P.ghlMsg = r.calendars.length ? `${r.calendars.length} calendar${r.calendars.length === 1 ? '' : 's'} found. Pick them, then Save.` : 'No calendars in this sub-account yet.';
    } else if (act === 'fields') {
      P.ghlMsg = 'Creating the JL fields…'; render();
      P.me.ghl = await api('/api/portal/ghl/fields', { method: 'POST', body: JSON.stringify({}), json: true });
      P.ghlMsg = `${Object.keys(P.me.ghl.fields || {}).length} JL fields ready in GoHighLevel.`;
    } else if (act === 'hook') {
      P.me.ghl = await api('/api/portal/ghl', { method: 'PUT', body: JSON.stringify({ hook: 'create' }), json: true });
      P.ghlMsg = 'Webhook address created. Paste it into your GoHighLevel workflow.';
    } else if (act === 'users') {
      P.ghlMsg = 'Loading users…'; render();
      const r = await api('/api/portal/ghl/users', { method: 'POST', body: JSON.stringify({ token: body.token, locationId: body.locationId }), json: true });
      P.ghlUsers = r.users; P.ghlMsg = `${r.users.length} user${r.users.length === 1 ? '' : 's'} found. Pick the worker, then Save.`;
    } else if (act === 'load') {
      P.ghlMsg = 'Loading…'; render();
      const r = await api('/api/portal/ghl/pipelines', { method: 'POST', body: JSON.stringify({ token: body.token, locationId: body.locationId }), json: true });
      P.ghlPipes = r.pipelines; P.ghlPick = r.pipelines.some((x) => x.id === P.me.ghl?.pipelineId) ? P.me.ghl.pipelineId : r.pipelines[0]?.id;
      P.ghlMsg = r.pipelines.length ? `${r.pipelines.length} pipeline${r.pipelines.length === 1 ? '' : 's'} found. Check the stages, then Save.` : 'No pipelines in this sub-account yet.';
      if (body.token) { P.me.ghl = await api('/api/portal/ghl', { method: 'PUT', body: JSON.stringify({ token: body.token, locationId: body.locationId }), json: true }); }
    } else {
      const payload = act === 'disconnect' ? { disconnect: true } : body;
      if (act === 'disconnect' && !(await JLUI.confirm('Disconnect GoHighLevel? New leads stop going there; nothing is deleted in GoHighLevel.'))) return;
      P.me.ghl = await api('/api/portal/ghl', { method: 'PUT', body: JSON.stringify(payload), json: true });
      P.ghlMsg = act === 'disconnect' ? 'Disconnected.' : P.me.ghl.enabled ? `Saved. New leads go to GoHighLevel${P.me.ghl.backfill ? ', and your existing leads are on their way' : ''}.` : 'Saved.';
      P.ghlDraft = null;
      P.ghlTokenTyped = false;
    }
  } catch (err) { P.ghlMsg = err.message || 'Something went wrong.'; }
  render();
}

function zoom(src, caption = '') {
  const box = document.createElement('div');
  box.className = 'lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Image');
  box.tabIndex = -1;
  box.innerHTML = `<figure><img src="${esc(src)}" alt="" />${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}</figure>`;
  const close = () => { box.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  box.onclick = close;
  document.addEventListener('keydown', onKey);
  document.body.appendChild(box);
  box.focus();
}

// Video komada (19.11.2026): u listi je mala pločica (na prelaz mišem se pusti), klik ga otvara veliko i pušta u petlji.
// Ranije je bio mali <video controls> od 160 px, pa se pokret skoro nije vidio ("slika stoji").
function zoomVideo(src, poster = '') {
  const box = document.createElement('div');
  box.className = 'lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Highlight video');
  box.tabIndex = -1;
  box.innerHTML = `<figure><video src="${esc(src)}" ${poster ? `poster="${esc(poster)}"` : ''} autoplay muted loop playsinline controls preload="auto"></video><figcaption>Highlight video · <a href="${esc(src)}" download>Download</a></figcaption></figure>`;
  const close = () => { box.querySelector('video')?.pause(); box.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  box.onclick = (e) => { if (!e.target.closest('video, a')) close(); };
  document.addEventListener('keydown', onKey);
  document.body.appendChild(box);
  box.focus();
  box.querySelector('video').play().catch(() => {});
}
// Brz pregled videa na prelaz mišem (30.11.2026): bez zvuka, u petlji, preko postera; loader dok se video učitava.
// Na dodir nema automatskog puštanja (tap otvara plejer), a prefers-reduced-motion isključuje pregled.
const canPreview = () => matchMedia('(hover: hover)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches;
function filmWarm(v, level) {
  if (!v || v.preload === 'auto' || (level === 'metadata' && v.preload !== 'none')) return;
  const was = v.preload;
  v.preload = level;
  if (was === 'none') v.load();
}
function filmStop(t) {
  const v = t.querySelector('video');
  if (v && !v.paused) v.pause();
  t.classList.remove('playing', 'loading', 'live');
}
function filmStart(t) {
  const v = t.querySelector('video');
  if (!v) return;
  filmWarm(v, 'auto');
  t.classList.add('playing');
  if (v.readyState < 3) t.classList.add('loading');
  v.play().then(() => { if (t.classList.contains('playing') && !v.paused && v.readyState >= 2) t.classList.add('live'); t.classList.remove('loading'); }).catch(() => { t.classList.remove('loading'); });
}
app.addEventListener('mouseover', (e) => {
  const t = e.target.closest?.('.film-tile');
  if (t && canPreview() && !t.contains(e.relatedTarget)) filmStart(t);
});
app.addEventListener('mouseout', (e) => {
  const t = e.target.closest?.('.film-tile');
  if (t && !t.contains(e.relatedTarget)) filmStop(t);
});
// Namjera: miš na okviru medija kartice znači da će video skoro zatrebati, pa se učitava cijeli prije nego što se pređe preko pločice.
app.addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse') return;
  const lm = e.target.closest?.('.lm');
  if (lm && !lm.contains(e.relatedTarget)) lm.querySelectorAll('.film-tile video').forEach((v) => filmWarm(v, 'auto'));
});
// Video izlazi iz stanja "učitava se" tek kad stvarno krene; ako zastane, loader se vraća.
app.addEventListener('playing', (e) => { const t = e.target.closest?.('.film-tile'); if (t && t.classList.contains('playing')) { t.classList.remove('loading'); t.classList.add('live'); } }, true);
app.addEventListener('waiting', (e) => { const t = e.target.closest?.('.film-tile'); if (t && t.classList.contains('playing')) t.classList.add('loading'); }, true);

// Kartice koje uđu u ekran (30.11.2026): video dobija metapodatke unaprijed, a Workflow tok se dohvata u pozadini.
const cardIO = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
  for (const en of entries) {
    if (!en.isIntersecting) continue;
    const card = en.target;
    card.querySelectorAll('.film-tile video').forEach((v) => filmWarm(v, 'metadata'));
    if (card.dataset.leadId) prefetchFlow(card.dataset.leadId);
  }
}, { rootMargin: '300px 0px' }) : null;
let cardWatchQueued = false;
function watchCards() {
  if (!cardIO || cardWatchQueued) return;
  cardWatchQueued = true;
  requestAnimationFrame(() => { cardWatchQueued = false; app.querySelectorAll('article.lead[data-lead-id]').forEach((c) => cardIO.observe(c)); });
}
if (cardIO) new MutationObserver(watchCards).observe(app, { childList: true, subtree: true });

let searchTimer;
// Trenutna pretraga (22.11.2026): sakrije kartice koje ne odgovaraju, bez čekanja servera i bez ponovnog crtanja.
function filterCardsNow(value) {
  const q = value.trim().toLowerCase();
  for (const card of app.querySelectorAll('article.lead[data-find]')) card.hidden = !!q && !card.dataset.find.includes(q);
  // Naslov dana ostaje samo ako ispod njega ima vidljiva kartica.
  for (const head of app.querySelectorAll('.day-head')) {
    let el = head.nextElementSibling, any = false;
    while (el && !el.classList.contains('day-head')) { if (el.matches('article.lead') && !el.hidden) { any = true; break; } el = el.nextElementSibling; }
    head.hidden = !any;
  }
}
app.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.qmsg && Q[el.dataset.qmsg]) { Q[el.dataset.qmsg].msg = el.value; el.style.height = 'auto'; el.style.height = `${el.scrollHeight + 2}px`; queueQuoteSave(el.dataset.qmsg); return; }
  if (el.dataset.qrange) { priceLive(el.dataset.qrange, el.value); return; }
  if (el.dataset.price && P.tab === 'pricing') schedulePriceExamples();
  if (el.dataset.cwStyle) { const box = app.querySelector(`[data-cw-ex="${CSS.escape(el.dataset.cwStyle)}"]`); if (box) box.innerHTML = cwExample(el.dataset.cwStyle, el.value, el.dataset.cwType); }
  if (el.dataset.qprice) { if (Number(el.value) > 0) priceLive(el.dataset.qprice, el.value); return; }
  if (el.dataset.search !== undefined) {
    filterCardsNow(el.value);
    clearTimeout(searchTimer);
    searchTimer = setTimeout(async () => { P.q = el.value.trim(); if (await loadLeads(false, true)) renderResults(); }, el.value.trim() ? 200 : 0);
  }
});
app.addEventListener('change', async (e) => {
  const el = e.target;
  if (el.dataset.qmsg) { saveQuoteNow(el.dataset.qmsg); return; }
  if (el.dataset.qrange) { priceCommit(el.dataset.qrange); return; }
  if (el.dataset.qshow) { const q = Q[el.dataset.qshow]; if (q) { q.show = el.checked; queueAdjSave(el.dataset.qshow); renderCalc(qkLead(el.dataset.qshow)); } return; }
  if (el.dataset.qprice) { if (Number(el.value) > 0) { priceLive(el.dataset.qprice, el.value); priceCommit(el.dataset.qprice); } else renderCalc(qkLead(el.dataset.qprice)); return; }
  if (el.dataset.q && el.dataset.qf) { quoteEdit(el.dataset.q, el.dataset.qf, el.value); return; }
  if (el.dataset.ghlPipe !== undefined) { P.ghlDraft = ghlRead(); P.ghlPick = el.value; render(); return; }
  if (el.dataset.ghlPpipe !== undefined) { P.ghlDraft = ghlRead(); P.ghlProdPick = el.value; render(); return; }
  if (el.dataset.ghlF === 'token') { P.ghlTokenTyped = !!el.value.trim(); const on = app.querySelector('[data-ghl-f="enabled"]'); if (on) on.disabled = !(P.me.ghl?.connected || P.ghlTokenTyped); return; }
  if (el.dataset.pickDay !== undefined) { P.day = el.value || ''; if (await loadLeads()) render(); return; }
  if (el.dataset.leadStatus) {
    const id = el.dataset.leadStatus;
    const prev = P.leads.find((l) => l.id === id)?.status;
    if (P.leads.find((l) => l.id === id)?.archivedAt) { setArchived(id, false, el.value); return; }
    try {
      const r = await api(`/api/portal/leads/${id}`, { method: 'PATCH', body: JSON.stringify({ status: el.value }), json: true });
      const l = P.leads.find((x) => x.id === id);
      // Won vraća broj narudžbe (praćenje), da se kartica narudžbe pojavi odmah i iz keša.
      const patch = { status: el.value, ...(r?.order ? { order: r.order } : {}) };
      if (l) { P.counts[prev] = Math.max(0, (P.counts[prev] || 1) - 1); P.counts[el.value] = (P.counts[el.value] || 0) + 1; Object.assign(l, patch); }
      leadStore.update(id, patch, P.counts);
      flowStale(id);
      if (await loadLeads()) render();
      el.className = `status-sel s-${el.value}`;
    } catch (err) { JLUI.alert(err.message); el.value = prev; }
  }
  if (el.dataset.orderNote) { saveOrder(el.dataset.orderNote, { note: el.value }); return; }
  if (el.dataset.orderFlag) { saveOrder(el.dataset.orderLead, { [el.dataset.orderFlag]: el.checked }); return; }
  if (el.dataset.orderOcc) { saveOrder(el.dataset.orderOcc, { occasion: el.value }); return; }
  if (el.dataset.leadNote) {
    try { await api(`/api/portal/leads/${el.dataset.leadNote}`, { method: 'PATCH', body: JSON.stringify({ note: el.value }), json: true }); const l = P.leads.find((x) => x.id === el.dataset.leadNote); if (l) l.note = el.value; leadStore.update(el.dataset.leadNote, { note: el.value }, P.counts); el.classList.add('saved'); setTimeout(() => el.classList.remove('saved'), 1200); }
    catch (err) { JLUI.alert(err.message); }
  }
});
app.addEventListener('keydown', (e) => {
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.target.dataset?.lm !== undefined) { e.preventDefault(); mediaGo(e.target, Number(e.target.dataset.i) + (e.key === 'ArrowRight' ? 1 : -1)); return; }
  if (e.key === 'Enter' && e.target.dataset?.ltagNew) {
    e.preventDefault();
    const v = e.target.value.replace(/\s+/g, ' ').trim().slice(0, 24);
    const l = P.leads.find((x) => x.id === e.target.dataset.ltagNew);
    if (v && l && !(l.tags || []).some((x) => x.toLowerCase() === v.toLowerCase())) saveTags(l.id, [...(l.tags || []), v]);
    return;
  }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.zoom !== undefined) { e.preventDefault(); zoom(e.target.src, e.target.dataset.caption); }
});

// Prevlačenje prstom po medijima leada (29.11.2026): vodoravni potez mijenja sliku, a klik poslije poteza se ne računa kao zoom.
let swipe = null;
let swipedAt = 0;
app.addEventListener('pointerdown', (e) => { const b = e.target.closest?.('.lm.multi'); swipe = b && e.isPrimary ? { b, x: e.clientX, y: e.clientY } : null; });
app.addEventListener('pointerup', (e) => {
  if (!swipe) return;
  const dx = e.clientX - swipe.x;
  const dy = e.clientY - swipe.y;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) { swipedAt = Date.now(); mediaGo(swipe.b, Number(swipe.b.dataset.i) + (dx < 0 ? 1 : -1)); }
  swipe = null;
});
app.addEventListener('pointercancel', () => { swipe = null; });
app.addEventListener('click', (e) => { if (Date.now() - swipedAt < 400 && e.target.closest?.('.lm')) { e.stopPropagation(); e.preventDefault(); } }, true);
app.addEventListener('click', async (e) => {
  const t = e.target.closest('button, img[data-zoom]') || e.target;
  if (t.dataset?.lmGo) { const b = t.closest('[data-lm]'); if (b) mediaGo(b, Number(b.dataset.i) + Number(t.dataset.lmGo)); return; }
  if (t.dataset?.lmTo) { const b = t.closest('[data-lm]'); if (b) mediaGo(b, Number(t.dataset.lmTo)); return; }
  if (t.dataset?.flowToggle) { toggleFlow(t.dataset.flowToggle); return; }
  if (t.dataset?.flowMsg) { const id = t.closest('[data-flow-box]')?.dataset.flowBox; if (id) { const S = flowOf(id); S.openMsg = S.openMsg === t.dataset.flowMsg ? '' : t.dataset.flowMsg; S.anim = false; swapFlow(id); } return; }
  if (t.dataset?.flowAll) { const S = flowOf(t.dataset.flowAll); S.all = true; S.anim = false; swapFlow(t.dataset.flowAll); return; }
  if (t.dataset?.film) { zoomVideo(t.dataset.film, t.dataset.poster); return; }
  if (t.dataset?.orderStage != null) { saveOrder(t.dataset.orderLead, { stage: Number(t.dataset.orderStage) }); return; }
  if (t.dataset?.orderPick != null) { saveOrder(t.dataset.orderLead, { picked: t.dataset.orderPick === '1' }); return; }
  if (t.dataset?.copy != null) { if ((await copyText(t, t.dataset.copy)) && t.dataset.copyLead) track(t.dataset.copyLead, { type: 'contact_copied', what: t.dataset.copyWhat }); return; }
  // Quote radni sto (Fits the budget): izbori, reset, poruka.
  if (t.tagName === 'BUTTON' && t.dataset.q && t.dataset.qf) { quoteEdit(t.dataset.q, t.dataset.qf, t.dataset.qv, t.dataset.qd); return; }
  if (t.dataset?.act === 'quote-reset') { e.preventDefault(); quoteReset(t.dataset.q); return; }
  if (t.dataset?.live) { setLive(t.dataset.live, t.dataset.on === '1'); return; }
  if (t.dataset?.prtab) {
    P.prTab = t.dataset.prtab; safe(() => localStorage.setItem('jl_pr_tab', P.prTab));
    for (const b of app.querySelectorAll('[data-prtab]')) { const on = b.dataset.prtab === P.prTab; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); }
    for (const pn of app.querySelectorAll('[data-ppane]')) pn.hidden = pn.dataset.ppane !== P.prTab;
    return;
  }
  if (t.dataset?.diaRange) {
    P.diaRange = t.dataset.diaRange;
    for (const b of app.querySelectorAll('[data-dia-range]')) { const on = b.dataset.diaRange === P.diaRange; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
    for (const tr of app.querySelectorAll('[data-dia-row]')) tr.hidden = !inRange(Number(tr.dataset.mm), P.diaRange);
    return;
  }
  if (t.dataset?.pexPiece) { PEX.piece = t.dataset.pexPiece; renderStoneExample(); return; }
  if (t.dataset?.pexStone) { PEX.stone = t.dataset.pexStone; renderStoneExample(); return; }
  if (t.dataset?.act === 'price-reset') { const key = t.closest('.qprice')?.dataset.qk; const q = Q[key]; if (q) { const e = estimate(PR(), q.spec); if (e.total != null) priceLive(key, Math.round(e.total)); priceCommit(key); } return; }
  if (t.dataset?.act === 'quote-gen') { quoteGenerate(t.dataset.qk); return; }
  if (t.dataset?.act === 'quote-send') { quoteSend(t.dataset.qk); return; }
  // Oznaka "To approve" otvara Estimated price karticu i dovodi do dugmeta Approve & send (28.11.2026).
  if (t.dataset?.act === 'approve-open') {
    const box = app.querySelector(`details[data-qbox="${CSS.escape(t.dataset.qk)}"]`);
    if (box) { box.open = true; if (Q[t.dataset.qk]) Q[t.dataset.qk].boxOpen = true; setTimeout(() => { const b = box.querySelector('[data-act="quote-send"]'); (b || box).scrollIntoView({ behavior: 'smooth', block: 'center' }); b?.focus({ preventScroll: true }); }, 60); }
    return;
  }
  if (t.dataset?.act === 'quote-copy') {
    const id = t.dataset.qk;
    const l = P.leads.find((x) => x.id === qkLead(id));
    const msg = app.querySelector(`[data-qmsg="${CSS.escape(id)}"]`)?.value ?? Q[id]?.msg ?? '';
    if (!l || !msg) return;
    {
      const note = t.parentElement.querySelector('.qcopied');
      try { await navigator.clipboard.writeText(msg); track(l.id, { type: 'quote_copied', slot: id.includes('|') ? 'picked' : 'fit' }); if (note) { note.textContent = 'Copied'; setTimeout(() => { note.textContent = ''; }, 1600); } }
      catch { const ta = app.querySelector(`[data-qmsg="${CSS.escape(id)}"]`); ta?.select(); if (note) note.textContent = 'Press Cmd+C to copy'; }
    }
    return;
  }
  if (t.dataset.archive) { archiveLead(t.dataset.archive); return; }
  if (t.dataset.restore) { setArchived(t.dataset.restore, false); return; }
  if (t.dataset.archivedView != null) { P.archivedView = true; P.status = ''; if (await loadLeads()) render(); return; }
  if (t.dataset.ltagAdd) { const l = P.leads.find((x) => x.id === t.dataset.ltagLead); if (l) saveTags(l.id, [...(l.tags || []), t.dataset.ltagAdd]); return; }
  if (t.dataset.ltagDel) { const l = P.leads.find((x) => x.id === t.dataset.ltagLead); if (l) saveTags(l.id, (l.tags || []).filter((x) => x !== t.dataset.ltagDel)); return; }
  if (t.dataset.calview != null) { P.calView = t.dataset.calview === '1'; safe(() => localStorage.setItem('jl_cal_view', P.calView ? '1' : '0')); if (P.calView && P.range !== 'month') { P.range = 'month'; P.shift = 0; if (await loadLeads()) render(); } else render(); return; }
  if (t.dataset.speriod) { P.statsPeriod = t.dataset.speriod; render(); return; }
  if (t.dataset.act === 'stats-retry') { P.statsError = ''; render(); loadStats(); return; }
  if (t.dataset.sstatus != null) { P.tab = 'leads'; P.status = t.dataset.sstatus; P.q = ''; P.day = ''; if (await loadLeads()) render(); return; }
  if (t.dataset.ftagGo) { P.tab = 'leads'; P.tag = t.dataset.ftagGo; P.q = ''; P.day = ''; if (await loadLeads()) render(); return; }
  if (t.dataset.act === 'ghl-failed') { if (P.ghlFailed) { P.ghlFailed = null; render(); return; } api('/api/portal/ghl/failed').then((r) => { P.ghlFailed = r.failed; render(); }).catch((err) => { P.ghlMsg = err.message; render(); }); return; }
  if (t.dataset.act === 'ghl-retry') {
    t.disabled = true;
    api('/api/portal/ghl/retry', { method: 'POST', body: '{}', json: true }).then(async (r) => { P.ghlFailed = null; P.ghlMsg = `${r.queued} lead${r.queued === 1 ? '' : 's'} sent again: the first 12 now, the rest about 12 every 5 minutes.`; P.me.ghl = await api('/api/portal/ghl'); render(); }).catch((err) => { P.ghlMsg = err.message; render(); });
    return;
  }
  if (['ghl-load', 'ghl-save', 'ghl-disconnect', 'ghl-users', 'ghl-calendars', 'ghl-hook', 'ghl-fields'].includes(t.dataset.act)) { ghlAction(t.dataset.act.slice(4)); return; }
  if (t.dataset.ntGroup) { P.notifGroup = t.dataset.ntGroup; render(); return; }
  if (t.dataset.act === 'alert-settings') { P.tab = 'pricing'; render(); app.querySelector('.palerts')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  if (t.dataset.tab) { if (P.tab === 'chatbot' && t.dataset.tab !== 'chatbot' && !(await confirmLeaveChatbot())) return; P.tab = t.dataset.tab; render(); if (P.tab === 'forms') api('/api/portal/ghl').then((g) => { P.me.ghl = g; if (P.tab === 'forms' && !P.ghlDraft) render(); }).catch(() => {}); if (P.tab === 'bookings') openBookings(); if (P.tab === 'stats') loadStats(); if (P.tab === 'notifications') openNotif(); if (P.tab === 'chatbot') openChatbot(); if (P.tab === 'metals') openMetals(); if (P.tab === 'workflows') openWorkflows(); if (P.tab === 'calculator') openCalculator(); }
  if (t.dataset.act === 'see-bookings') { P.tab = 'bookings'; render(); openBookings(); return; }
  if (t.dataset.act === 'bk-save') { saveBooking(); return; }
  if (t.dataset.leadChat) { openTranscript(t.dataset.leadChat, t.dataset.leadName || ''); return; }
  if (t.dataset.bkMonth != null) { P.bkMonth = t.dataset.bkMonth === '0' ? 0 : (P.bkMonth || 0) + Number(t.dataset.bkMonth); render(); return; }
  if (t.dataset.bkcGo) { const el = app.querySelector(`[data-ap="${CSS.escape(t.dataset.bkcGo)}"]`); if (el) { const past = el.closest('details'); if (past) past.open = true; el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); } return; }
  if (t.dataset.apSet) { setApptStatus(t.dataset.apId, t.dataset.apSet); return; }
  if (t.dataset.apGhl) {
    t.disabled = true; t.textContent = 'Sending…';
    api(`/api/portal/appointments/${encodeURIComponent(t.dataset.apGhl)}/ghl`, { method: 'POST' }).catch(() => null).then(async () => { await loadBookings(); render(); });
    return;
  }
  if (t.dataset.seeLead) { P.archivedView = false; P.tab = 'leads'; P.q = t.dataset.seeLead; P.status = ''; P.piece = ''; P.video = ''; P.day = ''; P.tag = ''; P.budget = ''; if (await loadLeads()) render(); return; }
  if (t.dataset.form !== undefined) { P.form = t.dataset.form; render(); }
  if (t.dataset.piece !== undefined) { P.piece = t.dataset.piece; if (await loadLeads()) render(); }
  if (t.dataset.budget !== undefined && t.classList.contains('chip')) { P.budget = t.dataset.budget; if (await loadLeads()) render(); }
  if (t.dataset.ftag !== undefined) { P.tag = t.dataset.ftag; if (await loadLeads()) render(); }
  if (t.dataset.video !== undefined) { P.video = t.dataset.video; if (await loadLeads()) render(); }
  if (t.dataset.status !== undefined) { P.status = t.dataset.status; P.archivedView = false; if (await loadLeads()) render(); }
  if (t.dataset.range) { P.range = t.dataset.range; P.shift = 0; if (await loadLeads()) render(); }
  if (t.dataset.shift) { P.shift = Math.max(0, P.shift + Number(t.dataset.shift)); if (await loadLeads()) render(); }
  if (t.dataset.day) { P.day = P.day === t.dataset.day ? '' : t.dataset.day; if (await loadLeads()) render(); }
  if (t.dataset.act === 'all-days') { P.day = ''; if (await loadLeads()) render(); }
  if (t.dataset.act === 'fill-pricing') {
    for (const el of app.querySelectorAll('[data-price]')) {
      if (el.value !== '') continue;
      const v = el.dataset.price.split('.').reduce((o, k) => (o == null ? undefined : o[k]), SUGGESTED_PRICING);
      if (typeof v === 'number') el.value = v;
    }
    const dOn = app.querySelector('[data-dia-on]'); if (dOn) dOn.checked = true;
    for (const sel of ['[data-miss-on]', '[data-w-on]']) { const c = app.querySelector(sel); if (c) c.checked = true; }
    const at = (path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), SUGGESTED_PRICING);
    for (const el of app.querySelectorAll('[data-pstr]')) if (el.value === '' && typeof at(el.dataset.pstr) === 'string') el.value = at(el.dataset.pstr);
    for (const el of app.querySelectorAll('[data-plist]')) if (el.value === '' && Array.isArray(at(el.dataset.plist))) el.value = at(el.dataset.plist).join(', ');
    for (const el of app.querySelectorAll('[data-pbool]')) if (!el.checked && at(el.dataset.pbool) === true) el.checked = true;
    renderPriceExamples();
    const note = app.querySelector('.psaved'); if (note) note.textContent = 'Suggested prices filled in, not saved yet.';
  }
  if (t.dataset.act === 'save-pricing') {
    const note = app.querySelector('.psaved');
    try { const r = await api('/api/portal/pricing', { method: 'PUT', body: JSON.stringify({ pricing: readPricing() }), json: true }); P.me.pricing = r.pricing; if (note) note.textContent = r.pricing.autoSend && !r.pricing.replyTo ? 'Saved. Add the reply address to start the automatic first message.' : 'Saved'; }
    catch (err) { if (note) note.textContent = err.message || 'Could not save.'; }
  }
  if (t.dataset.see) { P.tab = 'leads'; P.form = t.dataset.see; render(); }
  if (t.dataset.act === 'more' || t.dataset.act === 'retry-leads') { if (await loadLeads(t.dataset.act === 'more')) render(); }
  if (t.dataset.act === 'signout') {
    if (!(await confirmLeaveChatbot())) return;
    if (!(await JLUI.confirm('Sign out on this device? You can come back with your portal link.'))) return;
    try { await api('/api/portal/logout', { method: 'POST' }); } catch {}
    ended('Signed out', 'Open your portal link again to come back.');
  }
  if (t.dataset.act === 'exit') {
    if (!(await confirmLeaveChatbot())) return;
    try { await api('/api/portal/exit', { method: 'POST' }); } catch {}
    ended('Admin view closed', 'You can close this tab.');
  }
  if (t.dataset.zoom !== undefined) zoom(t.src, t.dataset.caption);
});


// Izbori kupca kao mirna tabela specifikacija (Ognjen 24.11.2026: pilule su bile "previše nagurane").
// Natpis sitno iznad, vrijednost ispod; zubi bez sirovih oznaka (T3 T4...), one su u title; dug tekst ide u širu ćeliju.
function specSheet(details) {
  if (!details?.length) return '';
  const cells = details.map((d) => {
    const label = String(d.label).replace(/\s*\((optional|required)\)\s*/gi, ' ').replace(/\?\s*$/, '').trim();
    let value = String(d.value);
    let sub = '';
    let title = '';
    const teeth = value.match(/^(.*?)\s*\((\d+ teeth?)\)\s*:\s*([TB]\d.*)$/);
    if (teeth) { value = teeth[1]; sub = teeth[2]; title = teeth[3]; }
    const wide = value.length > 30 || label.length > 26;
    return `<div class="spec${wide ? ' wide' : ''}"${title ? ` title="${esc(title)}"` : ''}><dt>${esc(label)}</dt><dd>${esc(value)}${sub ? ` <small>${esc(sub)}</small>` : ''}</dd></div>`;
  }).join('');
  return `<dl class="specs">${cells}</dl>`;
}

// ---------- Grad po pozivnom broju, tagovi, statistika i obavještenja (District 24.11.2026) ----------
const PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6.1-6.5-11A6.5 6.5 0 0 1 18.5 10c0 4.9-6.5 11-6.5 11z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="10" r="2.3" fill="currentColor"/></svg>';
// +1 broj: grad i država po pozivnom broju (480 = Phoenix East Valley, AZ). To je mjesto broja, ne nužno gdje kupac živi.
function areaHint(phone) {
  const a = areaOf(phone);
  return a ? `<span class="area-hint" title="Area code ${esc(a.code)} · ${esc(a.region)}. Where the number is from, not always where the customer lives.">${PIN}${esc(a.label)}</span>` : '';
}
// Zaglavlje kartice leada (30.11.2026): Ognjen izabrao raspored "two rows" (gore ime, status i brze radnje, ispod Contact / Location / Consent).
const lhI = (d) => `<svg class="lh-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const LHI = {
  mail: lhI('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7.5l8.5 6 8.5-6"/>'),
  phone: lhI('<path d="M21 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8.1 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
  sms: lhI('<path d="M20.5 15.5a2 2 0 0 1-2 2H8l-4.5 3.5V6.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z"/>'),
  smsOff: lhI('<path d="M20.5 15.5a2 2 0 0 1-2 2H8l-4.5 3.5V6.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z"/><path d="M4 4l16 16"/>'),
  pin: lhI('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.4"/>'),
  clock: lhI('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
};
function leadHead(l, sel) {
  const v = 'h3-two-rows';
  const tel = l.phone.replace(/[^\d+]/g, '');
  const smsOk = l.sms?.ok !== false;
  const nm = esc(l.name);
  const initials = (String(l.name).match(/[\p{L}\p{N}]+/gu) || ['?']).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const ref = l.ref ? `<span class="lead-ref" title="Lead ID: search it here or in GoHighLevel">${esc(l.ref)}${copyBtn(l.ref, 'lead ID')}</span>` : '';
  const pills = `${l.source === 'calculator' ? '<span class="pill" title="Made in the Calculator tab, with the customer in the store">In store</span>' : ''}${l.quoteSend?.toApprove ? `<button type="button" class="pill to-approve" data-act="approve-open" data-qk="${esc(l.id)}|p">To approve</button>` : ''}`;
  const date = esc(stz(l.created_at, { dateStyle: 'medium', timeStyle: 'short' }));
  const form = esc(l.form);
  const sep = '<i class="lh-sep" aria-hidden="true">·</i>';
  const a = areaOf(l.phone);
  const loc = a ? `<span class="lh-c lh-loc" title="Area code ${esc(a.code)} · ${esc(a.region)}. Where the number is from, not always where the customer lives.">${LHI.pin}<span>${esc(a.label)}</span></span>` : '';
  const consent = !l.sms ? '' : l.sms.ok
    ? `<span class="lh-c lh-consent ok">${LHI.sms}<span>${l.sms.mkt ? 'Texts OK · offers too' : 'Texts about the request only'}</span></span>`
    : `<span class="lh-c lh-consent no">${LHI.smsOff}<span>No texts, email only</span></span>`;
  const act = (href, label, ic) => `<a class="lh-act" href="${esc(href)}" title="${label}" aria-label="${label} ${nm}">${ic}</a>`;
  const acts = `${act(`mailto:${l.email}`, 'Email', LHI.mail)}${act(`tel:${tel}`, 'Call', LHI.phone)}${smsOk ? act(`sms:${tel}`, 'Text', LHI.sms) : ''}`;
  const emailChip = `<span class="lh-c lh-email"><a class="lh-cl" href="mailto:${esc(l.email)}">${LHI.mail}<span>${esc(l.email)}</span></a>${copyBtn(l.email, 'email', l.id, 'email')}</span>`;
  const phoneChip = `<span class="lh-c lh-phone"><a class="lh-cl" href="tel:${esc(tel)}">${LHI.phone}<span>${esc(l.phone)}</span></a>${copyBtn(l.phone, 'phone number', l.id, 'phone')}</span>`;
  const reply = replyLine(l);
  const body = `<div class="lh-top"><div class="lh-who"><h2 class="lh-name">${nm}</h2>${ref}${pills}</div><div class="lh-side">${sel}<span class="lh-acts">${acts}</span></div></div>
      <p class="lh-when">${LHI.clock}<span>${date}</span>${sep}<span>${form}</span></p>
      <dl class="lh-grid"><div><dt>Contact</dt><dd>${emailChip}${phoneChip}</dd></div>${loc ? `<div><dt>Location</dt><dd>${loc}</dd></div>` : ''}${consent ? `<div><dt>Consent</dt><dd>${consent}</dd></div>` : ''}</dl>`;
  return `<header class="lh ${v}">${body}${reply}</header>`;
}
// A2P (25.11.2026): da li je kupac na formi pristao na SMS. Stari leadovi nemaju zapis pa nema ni oznake.
function smsHint(sms) {
  if (!sms) return '';
  return sms.ok
    ? `<span class="sms-hint ok">${sms.mkt ? 'Texts OK · offers too' : 'Texts about the request only'}</span>`
    : '<span class="sms-hint no">No texts · email or call</span>';
}
// Natpis budžeta po vrijednosti odgovora (iz formi zlatara).
function budgetLabelOf(v) {
  for (const sp of Object.values(P.me?.formSpecs || {})) { const o = (sp.budget || []).find((x) => x.value === v); if (o) return o.label; }
  return v;
}
// "$1,000 - $1,500" -> "$1k–1.5k", "$20,000+" -> "$20k+", "Under $1,500" -> "Under $1.5k" (čipovi filtera u jednom redu).
function shortBudget(label) {
  const k = (n) => { const v = parseFloat(String(n).replace(/,/g, '')); return v >= 1000 ? `${+(v / 1000).toFixed(1)}k` : String(v); };
  const nums = [...String(label).matchAll(/\d[\d,.]*/g)].map((m) => m[0]);
  if (!nums.length) return label;
  if (/\+|over|above/i.test(label)) return `$${k(nums[0])}+`;
  if (/under|up to|below/i.test(label)) return `Under $${k(nums[0])}`;
  return nums.length > 1 ? `$${k(nums[0])}–${k(nums[1])}` : `$${k(nums[0])}`;
}
const TAG_PRESETS = ['Friend', 'Family', 'In-store', 'Returning customer', 'Referral', 'VIP'];
function tagsRow(l) {
  const on = l.tags || [];
  const ro = readOnly();
  const chips = on.map((t) => `<span class="ltag">${esc(t)}${ro ? '' : `<button type="button" class="ltag-x" data-ltag-del="${esc(t)}" data-ltag-lead="${esc(l.id)}" aria-label="Remove tag ${esc(t)}" title="Remove">&times;</button>`}</span>`).join('');
  if (ro) return on.length ? `<div class="ltags" data-ltags="${esc(l.id)}"><span class="ltags-l">Tags</span>${chips}</div>` : '';
  const pool = [...new Set([...TAG_PRESETS, ...Object.keys(P.tagCounts || {})])].filter((t) => !on.includes(t));
  const menu = on.length < 8 ? `<details class="ltag-add"><summary>+ Add tag</summary><div class="ltag-menu" role="group" aria-label="Add a tag">${pool.map((t) => `<button type="button" class="chip" data-ltag-add="${esc(t)}" data-ltag-lead="${esc(l.id)}">${esc(t)}</button>`).join('')}<input class="in ltag-in" type="text" maxlength="24" placeholder="Your own tag, then Enter" data-ltag-new="${esc(l.id)}" aria-label="New tag" /></div></details>` : '';
  return `<div class="ltags" data-ltags="${esc(l.id)}"><span class="ltags-l">Tags</span>${chips}${menu}</div>`;
}
async function saveTags(id, tags) {
  const l = P.leads.find((x) => x.id === id);
  if (!l) return;
  const before = l.tags || [];
  l.tags = tags;
  const row = app.querySelector(`[data-ltags="${CSS.escape(id)}"]`);
  if (row) row.outerHTML = tagsRow(l);
  try {
    const r = await api(`/api/portal/leads/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ tags }), json: true });
    l.tags = r.tags || tags;
    for (const t of before) if (!l.tags.includes(t)) P.tagCounts[t] = Math.max(0, (P.tagCounts[t] || 1) - 1);
    for (const t of l.tags) if (!before.includes(t)) P.tagCounts[t] = (P.tagCounts[t] || 0) + 1;
    for (const [t, n] of Object.entries(P.tagCounts)) if (!n) delete P.tagCounts[t];
    leadStore.update(id, { tags: l.tags }, P.counts);
    if (P.stats) P.stats = null;
  } catch (err) {
    l.tags = before;
    JLUI.alert(err.message);
  }
  const fresh = app.querySelector(`[data-ltags="${CSS.escape(id)}"]`);
  if (fresh) fresh.outerHTML = tagsRow(l);
}

// Arhiviranje leada (Ognjen 24.11.2026): prozor pokazuje KOJI lead se arhivira i traži da se upiše CONFIRM.
// Arhivirani lead nestaje iz liste, brojeva, statistike i obavještenja; ništa se ne briše, vraća se iz filtera Archived.
function archiveDialog(l) {
  return new Promise((resolve) => {
    const previous = document.activeElement;
    const el = document.createElement('dialog');
    el.className = 'jl-dialog arch-dialog';
    const last = l.renders?.[l.renders.length - 1];
    const piece = (l.details || []).find((d) => /^piece$/i.test(d.label))?.value || '';
    el.innerHTML = `<form method="dialog"><h2>Archive this lead?</h2>
      <div class="arch-lead">${last ? `<img src="${esc(last.url)}" alt="" width="72" height="72" />` : '<span class="arch-noimg" aria-hidden="true"></span>'}
        <div><b>${esc(l.name)}</b><span>${esc([piece, stz(l.created_at, { dateStyle: 'medium' }, 'toLocaleDateString')].filter(Boolean).join(' · '))}</span><span>${esc(l.email)}</span><span>${esc(l.phone || '')}</span></div></div>
      <p>It leaves your leads, counts, stats and notifications. Nothing is deleted, and you can bring it back from the Archived filter.</p>
      <label class="arch-type"><span>Type <b>CONFIRM</b> to archive ${esc(l.name)}</span><input class="jl-input" name="word" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="CONFIRM" /></label>
      <div class="jl-actions"><button class="jl-button" value="cancel" formnovalidate>Cancel</button><button class="jl-button primary arch-go" value="ok" disabled>Archive lead</button></div></form>`;
    const input = el.querySelector('[name="word"]');
    const go = el.querySelector('.arch-go');
    const typed = () => input.value.trim().toLowerCase() === 'confirm';
    input.addEventListener('input', () => { go.disabled = !typed(); });
    let result = false;
    el.querySelector('form').addEventListener('submit', (e) => {
      if (e.submitter?.value !== 'ok') return;
      if (!typed()) { e.preventDefault(); input.focus(); return; }
      result = true;
    });
    el.addEventListener('close', () => { el.remove(); previous?.focus?.({ preventScroll: true }); resolve(result); }, { once: true });
    document.body.appendChild(el);
    el.showModal();
    input.focus();
  });
}
async function archiveLead(id) {
  const l = P.leads.find((x) => x.id === id);
  if (!l || readOnly()) return;
  if (await archiveDialog(l)) setArchived(id, true);
}
async function setArchived(id, archived, status = null) {
  try {
    await api(`/api/portal/leads/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ archived, ...(status ? { status } : {}) }), json: true });
    leadStore.clear();
    P.stats = null;
    if (!archived && P.archivedCount <= 1) P.archivedView = false;
    if (await loadLeads()) render();
    try { P.me = await api(`/api/portal/me${P.obQuery || ''}`); render(); } catch {}
  } catch (err) { JLUI.alert(err.message); }
}

// Stats: svi upiti zlatara jednom (bez slika), periodi i zbirovi se računaju ovdje.
const PERIODS = [['month', 'This month'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['year', 'This year'], ['all', 'All time']];
async function loadStats() {
  try { P.stats = await api('/api/portal/stats'); P.statsError = ''; } catch (e) { P.statsError = e.message || 'Could not load stats.'; }
  if (P.tab === 'stats') render();
}
function periodStart(k) {
  const now = new Date();
  if (k === 'month') return new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  if (k === 'year') return new Date(now.getFullYear(), 0, 1).getTime();
  if (k === 'all') return 0;
  return Date.now() - Number(k) * 864e5;
}
const pieceName = (t) => ({ grillz: 'Grillz', pendant: 'Pendants', ring: 'Rings', chain: 'Chains', bracelet: 'Bracelets', earrings: 'Earrings', watch: 'Watches' }[t] || (t ? t[0].toUpperCase() + t.slice(1) : 'Other'));
const OPEN = ['new', 'contacted', 'quoted'];
function sumOf(list, f) { return list.reduce((n, x) => n + (f(x) || 0), 0); }
function statsView() {
  if (!P.stats) return P.statsError ? `<p class="empty" role="alert">${esc(P.statsError)} <button class="btn" data-act="stats-retry">Try again</button></p>` : '<div class="st-skel" role="status" aria-label="Loading stats"><i></i><i></i><i></i><i></i><i></i><i></i></div>';
  const from = periodStart(P.statsPeriod);
  const all = P.stats.leads.filter((l) => l.at >= from);
  const label = PERIODS.find(([k]) => k === P.statsPeriod)?.[1] || '';
  const periods = `<div class="chips st-periods" role="group" aria-label="Period">${PERIODS.map(([k, t]) => `<button type="button" class="chip ${P.statsPeriod === k ? 'on' : ''}" data-speriod="${k}" aria-pressed="${P.statsPeriod === k}">${t}</button>`).join('')}</div>`;
  if (!all.length) return `${periods}<p class="empty">No leads ${esc(label.toLowerCase())}.</p>`;
  const by = (st) => all.filter((l) => l.status === st);
  const open = all.filter((l) => OPEN.includes(l.status));
  const won = by('won');
  const lost = by('lost');
  const val = (l) => l.value || 0;
  const priced = all.filter((l) => l.value);
  // Budžeti kupaca: zbir od-do (raspon "20,000+" se broji od donje granice, pa zbir dobija "+").
  let bLow = 0, bHigh = 0, bOpen = false, bN = 0;
  for (const l of all) {
    const b = l.budget ? parseBudget(budgetLabelOf(l.budget)) : null;
    if (!b) continue;
    bN++; bLow += b.low; if (Number.isFinite(b.high)) bHigh += b.high; else { bHigh += b.low; bOpen = true; }
  }
  const decided = won.length + lost.length;
  const winRate = decided ? Math.round((won.length / decided) * 100) : null;
  const tile = (t, v, sub = '', cls = '') => `<div class="st-tile ${cls}"><span>${t}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const tiles = `<div class="st-tiles">
    ${tile('Leads', all.length, `${priced.length} with a price`)}
    ${tile('Pipeline value', money(sumOf(open, val)), `${open.length} open lead${open.length === 1 ? '' : 's'}: New, Contacted, Quoted`, 'is-accent')}
    ${tile('Won revenue', money(sumOf(won, val)), `${won.length} order${won.length === 1 ? '' : 's'}${won.length ? ` · avg ${money(sumOf(won, val) / won.length)}` : ''}`, 'is-good')}
    ${tile('Win rate', winRate == null ? '–' : `${winRate}%`, `${won.length} won · ${lost.length} lost`)}
    ${tile('Customer budgets', bN ? `${money(bLow)} – ${money(bHigh)}${bOpen ? '+' : ''}` : '–', bN ? `${bN} lead${bN === 1 ? '' : 's'} · avg ${money(bLow / bN)} – ${money(bHigh / bN)}${bOpen ? '+' : ''}` : 'No budget answers', 'wide')}
    ${tile('Total quoted', money(sumOf(all, val)), 'Estimated price of every lead, as you left it')}
    ${tile('Lost value', money(sumOf(lost, val)), `${lost.length} lead${lost.length === 1 ? '' : 's'}`)}
  </div>`;
  // Pipeline: koliko je stiglo do svake faze (Won je prošao i Contacted i Quoted).
  const reached = [['new', 'Leads', all], ['contacted', 'Contacted', all.filter((l) => ['contacted', 'quoted', 'won'].includes(l.status))], ['quoted', 'Quoted', all.filter((l) => ['quoted', 'won'].includes(l.status))], ['won', 'Won', won]];
  const funnel = `<section class="st-card"><h3>Pipeline</h3><p class="st-sub">How far your leads got ${esc(label.toLowerCase())}, with the value at each stage.</p><div class="st-funnel">${reached.map(([k, t, list], i) => {
    const pct = Math.round((list.length / all.length) * 100);
    return `<button type="button" class="st-stage s-${k}" data-sstatus="${k === 'new' ? '' : k}"><span class="st-stage-t">${t}</span><span class="st-bar"><i style="width:${Math.max(2, pct)}%"></i></span><b>${list.length}</b><em>${i ? `${pct}%` : ''}</em><strong>${money(sumOf(list, val))}</strong></button>`;
  }).join('')}</div><div class="st-now">${STATUSES.map(([k, t]) => `<span class="pill s-${k}">${t} <b>${by(k).length}</b> · ${money(sumOf(by(k), val))}</span>`).join('')}</div></section>`;
  // Prilike: najvrjedniji otvoreni upiti.
  const opp = [...open].filter((l) => l.value).sort((a, b) => b.value - a.value).slice(0, 8);
  const opps = `<section class="st-card"><h3>Top opportunities</h3><p class="st-sub">Open leads with the highest quote. Follow these up first.</p>${opp.length ? `<ol class="st-opps">${opp.map((l) => `<li><button type="button" data-see-lead="${esc(l.email)}"><span class="st-opp-n">${esc(l.name)}</span><span class="st-opp-m">${esc(pieceName(l.type))}${l.budget ? ` · budget ${esc(budgetLabelOf(l.budget))}` : ''} · ${esc(day(l.at))}</span><span class="pill s-${esc(l.status)}">${esc((STATUSES.find(([v]) => v === l.status) || [, l.status])[1])}</span><b>${money(l.value)}</b></button></li>`).join('')}</ol>` : '<p class="faint">No open leads with a price.</p>'}</section>`;
  // Po komadu.
  const types = [...new Set(all.map((l) => l.type))];
  const rows = types.map((t) => { const L = all.filter((l) => l.type === t); return { t, n: L.length, open: sumOf(L.filter((l) => OPEN.includes(l.status)), val), won: sumOf(L.filter((l) => l.status === 'won'), val), wonN: L.filter((l) => l.status === 'won').length }; }).sort((a, b) => b.n - a.n);
  const pieces = `<section class="st-card"><h3>By piece</h3><table class="st-table"><thead><tr><th>Piece</th><th>Leads</th><th>Pipeline</th><th>Won</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${esc(pieceName(r.t))}</td><td>${r.n}</td><td>${money(r.open)}</td><td>${money(r.won)}${r.wonN ? ` <small>(${r.wonN})</small>` : ''}</td></tr>`).join('')}</tbody></table></section>`;
  // Upiti po sedmici (zadnjih 12 sedmica, bez obzira na period).
  const mon = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
  const w0 = mon(Date.now());
  const weeks = Array.from({ length: 12 }, (_, i) => w0 - (11 - i) * 7 * 864e5);
  const wc = weeks.map((w) => P.stats.leads.filter((l) => l.at >= w && l.at < w + 7 * 864e5));
  const wmax = Math.max(1, ...wc.map((x) => x.length));
  const trend = `<section class="st-card"><h3>Leads per week</h3><p class="st-sub">Last 12 weeks, with the quoted value of each week.</p><div class="st-weeks">${wc.map((L, i) => `<div class="st-week" title="Week of ${esc(new Date(weeks[i]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }))}: ${L.length} lead${L.length === 1 ? '' : 's'}, ${money(sumOf(L, val))}"><b>${L.length || ''}</b><i style="height:${Math.round((L.length / wmax) * 100)}%"></i><span>${esc(new Date(weeks[i]).toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' }))}</span></div>`).join('')}</div></section>`;
  // Odziv kupaca i brzina.
  const viewed = all.filter((l) => l.views > 0).length;
  const clicked = all.filter((l) => l.actions > 0).length;
  const replied = all.filter((l) => l.replyAt);
  const mins2 = replied.map((l) => (l.replyAt - l.at) / 60000).sort((a, b) => a - b);
  const med = mins2.length ? mins2[Math.floor((mins2.length - 1) / 2)] : null;
  const engage = `<section class="st-card"><h3>Customer response</h3><ul class="st-list">
    <li><span>Opened their page</span><b>${viewed} of ${all.length}</b><em>${Math.round((viewed / all.length) * 100)}%</em></li>
    <li><span>Pressed Deposit or Appointment</span><b>${clicked}</b><em>${Math.round((clicked / all.length) * 100)}%</em></li>
    <li><span>Answered by you</span><b>${replied.length} of ${all.length}</b><em>${med == null ? '' : `median ${mins(med)}`}</em></li>
  </ul></section>`;
  const tagStats = Object.entries(all.reduce((m, l) => { for (const t of l.tags || []) (m[t] ||= []).push(l); return m; }, {})).sort((a, b) => b[1].length - a[1].length);
  const tags = tagStats.length ? `<section class="st-card"><h3>By tag</h3><ul class="st-list">${tagStats.map(([t, L]) => `<li><button type="button" class="st-tag" data-ftag-go="${esc(t)}">${esc(t)}</button><b>${L.length}</b><em>${money(sumOf(L, val))}</em></li>`).join('')}</ul></section>` : '';
  const note = priced.length < all.length ? `<p class="note st-note">${all.length - priced.length} lead${all.length - priced.length === 1 ? ' has' : 's have'} no price yet (missing prices in your Pricing tab), so ${all.length - priced.length === 1 ? 'it is' : 'they are'} not in the money totals.</p>` : '';
  return `${periods}${tiles}<div class="st-grid">${funnel}${opps}${trend}${pieces}${engage}${tags}</div>${note}`;
}

// Notifications: novi upiti, otvorena stranica, Deposit/Appointment, automatske poruke i greške slanja (30 dana).
async function loadNotif() {
  try { P.notif = await api('/api/portal/notifications'); } catch { P.notif = P.notif || null; }
  floatNotif();
}
// Plutajuća obavještenja desno (District 27.11.2026: "floating here until marked as read or X-ed out", dok ne dođu prave
// push notifikacije). Nova (poslije zadnjeg "read") i neodbačena, najnovija gore, najviše 4 + broj ostalih.
function floatNotif() {
  let box = document.getElementById('nt-float');
  if (!box) { box = document.createElement('aside'); box.id = 'nt-float'; box.className = 'nt-float'; box.setAttribute('aria-label', 'New notifications'); document.body.appendChild(box); }
  const n = P.notif;
  const gone = new Set([...(n?.dismissed || []), ...(P.ntGone || [])].map(String));
  const list = (n?.items || []).filter((x) => x.at > (n.seenAt || 0) && !gone.has(String(x.id)));
  if (!list.length || P.tab === 'notifications' || P.tab === 'workflows' || P.tab === 'calculator') { box.innerHTML = ''; box.dataset.sig = ''; box.hidden = true; return; }
  box.hidden = false;
  const max = window.matchMedia('(max-width: 640px)').matches ? 2 : 4;
  // Treptanje (30.11.2026): kutija se crtala iznova na svako osvježavanje i animacija ulaska se ponavljala.
  // Sada: ista sadržina = ne dira se DOM; animaciju ulaska dobija samo obavještenje koje se prvi put pojavljuje.
  const shown = (P.ntShown ||= new Set());
  const html = list.slice(0, max).map((x) => {
    const g = ntGroupOf(x.type, x);
    const [, text] = NT[x.type] || ['view', (y) => esc(y.name)];
    const fresh = !shown.has(String(x.id));
    return `<div class="ntf${fresh ? ' is-in' : ''}" style="--ntc:${ntColor(g)}" role="status"><button type="button" class="ntf-body" ${x.type === 'metal_move' ? 'data-ntf-tab="metals"' : `data-ntf-lead="${esc(x.email)}"`} data-ntf-id="${esc(String(x.id))}"><small>${esc(ntLabel(g))} · ${esc(when(x.at))}</small><span>${text(x)}</span></button><button type="button" class="ntf-x" data-ntf-x="${esc(String(x.id))}" aria-label="Dismiss">&times;</button></div>`;
  }).join('') + `<div class="ntf-foot">${list.length > max ? `<button type="button" data-ntf-all>+${list.length - max} more</button>` : '<span></span>'}<button type="button" data-ntf-read>Mark all as read</button></div>`;
  const sig = html.replace(/ is-in/g, '');
  if (box.dataset.sig === sig) return;
  box.dataset.sig = sig;
  box.innerHTML = html;
  list.slice(0, max).forEach((x) => shown.add(String(x.id)));
}
async function ntDismiss(ids) {
  P.ntGone = [...new Set([...(P.ntGone || []), ...ids.map(String)])];
  floatNotif();
  if (readOnly()) return;
  try { const r = await api('/api/portal/notifications/dismiss', { method: 'POST', body: JSON.stringify({ ids }), json: true }); if (P.notif) P.notif.dismissed = r.dismissed || P.notif.dismissed; } catch {}
}
document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-ntf-x], [data-ntf-id], [data-ntf-all], [data-ntf-read]');
  if (!t || !t.closest('#nt-float')) return;
  if (t.dataset.ntfX) { ntDismiss([t.dataset.ntfX]); return; }
  if (t.dataset.ntfRead != null) {
    if (P.notif) { P.notif.seenAt = Date.now(); P.notif.unseen = 0; }
    floatNotif();
    const nav = app.querySelector('nav.tabs');
    if (nav) nav.outerHTML = portalTabs();
    if (!readOnly()) api('/api/portal/notifications/seen', { method: 'POST' }).catch(() => {});
    return;
  }
  if (t.dataset.ntfAll != null) { P.tab = 'notifications'; safe(() => localStorage.setItem('jl_tab', 'notifications')); openNotif(); return; }
  ntDismiss([t.dataset.ntfId]);
  if (t.dataset.ntfTab) { P.tab = t.dataset.ntfTab; render(); return; }
  const tabBtn = document.createElement('button');
  tabBtn.dataset.seeLead = t.dataset.ntfLead;
  tabBtn.hidden = true;
  app.appendChild(tabBtn);
  tabBtn.click();
  tabBtn.remove();
});
async function pollNotif() {
  const before = P.notif?.unseen || 0;
  const top = P.notif?.items?.[0]?.id || 0;
  const attn = P.notif?.attention || 0;
  await loadNotif();
  if ((P.notif?.unseen || 0) === before && (P.notif?.items?.[0]?.id || 0) === top && (P.notif?.attention || 0) === attn) return;
  const nav = app.querySelector('nav.tabs');
  if (nav) nav.outerHTML = portalTabs();
  if (P.tab === 'notifications') render();
}
async function openNotif() {
  await loadNotif();
  // Ono što je bilo novo kad je tab otvoren ostaje označeno dok je zlatar tu.
  P.notifShownSeen = P.notif?.seenAt || 0;
  render();
  if (!P.notif?.unseen || readOnly()) return;
  try { const r = await api('/api/portal/notifications/seen', { method: 'POST' }); if (P.notif) { P.notif.unseen = 0; P.notif.seenAt = r.seenAt || Date.now(); } } catch {}
}
const NT = {
  created: ['new', (x) => `New lead: <b>${esc(x.name)}</b>${x.piece ? ` · ${esc(pieceName(x.piece))}` : ''}`],
  page_view: ['view', (x) => `<b>${esc(x.name)}</b> opened their page`],
  refresh_requested: ['hot', (x) => `<b>${esc(x.name)}</b> asked for a refreshed quote (their offer expired)`],
  metal_move: ['hot', (x) => `<b>${esc(({ gold: 'Gold', silver: 'Silver', platinum: 'Platinum' })[x.meta.metal] || x.meta.metal)}</b> moved <b style="color:${x.meta.pct >= 0 ? 'var(--ok)' : 'var(--bad)'}">${x.meta.pct > 0 ? '+' : ''}${x.meta.pct}%</b> · $${Number(x.meta.from).toLocaleString('en-US', { maximumFractionDigits: 2 })} to $${Number(x.meta.to).toLocaleString('en-US', { maximumFractionDigits: 2 })} per oz`],
  chat_question: ['hot', (x) => `<b>${esc(x.name)}</b> asked the page assistant something only you can answer${x.meta?.q ? `: "${esc(x.meta.q)}"` : ''}`],
  page_action: ['hot', (x) => `<b>${esc(x.name)}</b> ${x.meta.action === 'appointment' ? 'asked for an appointment' : 'wants to reserve with a deposit'}${x.meta.option === 'fit' ? ' · Option 2' : x.meta.option === 'picked' ? ' · Option 1' : ''}`],
  quote_awaiting: ['hot', (x) => `<b>${esc(x.name)}</b>'s quote is ready and waits for your OK. Open the lead and tap Approve &amp; send.`],
  quote_reminder: ['warn', (x) => `<b>${esc(x.name)}</b> has been waiting 2 hours for their quote. Approve &amp; send it.`],
  msg_failed: ['warn', (x) => `${esc(x.meta.what || 'Message')} to <b>${esc(x.name)}</b> ${esc(x.meta.verb || 'was not delivered')}${x.meta.why ? `: ${esc(x.meta.why)}` : ''}. Open Workflows to see what to do.`],
  quote_text_failed: ['warn', (x) => `The quote text to <b>${esc(x.name)}</b> was <b>not delivered</b> by the carrier. Call them or check your Quo A2P registration.`],
  auto_sent: ['mail', (x) => `First message emailed to <b>${esc(x.name)}</b> automatically`],
  appointment_booked: ['hot', (x) => `<b>${esc(x.name)}</b> ${x.meta.moved ? 'moved their' : 'booked an'} ${x.meta.kind === 'online' ? 'online consultation' : 'studio visit'}${x.meta.start ? ` for ${esc(apptWhen(x.meta.start))}` : ''}`],
  appointment_cancelled: ['warn', (x) => `${x.meta.by === 'store' ? 'You cancelled the appointment with' : 'Appointment cancelled by'} <b>${esc(x.name)}</b>`],
  deposit_paid: ['order', (x) => `<b>${esc(x.name)}</b> paid the deposit${x.meta.amount ? ` · ${money(x.meta.amount)}` : ''}`],
  deposit_returned: ['hot', (x) => `<b>${esc(x.name)}</b> came back from the deposit payment page`],
  fulfillment: ['hot', (x) => `<b>${esc(x.name)}</b> answered the next step: ${x.meta.method === 'visit' ? 'comes to the studio' : x.meta.kit ? 'mail a mold kit' : 'ship it'}`],
  order_created: ['order', (x) => `<b>${esc(x.name)}</b> is now an order`],
  auto_send_failed: ['warn', (x) => `Could not email <b>${esc(x.name)}</b> automatically. Reply to them yourself.`],
  alert_failed: ['warn', (x) => `The new lead email for <b>${esc(x.name)}</b> did not go out`],
  deposit_unpaid: ['hot', (x) => `<b>${esc(x.name)}</b> opened the deposit payment 20 minutes ago and has not paid. A quick personal message now works best.`],
  refresh_ready: ['order', (x) => `Refreshed price unlocked for <b>${esc(x.name)}</b> (metal prices stayed steady). It is held 24 hours on their page.`],
  refresh_moved: ['warn', (x) => `Metal prices moved for <b>${esc(x.name)}</b>'s refreshed quote. Send them the new price.`],
  appointment_unmarked: ['warn', (x) => `The ${x.meta.kind === 'online' ? 'online consultation' : 'studio visit'} with <b>${esc(x.name)}</b>${x.meta.start ? ` (${esc(apptWhen(x.meta.start))})` : ''} is over. Mark it Done or No-show in Bookings.`],
  order_picked: ['order', (x) => `<b>${esc(x.name)}</b> picked up their piece`],
  appointment_status: ['order', (x) => `<b>${esc(x.name)}</b> marked ${x.meta.status === 'noshow' ? 'No-show' : 'Done'} in GoHighLevel`],
};
// Kategorije obavještenja (District 27.11.2026): Leads, Metal movement, termini u radnji, online termini, depoziti,
// svaka svojom bojom (narandžasto metal, plavo leadovi...), i ostala aktivnost (posjete, chatbot, mejlovi).
const NT_GROUPS = [
  ['leads', 'Leads', ['created', 'refresh_requested', 'chat_question', 'quote_awaiting', 'quote_reminder', 'quote_text_failed'], 'var(--c-leads)'],
  ['messages', 'Messages', ['msg_failed'], 'var(--c-msg)'],
  ['metals', 'Metal movement', ['metal_move'], 'var(--c-metals)'],
  ['visit', 'Store appointments', ['appointment_booked', 'appointment_cancelled', 'appointment_unmarked', 'appointment_status'], 'var(--c-visit)'],
  ['online', 'Online appointments', [], 'var(--c-online)'],
  ['deposits', 'Deposits', ['deposit_unpaid', 'deposit_paid', 'deposit_returned', 'fulfillment', 'order_created', 'order_picked'], 'var(--c-deposits)'],
  ['activity', 'Other activity', ['page_view', 'refresh_ready', 'refresh_moved', 'auto_sent', 'auto_send_failed', 'alert_failed'], 'var(--c-activity)'],
];
// Termin ide u svoju grupu po vrsti (u radnji / online); zahtjev sa dugmeta: depozit u Deposits, termin u Store appointments.
function ntGroupOf(type, x) {
  if (type === 'page_action') return x?.meta?.action === 'deposit' ? 'deposits' : 'visit';
  if (/^appointment_/.test(type) && x?.meta?.kind === 'online') return 'online';
  return (NT_GROUPS.find((g) => g[2].includes(type)) || ['activity'])[0];
}
const ntColor = (g) => (NT_GROUPS.find((x) => x[0] === g) || [])[3] || 'var(--c-activity)';
const ntLabel = (g) => (NT_GROUPS.find((x) => x[0] === g) || [])[1] || 'Activity';
function notifView() {
  const n = P.notif;
  if (!n) return '<p class="empty" role="status">Loading notifications…</p>';
  const pr = P.me.pricing || {};
  const mails = (pr.alertEmails || []).length;
  const settings = `<div class="nt-set"><div><b>Email alerts</b><span>${!P.me.mail ? 'Email sending is not set up yet; everything still shows here.' : mails ? `A new lead email goes to ${mails} address${mails === 1 ? '' : 'es'}${pr.autoSend ? ', and the first message goes to the customer automatically' : ''}.` : 'No address yet: add one to get an email for every new lead.'}</span></div><button type="button" class="btn small" data-act="alert-settings">Alert settings</button></div>`;
  if (!n.items.length) return `${settings}<p class="empty">Nothing yet. New leads, customers opening their page and booking requests show up here.</p>`;
  const seen = P.notifShownSeen ?? n.seenAt;
  const count = {}; const fresh = {};
  for (const x of n.items) { const g = ntGroupOf(x.type, x); count[g] = (count[g] || 0) + 1; if (x.at > seen) fresh[g] = (fresh[g] || 0) + 1; }
  const group = P.notifGroup && count[P.notifGroup] ? P.notifGroup : 'all';
  const allNew = n.items.filter((x) => x.at > seen).length;
  const chip = (k, label, c, f) => `<button type="button" class="nt-g ${group === k ? 'on' : ''}" style="--ntc:${k === 'all' ? 'var(--accent)' : ntColor(k)}" data-nt-group="${k}" aria-pressed="${group === k}" ${c ? '' : 'disabled'}>${k === 'all' ? '' : '<i class="nt-dot" aria-hidden="true"></i>'}<span>${label}</span><b>${c || 0}</b>${f ? `<em aria-label="${f} new">${f} new</em>` : ''}</button>`;
  const groups = `<div class="nt-groups" role="group" aria-label="Notification groups">${chip('all', 'All', n.items.length, allNew)}${NT_GROUPS.map(([k, label]) => chip(k, label, count[k], fresh[k])).join('')}</div>`;
  const items = group === 'all' ? n.items : n.items.filter((x) => ntGroupOf(x.type, x) === group);
  let last = '';
  const list = items.map((x) => {
    const [kind, text] = NT[x.type] || ['view', (y) => esc(y.name)];
    const k = dayKey(x.at);
    const head = k !== last ? `<h3 class="day-head"><span>${esc(dayTitle(k))}</span></h3>` : '';
    last = k;
    const g = ntGroupOf(x.type, x);
    return `${head}<button type="button" class="nt nt-${kind} ${x.at > seen ? 'is-new' : ''}" style="--ntc:${ntColor(g)}" ${x.type === 'metal_move' ? 'data-tab="metals"' : `data-see-lead="${esc(x.email)}"`}><i class="nt-ic" aria-hidden="true"></i><span class="nt-t"><small class="nt-cat">${esc(ntLabel(g))}</small>${text(x)}</span><time>${esc(stz(x.at, { hour: 'numeric', minute: '2-digit' }, 'toLocaleTimeString'))}</time>${x.at > seen ? '<em>New</em>' : ''}</button>`;
  }).join('');
  return `${settings}${groups}<div class="nt-list">${list}</div><p class="note">Last 30 days. Tap a notification to open the lead${count.metals ? ' (metal alerts open Metal movement)' : ''}.</p>`;
}

// ---------- Onboarding (vodič za zlatara) ----------
// Zlatar popuni radnju i komade, pa svaki komad redom (stilovi, materijali i budžet, detalji), proizvode iz radnje i napomene.
// Sve se čuva samo; Send šalje adminu. Korak je ključ ('store', 'p:<uid>:materials'...), ne redni broj.
const OB_PIECE_STEPS = [['styles', 'Styles'], ['materials', 'Materials & budget'], ['details', 'Details']];
function obSteps() {
  const out = [['store', 'Your store'], ['pieces', 'What you make']];
  for (const pc of OB.d.pieces) for (const [k, l] of OB_PIECE_STEPS) out.push([`p:${pc.uid}:${k}`, l]);
  out.push(['products', 'Shop products'], ['extras', 'Notes for our team'], ['send', 'Review & send']);
  return out;
}
const obIdx = () => Math.max(0, obSteps().findIndex(([k]) => k === OB.step));
// Komad na kojem je zlatar (null van koraka komada).
const obPiece = () => { const m = /^p:([^:]+):/.exec(OB.step); const i = m ? OB.d.pieces.findIndex((pc) => pc.uid === m[1]) : -1; return i < 0 ? null : { i, pc: OB.d.pieces[i], sub: OB.step.split(':')[2] }; };
const obGo = (key) => { OB.step = obSteps().some(([k]) => k === key) ? key : 'pieces'; };
const ACCENTS = ['#35d0c4', '#d8b46a', '#e7a9a0', '#9b8cff', '#5aa9ff', '#ef6f6f', '#f2f2f2'];
const OB = { fixing: false, d: null, step: 'store', timer: null, saving: false, savedAt: 0, err: '', dirty: false, rev: 0, inflight: null, retry: null, uploads: new Map(), submitting: false, previewBg: null, previewTimer: null, previewSeq: 0, previewStep: -1 };
// Stabilan id za komade i stilove: slika se upiše u pravi stil i kad se u međuvremenu doda ili ukloni neki drugi.
const uid = () => Math.random().toString(36).slice(2, 10);

function obInit() {
  const defs = P.me.onboardingDefaults;
  const d = structuredClone(P.me.onboarding.data || {});
  d.store = { name: P.me.client.name, website: P.me.client.website || '', accent: '#35d0c4', theme: 'dark', ...(d.store || {}) };
  d.pieces = Array.isArray(d.pieces) ? d.pieces : [];
  d.metals = Array.isArray(d.metals) ? d.metals : defs.metals.map((m) => m.value);
  d.stones = Array.isArray(d.stones) ? d.stones : defs.stones.map((s) => s.value);
  d.budgets = Array.isArray(d.budgets) ? d.budgets : [...defs.budgets];
  d.customMetals = Array.isArray(d.customMetals) ? d.customMetals.map((m) => ({ ...m, uid: m.uid || uid(), swatch: /^#[0-9a-f]{6}$/i.test(m.swatch || '') ? m.swatch : '#c0c4c8' })) : [];
  d.customStones = Array.isArray(d.customStones) ? d.customStones.map((m) => ({ ...m, uid: m.uid || uid() })) : [];
  d.customKarats = Array.isArray(d.customKarats) ? d.customKarats : [];
  // Ranije upisani "Other metals" postaju prave opcije, bez gubitka podataka.
  for (const label of String(d.metalsOther || '').split(',').map((x) => x.trim()).filter(Boolean)) {
    const value = `custom-${uid()}`;
    d.customMetals.push({ uid: uid(), value, label: label.slice(0, 40), swatch: '#c0c4c8' }); d.metals.push(value);
  }
  d.metalsOther = '';
  for (const pc of d.pieces) { pc.uid ||= uid(); for (const st of pc.styles || []) st.uid ||= uid(); obPieceDefaults(pc, d); }
  d.products = Array.isArray(d.products) ? d.products : [];
  for (const x of d.products) { x.uid ||= uid(); x.pieces = Array.isArray(x.pieces) ? x.pieces : []; }
  OB.d = d;
  OB.rev = P.me.onboarding.rev || 0;
  // Stariji nacrt pamti redni broj koraka (0 radnja ... 5 slanje).
  let st = d.step;
  if (typeof st === 'number' || /^\d+$/.test(String(st ?? ''))) {
    const k = ['store', 'pieces', 'styles', 'materials', 'extras', 'send'][+st] || 'store';
    st = ['styles', 'materials'].includes(k) ? (d.pieces[0] ? `p:${d.pieces[0].uid}:${k}` : 'pieces') : k;
  }
  OB.step = 'store';
  if (st) obGo(st);
}
// Svaki komad ima svoje metale, karate, kamenje, budžet, specifikacije i pitanja. Početno: zajedničke liste.
function obPieceDefaults(pc, d = OB.d) {
  const defs = P.me.onboardingDefaults;
  pc.styles ||= [];
  pc.metals ||= [...d.metals];
  pc.karats ||= [...defs.karats];
  pc.stones ||= [...d.stones];
  pc.budgets ||= [...d.budgets];
  pc.specs = pc.specs && typeof pc.specs === 'object' && !Array.isArray(pc.specs) ? pc.specs : {};
  pc.questions = Array.isArray(pc.questions) ? pc.questions : [];
  for (const q of pc.questions) q.uid ||= uid();
  pc.customSpecs = pc.customSpecs && typeof pc.customSpecs === 'object' && !Array.isArray(pc.customSpecs) ? pc.customSpecs : {};
  for (const list of Object.values(pc.customSpecs)) for (const c of list) c.uid ||= uid();
  // Required step: stilovi i materijali su podrazumijevano obavezni za kupca, detalji nisu.
  pc.required = { styles: true, materials: true, details: false, ...(pc.required || {}) };
}

const obGet = (path) => path.split('.').reduce((x, k) => x?.[k], OB.d);
function obSet(path, v) {
  const ks = path.split('.');
  const last = ks.pop();
  const t = ks.reduce((x, k) => x[k], OB.d);
  t[last] = v;
}

function obSave(now = false) {
  if (readOnly() || OB.submitting || !OB.d) return; // admin pregled ne mijenja klijentove odgovore
  OB.dirty = true;
  clearTimeout(OB.timer);
  clearTimeout(OB.retry);
  const go = async () => {
    if (OB.submitting || !OB.d) return;
    if (OB.saving) { OB.timer = setTimeout(go, 300); return; }
    OB.saving = true;
    OB.dirty = false;
    obStatus();
    OB.inflight = (async () => {
      try {
        const r = await api(obUrl('/api/portal/onboarding'), { method: 'PUT', body: JSON.stringify({ data: { ...OB.d, step: OB.step }, rev: OB.rev }), json: true });
        OB.rev = r.rev;
        OB.savedAt = Date.now();
        OB.err = '';
      } catch (e) {
        // Drugi uređaj je sačuvao novije odgovore: preuzmi ih umjesto da ih prepišeš.
        if (e.data?.conflict && e.data.data) {
          OB.rev = e.data.rev;
          OB.d = null;
          P.me.onboarding.data = e.data.data;
          P.me.onboarding.rev = e.data.rev;
          renderOnboarding();
          JLUI.alert('Your answers were updated on another device. You now see the latest version.');
          return;
        }
        OB.err = e.message;
        OB.dirty = true;
        OB.retry = setTimeout(() => obSave(true), 5000); // mreža: pokušaj ponovo za 5 s
      } finally {
        OB.saving = false;
        obStatus();
      }
    })();
    await OB.inflight;
  };
  if (now) go(); else OB.timer = setTimeout(go, 700);
}
function obStatus() {
  const el = document.getElementById('ob-status');
  if (!el) return;
  el.className = `ob-status ${OB.err ? 'err' : ''}`;
  el.textContent = OB.err ? `Not saved: ${OB.err}` : OB.saving || OB.dirty ? 'Saving…' : OB.savedAt ? 'All changes saved' : 'Saves automatically';
}
// Zatvaranje taba usred kucanja: pošalji zadnje izmjene.
addEventListener('pagehide', () => {
  if (!OB.d || !OB.dirty || readOnly()) return;
  const body = JSON.stringify({ data: { ...OB.d, step: OB.step }, rev: OB.rev });
  if (body.length > 60_000) return; // keepalive prima najviše 64 KB; ostalo je već sačuvano usput
  try { fetch(obUrl('/api/portal/onboarding'), { method: 'PUT', keepalive: true, credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body }); } catch {}
});
addEventListener('beforeunload', (e) => { if (OB.d && (OB.dirty || OB.saving) && !readOnly()) { e.preventDefault(); e.returnValue = ''; } });

function renderOnboarding() {
  // Late saves and uploads may finish after the client has opened another tab.
  if (P.tab !== 'onboarding' || !P.onboardingFlow || !hasDraftOnboarding()) return;
  if (!OB.d) obInit();
  if (!document.getElementById('ob-editor')) app.innerHTML = '<div id="ob-editor"></div><div class="wrap" id="ob-preview-host"></div>';
  const editor = document.getElementById('ob-editor');
  const restoreImages = JLUI.images(editor);
  const { client, session } = P.me;
  const banner = session.kind === 'view-as' ? `<div class="viewas"><div class="wrap"><span>Admin view</span><span class="grow">Viewing <b>${esc(client.name)}</b>'s onboarding, read-only: nothing you change here is saved.</span><button class="btn warn" data-act="exit">Exit view</button></div></div>` : '';
  // Gornja traka: radnja, komadi, pa svaki izabrani komad kao svoja grupa (stilovi, materijali, detalji), pa ostalo.
  if (!obSteps().some(([k]) => k === OB.step)) obGo(OB.step);
  const groups = [['store', 'Your store'], ['pieces', 'What you make'], ...OB.d.pieces.map((pc) => [`p:${pc.uid}:`, pc.label || 'Piece']), ['products', 'Shop products'], ['extras', 'Notes'], ['send', 'Review & send']];
  const g = groups.findIndex(([k]) => OB.step === k || (k.endsWith(':') && OB.step.startsWith(k)));
  const open = obCan('store') && obCan('pieces');
  const bad = OB.fixing || OB.step === 'send' ? new Set(obProblems().map((x) => x.step.replace(/^(p:[^:]+:).*/, '$1'))) : new Set();
  const steps = groups.map(([k, l], i) => `<button class="ob-dot ${bad.has(k) ? 'bad' : ''} ${k.endsWith(':') ? 'piece' : ''} ${i === g ? 'now' : i < g ? 'done' : ''}" data-ob-go="${esc(k.endsWith(':') ? `${k}styles` : k)}" ${i > g && !open ? 'disabled' : ''}><span>${i + 1}</span>${esc(l)}</button>`).join('');
  editor.innerHTML = `
    ${banner}
    <header class="head"><div class="wrap">
      <div class="client">${client.logo || OB.d.store.logo ? `<img src="${esc(OB.d.store.logo || client.logo)}" alt="" />` : ''}<div><h1 data-store-heading>${esc(OB.d.store.name || client.name)}</h1><small>Store setup</small></div></div>
      <span class="ob-status" id="ob-status"></span>
    </div></header>
    <main class="wrap ob">
      ${portalTabs()}
      <nav class="ob-steps">${steps}</nav>
      <div id="ob-fix"></div>
      <section class="ob-card">${obStepView()}</section>
      <div class="ob-nav">
        ${obIdx() > 0 ? '<button class="btn" data-ob-act="back">Back</button>' : '<span></span>'}
        ${obIdx() < obSteps().length - 1 ? `<button class="btn primary" data-ob-act="next" ${obCan(OB.step) ? '' : 'disabled'}>${obNextLabel()}</button>` : ''}
      </div>
      <p class="note">Everything saves automatically. You can close this page and come back with the same link.</p>
    </main>`;
  restoreImages();
  obLimits(editor);
  if (!document.getElementById('ob-preview-frame')) document.getElementById('ob-preview-host').innerHTML = `
      <section class="ob-preview" aria-label="Live form preview">
        <div class="ob-preview-bar"><div><h2>Your customer form</h2><p>Updates as you make choices. Notes to our team stay private.</p></div><label class="ob-bg"><span>Your website background</span><input type="color" data-preview-bg value="${esc(obPreviewBackground())}" /></label></div>
        <p class="ob-preview-hint">Try a background like your website. This setting only changes this preview.</p>
        <div class="ob-preview-stage" id="ob-preview-stage" style="background:${esc(obPreviewBackground())}"><iframe id="ob-preview-frame" src="/f/onboarding-preview?preview=1&onboarding=${esc(new URLSearchParams(P.obQuery || '').get('onboarding') || '1')}" title="Your live customer form"></iframe></div>
        <p class="ob-err" id="ob-preview-error" role="status"></p>
      </section>`;
  syncPreviewBackground();
  queueOnboardingPreview();
  obStatus();
  obMarkProblems();
}

// Šta još ne valja: zlatar vidi poruku, ide tačno na to polje i ne može poslati dok nije ispravljeno (isto pravilo provjerava i server).
const obProblems = () => (OB.d ? onboardingProblems(OB.d) : []);
function obFix(problem) {
  OB.fixing = true;
  obGo(problem.step);
  obSave(true);
  renderOnboarding();
  const el = problem.field ? document.querySelector(`[data-ob="${problem.field}"]`) : null;
  (el || document.getElementById('ob-fix'))?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  el?.focus({ preventScroll: true });
}
function obMarkProblems() {
  const box = document.getElementById('ob-fix');
  if (!box) return;
  document.querySelectorAll('.ob-invalid').forEach((x) => x.classList.remove('ob-invalid'));
  document.querySelectorAll('.ob-field-err').forEach((x) => x.remove());
  if (!OB.fixing) { box.innerHTML = ''; return; }
  const all = obProblems();
  const here = all.filter((x) => x.step === OB.step);
  for (const x of here) {
    const el = x.field && document.querySelector(`[data-ob="${x.field}"]`);
    if (!el) continue;
    el.classList.add('ob-invalid');
    const note = document.createElement('p');
    note.className = 'ob-field-err';
    note.textContent = x.message;
    (el.closest('.ob-custom') || el).after(note);
  }
  const next = all[0];
  box.innerHTML = `<div class="ob-fix ${here.length ? '' : 'ok'}" role="status"><div><b>${here.length ? esc(here[0].message) : all.length ? 'Fixed here.' : 'Everything is fixed.'}</b>${here.length ? '<small>Fix this to continue sending.</small>' : ''}</div>
    ${here.length ? (all.length > 1 ? `<span class="ob-fix-count">${all.length} left</span>` : '') : `<button class="btn primary" data-ob-act="${next ? 'fix-next' : 'fix-done'}">${next ? `Next fix (${all.length} left)` : 'Back to Review & send'}</button>`}</div>`;
}

// Dugme dalje kaže kuda vodi kad se prelazi na sljedeći komad.
function obNextLabel() {
  const next = obSteps()[obIdx() + 1]?.[0] || '';
  const here = obPiece();
  const m = /^p:([^:]+):styles$/.exec(next);
  if (m && here?.pc.uid !== m[1]) return `Continue to ${esc(OB.d.pieces.find((pc) => pc.uid === m[1])?.label || 'next piece')}`;
  return 'Continue';
}

function obPreviewBackground() {
  return OB.previewBg || (OB.d?.store.theme === 'light' ? '#faf7f2' : '#070b0c');
}
function syncPreviewBackground() {
  const color = obPreviewBackground();
  const stage = document.getElementById('ob-preview-stage');
  if (stage) stage.style.background = color;
  const picker = document.querySelector('[data-preview-bg]');
  if (picker) picker.value = color;
}

function queueOnboardingPreview() {
  clearTimeout(OB.previewTimer);
  const seq = ++OB.previewSeq;
  OB.previewTimer = setTimeout(async () => {
    if (!OB.d) return;
    try {
      const { form } = await api(obUrl('/api/portal/onboarding/preview'), { method: 'POST', body: JSON.stringify({ data: OB.d }), json: true });
      if (seq !== OB.previewSeq || !OB.d) return;
      const jump = {};
      if (OB.previewStep !== OB.step) {
        // Pregled prati komad na kojem je zlatar: njegovi stilovi, materijali ili detalji.
        const types = form.steps.find((s) => s.id === 'type')?.fields.find((f) => f.id === 'type')?.options || [];
        const here = obPiece();
        const k = here ? OB.d.pieces.filter((pc) => String(pc.label || '').trim()).indexOf(here.pc) : 0;
        const type = types[Math.max(0, k)]?.value;
        const target = { styles: (s) => s.id === 'style', materials: (s) => s.id === 'design', details: (s) => s.fields.some((f) => f.showIf?.field === 'type' && f.showIf.in?.includes(type)) }[here?.sub] || ((s) => s.id === 'type');
        const step = form.steps.findIndex(target);
        if (OB.step === 'products') jump.products = true;
        else if (step >= 0) jump.step = step;
        if (type) jump.answers = { type };
        OB.previewStep = OB.step;
      }
      // Prelazak na drugi korak (i komad) nije "mekan": pregled pređe na taj komad.
      document.getElementById('ob-preview-frame')?.contentWindow.postMessage({ type: 'aik:preview', form, admin: false, soft: !jump.answers, ...jump }, location.origin);
      const err = document.getElementById('ob-preview-error'); if (err) err.textContent = '';
    } catch { const err = document.getElementById('ob-preview-error'); if (err) err.textContent = 'Preview could not update. Your answers are still here; keep editing to retry.'; }
  }, 220);
}
addEventListener('message', (e) => {
  const frame = document.getElementById('ob-preview-frame');
  if (!frame || e.origin !== location.origin || e.source !== frame.contentWindow) return;
  if (e.data?.type === 'aik:preview-ready') { OB.previewStep = -1; queueOnboardingPreview(); }
  if (e.data?.type === 'aik:resize' && Number.isFinite(e.data.height) && e.data.height > 0) frame.style.height = `${Math.max(640, Math.ceil(e.data.height) + 2)}px`;
});

// Može dalje: radnja treba ime, a "What you make" bar jedan komad.
function obCan(key) {
  if (key === 'store') return !!String(OB.d.store.name || '').trim();
  if (key === 'pieces') return OB.d.pieces.length > 0;
  return true;
}

const obPick = (path, { label = 'Upload photo', cls = '' } = {}) => {
  const v = obGet(path);
  const owner = path === 'store.logo' ? '' : obGet(path.replace(/\.image$/, ''))?.uid || '';
  const busy = OB.uploads.has(owner || path);
  return `<label class="ob-photo ${cls} ${v ? 'has' : ''} ${busy ? 'jl-uploading' : ''}" title="${v ? 'Change photo or drop a new one' : 'Upload or drop a photo'}">${v ? `<img src="${esc(v)}" alt="" />` : `<span><b>${esc(label)}</b><small>or drag & drop here</small></span>`}<input type="file" class="sr-only" accept="image/jpeg,image/png,image/webp" data-ob-file="${path}" data-uid="${esc(owner)}" ${readOnly() || busy ? 'disabled' : ''} />${busy ? '<span class="jl-upload-progress" role="status"><span class="jl-spinner"></span>Uploading photo…</span>' : ''}</label>`;
};

// Isti limiti kao cleanOnboarding na serveru: polje ne pusti više nego što se čuva, a brojač se vidi dok se kuca.
const OB_LIMITS = [
  [/^store\.name$/, 60], [/^store\.website$/, 200], [/^pieces\.\d+\.label$/, 60], [/\.styles\.\d+\.label$/, 40], [/\.styles\.\d+\.note$/, 300],
  [/\.budgets\.\d+$/, 40], [/\.questions\.\d+\.label$/, 120], [/\.questions\.\d+\.options$/, 600],
  [/^products\.\d+\.name$/, 80], [/^products\.\d+\.price$/, 30], [/^products\.\d+\.url$/, 500], [/^products\.\d+\.description$/, 300],
  [/^notes$/, 2000], [/^questions$/, 2000],
];
const obLimits = (root) => root.querySelectorAll('input[data-ob], textarea[data-ob]').forEach((el) => {
  const max = OB_LIMITS.find(([re]) => re.test(el.dataset.ob))?.[1];
  if (max) el.maxLength = max;
});

// Brzo dodavanje: opcije koje imamo u biblioteci i one koje su dodale ranije radnje (samo natpisi, nikad tuđe fotografije).
function obSuggest(kind, items, taken, attrs = '') {
  const have = new Set(taken.map((x) => String(x ?? '').trim().toLowerCase()));
  const left = (items || []).filter((x) => !have.has(String(x.label ?? x).toLowerCase())).slice(0, 16);
  if (!left.length) return '';
  return `<div class="ob-suggest"><small>Quick add</small>${left.map((x) => `<button class="ob-chip small add" data-ob-suggest="${kind}" data-label="${esc(x.label ?? x)}" data-swatch="${esc(x.swatch || '')}" ${attrs}>+ ${esc(x.label ?? x)}</button>`).join('')}</div>`;
}
// Vlastite opcije zlatara: fotografija (nije obavezna, a kupac je vidi na izboru) i uklanjanje.
const obOwn = (items, base, del) => (items.length ? `<div class="ob-own">${items.map((c, k) => `<div class="ob-own-item">${base ? obPick(`${base}.${k}.image`, { label: 'Photo', cls: 'mini' }) : ''}<span>${esc(c.label ?? c)}</span><button class="link" data-ob-del-own="${esc(del)}" data-k="${k}">Remove</button></div>`).join('')}</div>` : '');

function obAddCustom(kind, i, label, swatch) {
  const d = OB.d;
  const clean = label.trim().slice(0, 40);
  if (!clean) return;
  const pc = d.pieces[i];
  if (kind === 'karats') {
    const existing = [...P.me.onboardingDefaults.karats, ...d.customKarats].find((x) => x.toLowerCase() === clean.toLowerCase());
    if (!existing) d.customKarats.push(clean);
    if (pc && !pc.karats.includes(existing || clean)) pc.karats.push(existing || clean);
    return;
  }
  const listKey = kind === 'metals' ? 'customMetals' : 'customStones';
  const existing = [...P.me.onboardingDefaults[kind], ...d[listKey]].find((x) => x.label.toLowerCase() === clean.toLowerCase());
  const value = existing ? existing.value : `custom-${uid()}`;
  // Nova opcija ide u katalog radnje (vide je i ostali komadi) i odmah je izabrana za ovaj komad.
  if (!existing) { d[listKey].push({ uid: uid(), value, label: clean, image: '', ...(kind === 'metals' ? { swatch: swatch || '#c0c4c8' } : {}) }); d[kind].push(value); }
  if (pc && !pc[kind].includes(value)) pc[kind].push(value);
}
function obAddSpec(i, id, label) {
  const pc = OB.d.pieces[i];
  const sp = P.me.onboardingDefaults.specs[pc.value]?.find((x) => x.id === id);
  const clean = label.trim().slice(0, 40);
  if (!sp || !clean) return;
  const list = (pc.customSpecs[id] ||= []);
  const known = [...sp.options, ...list].find((o) => o.label.toLowerCase() === clean.toLowerCase());
  const value = known ? known.value : `custom-${uid()}`;
  if (!known) { if (list.length >= 12) return JLUI.alert('You can add up to 12 of your own options here.'); list.push({ uid: uid(), value, label: clean, image: '' }); }
  pc.specs[id] = [...new Set([...obSpecPicked(pc, sp), value])];
}

function obStepView() {
  const d = OB.d;
  const defs = P.me.onboardingDefaults;
  const key = OB.step;
  if (key === 'store') {
    return `
      <h2>Welcome! Let's set up your design form.</h2>
      <p class="ob-lead">A few questions about your store and what you make. It takes about 10 minutes, and we turn your answers into the form your customers will use.</p>
      <div class="ob-grid2">
        <label class="ob-f"><span>Store name</span><input class="in" data-ob="store.name" value="${esc(d.store.name)}" placeholder="Northstar Jewelers" /></label>
        <label class="ob-f"><span>Website</span><input class="in" data-ob="store.website" value="${esc(d.store.website)}" placeholder="northstarjewelers.com" /></label>
      </div>
      <div class="ob-f"><span>Logo</span>${obPick('store.logo', { label: 'Upload logo', cls: 'logo' })}<p class="hint ob-logo-hint">PNG with a transparent background looks best. It shows at the top of your form.</p></div>
      <div class="ob-f"><span>Brand color</span><div class="ob-row">${ACCENTS.map((c) => `<button class="ob-swatch ${d.store.accent.toLowerCase() === c ? 'on' : ''}" style="background:${c}" data-ob-accent="${c}" aria-label="${c}"></button>`).join('')}<label class="ob-swatch custom" title="Your own color"><input type="color" aria-label="Your own color" data-ob="store.accent" value="${esc(d.store.accent)}" /></label></div></div>
      <div class="ob-f"><span>Look</span><div class="ob-row">
        ${[['dark', 'Dark', 'Elegant, like a jewelry case'], ['light', 'Light', 'Bright and clean']].map(([v, l, h]) => `<button class="ob-theme ${d.store.theme === v ? 'on' : ''} ${v}" data-ob-theme="${v}"><i style="--a:${esc(d.store.accent)}"></i><b>${l}</b><small>${h}</small></button>`).join('')}
      </div></div>
      <div class="ob-f"><span>Picture style</span><div class="ob-row">
        ${[['dark', 'Studio Dark', 'Pieces on a dark studio backdrop', '/library/ring/solitaire.webp'], ['light', 'Studio Light', 'Pieces on a soft ivory backdrop', '/library-light/ring/solitaire.webp']].map(([v, l, h, src]) => `<button class="ob-theme ob-pics ${(d.store.imageStyle || 'dark') === v ? 'on' : ''}" data-ob-pics="${v}" aria-pressed="${(d.store.imageStyle || 'dark') === v}"><img src="${src}" alt="" /><b>${l}</b><small>${h}</small></button>`).join('')}
      </div><p class="hint">The pictures customers see on every choice in your form.</p></div>`;
  }
  if (key === 'pieces') {
    const on = new Set(d.pieces.map((p) => p.value).filter(Boolean));
    const lib = defs.pieces.map((p) => `<button class="ob-piece ${on.has(p.value) ? 'on' : ''}" data-ob-piece="${p.value}" aria-pressed="${on.has(p.value)}"><img src="${esc(p.image || defs.styles[p.value]?.[0]?.image || '')}" alt="" /><b>${esc(p.label)}</b>${on.has(p.value) ? '<i class="ob-selected" aria-hidden="true">✓</i>' : ''}</button>`).join('');
    const custom = d.pieces.map((p, i) => (p.value ? '' : `<div class="ob-custom">${obPick(`pieces.${i}.image`, { label: 'Photo', cls: 'mini' })}<input class="in" data-ob="pieces.${i}.label" value="${esc(p.label)}" /><button class="btn small" data-ob-del-piece="${i}">Remove</button></div>`)).join('');
    return `
      <h2>What do you make?</h2>
      <p class="ob-lead">Pick everything customers can order from you. Then we go through them one by one: styles, materials and budget, and details for each piece.</p>
      <div class="ob-pieces">${lib}</div>
      ${custom ? `<h3>Your own pieces</h3>${custom}` : ''}
      <button class="btn" data-ob-act="add-piece">+ Add another piece (e.g. Belt buckle)</button>
      ${obSuggest('piece', P.me.onboardingSuggestions?.pieces, d.pieces.map((p) => p.label))}`;
  }
  if (key === 'products') return obProductsView();
  const here = obPiece();
  if (here) return obPieceView(here);
  if (key === 'extras') {
    return `
      <h2>Notes for our team</h2>
      <p class="ob-lead">Optional. Tell our team anything we should keep in mind. These notes will not appear in your customer form.</p>
      ${d.questions ? `<p class="hint">Your earlier question requests are saved for our team: ${esc(d.questions)}</p>` : ''}
      <label class="ob-f"><span>Notes for our team</span><textarea class="in" rows="4" data-ob="notes" placeholder="e.g. We don't do platinum grillz. Our minimum order is $800.">${esc(d.notes || '')}</textarea></label>`;
  }
  const kept = (p) => (p.styles || []).filter((s) => s.keep !== false && s.label);
  const name = (list, v) => list.find((x) => x.value === v)?.label || v;
  const metals = [...defs.metals, ...d.customMetals];
  const stones = [...defs.stones, ...d.customStones];
  const pieceRow = (pc) => {
    const specs = (defs.specs[pc.value] || []).map((sp) => [sp, obSpecPicked(pc, sp)]).filter(([, v]) => v.length).map(([sp, v]) => `${esc(sp.label)} (${v.length})`);
    const qs = pc.questions.filter((q) => q.label.trim()).map((q) => esc(q.label));
    return `<dt>${esc(pc.label)}</dt><dd>
      <b>Styles:</b> ${kept(pc).map((s) => esc(s.label)).join(', ') || '<span class="faint">none, customers describe their idea</span>'}<br />
      <b>Metals:</b> ${esc(pc.metals.map((v) => name(metals, v)).join(', ') || 'not asked')}${pc.metals.some((v) => v !== 'platinum') ? ` · ${esc(pc.karats.join(', ') || 'no karat question')}` : ''}<br />
      <b>Stones:</b> ${esc(pc.stones.map((v) => name(stones, v)).join(', ') || 'not asked')}<br />
      <b>Budgets:</b> ${esc(pc.budgets.filter(Boolean).join(' · ') || 'not asked')}
      ${specs.length || qs.length ? `<br /><b>Details:</b> ${[...specs, ...qs].join(', ')}` : ''}
      <br /><b>Required steps:</b> ${esc(OB_PIECE_STEPS.filter(([k]) => pc.required[k]).map(([, l]) => l).join(', ') || 'none')}</dd>`;
  };
  const prods = d.products.filter((x) => x.name.trim());
  const problems = obProblems();
  return `
    <h2>Review & send</h2>
    <p class="ob-lead">Check everything once. After you send it, we build your form and it appears in this portal.</p>
    <dl class="ob-review">
      <dt>Store</dt><dd>${esc(d.store.name)}${d.store.website ? ` · ${esc(d.store.website)}` : ''} · ${d.store.theme === 'light' ? 'Light' : 'Dark'} look · ${d.store.imageStyle === 'light' ? 'Studio Light' : 'Studio Dark'} pictures <i class="ob-dotc" style="background:${esc(d.store.accent)}"></i></dd>
      ${d.pieces.map(pieceRow).join('')}
      <dt>Shop products</dt><dd>${prods.length ? prods.map((x) => `${esc(x.name)}${x.price ? ` (${esc(x.price)})` : ''}`).join(', ') : '<span class="faint">none, nothing is recommended under the preview</span>'}</dd>
      ${d.notes ? `<dt>Notes</dt><dd>${esc(d.notes)}</dd>` : ''}
    </dl>
    ${problems.length ? `<div class="ob-problems" role="alert"><b>${problems.length === 1 ? '1 thing needs' : `${problems.length} things need`} fixing before you can send</b><ul>${problems.map((x, k) => `<li><span>${esc(x.message)}</span><button class="btn small" data-ob-fix="${k}">Fix this</button></li>`).join('')}</ul></div>` : ''}
    ${OB.err ? `<p class="ob-err">${esc(OB.err)}</p>` : ''}
    <button class="btn primary big" data-ob-act="send" ${readOnly() || OB.uploads.size || OB.submitting ? 'disabled' : ''}>${OB.submitting ? '<span class="jl-spinner"></span> Sending…' : OB.uploads.size ? 'Waiting for photo upload…' : problems.length ? 'Fix the problems first' : 'Send to our team'}</button>`;
}

// Specifikacija komada: izabrane opcije (prazno = ne pita se). Bez odluke zlatara važi podrazumijevano iz kataloga.
const obSpecPicked = (pc, sp) => (Array.isArray(pc.specs[sp.id]) ? pc.specs[sp.id] : sp.on ? sp.options.map((o) => o.value) : []);
// Oznaka koraka: bez njega kupac ne može dalje (za ovaj komad).
const obRequired = (i, pc, key) => `<label class="ob-required"><input type="checkbox" data-ob-req="${i}.${key}" ${pc.required[key] ? 'checked' : ''} /><span><b>Required step</b><small>${pc.required[key] ? 'Customers must complete this before they can continue.' : 'Customers can skip this.'}</small></span></label>`;

// Jedan komad: zaglavlje "Piece 2 of 3", pod-koraci i sadržaj izabranog pod-koraka.
function obPieceView({ i, pc, sub }) {
  const d = OB.d;
  const defs = P.me.onboardingDefaults;
  const n = d.pieces.length;
  const tabs = OB_PIECE_STEPS.map(([k, l], j) => `<button class="ob-sub ${k === sub ? 'on' : ''}" data-ob-go="p:${esc(pc.uid)}:${k}" aria-current="${k === sub ? 'step' : 'false'}"><span>${j + 1}</span>${l}</button>`).join('');
  const head = `<div class="ob-piece-head"><small>Piece ${i + 1} of ${n}</small><h2>${esc(pc.label || 'Piece')}</h2><nav class="ob-subs">${tabs}</nav></div>`;
  const P_ = `pieces.${i}`;
  if (sub === 'styles') {
    const cards = pc.styles.map((s, j) => {
      const path = `${P_}.styles.${j}`;
      return `
        <div class="ob-style ${s.keep === false ? 'off' : ''}">
          ${obPick(`${path}.image`, { label: 'Add photo' })}
          <input class="in" data-ob="${path}.label" value="${esc(s.label)}" placeholder="Style name" />
          ${s.custom ? `<textarea class="in" data-ob="${path}.note" rows="2" placeholder="What makes it special? (shape, details)">${esc(s.note || '')}</textarea>` : ''}
          <div class="ob-style-foot">
            <label class="ob-check"><span>Offer this</span><input type="checkbox" data-ob-keep="${path}" ${s.keep === false ? '' : 'checked'} /><span class="ob-selected" aria-hidden="true">✓</span></label>
            ${s.custom ? `<button class="link" data-ob-del-style="${i}.${j}">Remove</button>` : ''}
          </div>
        </div>`;
    }).join('');
    return `${head}
      <p class="ob-lead">The shapes customers pick from for a ${esc(pc.label.toLowerCase())}. Keep the ones you make, rename them, swap in photos of your own work, or add your signature styles. Your photos also guide the AI, so the previews look like your pieces.</p>
      ${obRequired(i, pc, 'styles')}
      <div class="ob-styles">${cards}<button class="ob-style add" data-ob-add-style="${i}"><span>+</span>Add a style</button></div>
      ${obSuggest('style', P.me.onboardingSuggestions?.styles?.[pc.value], pc.styles.map((s) => s.label), `data-i="${i}"`)}`;
  }
  if (sub === 'materials') {
    const chip = (k, v, label, src = '', sw = '') => { const on = pc[k].includes(v); return `<button class="ob-chip ${src ? 'pic' : ''} ${on ? 'on' : 'off'}" data-ob-ptoggle="${i}.${k}" data-v="${esc(v)}" aria-pressed="${on}">${src ? `<img src="${esc(src)}" alt="" loading="lazy" />` : sw ? `<i style="background:${esc(sw)}"></i>` : ''}${esc(label)}${on ? '<span class="ob-selected" aria-hidden="true">✓</span>' : ''}</button>`; };
    const sugg = P.me.onboardingSuggestions || {};
    const others = d.pieces.filter((x) => x !== pc && x.budgets.some(Boolean));
    return `${head}
      <p class="ob-lead">Only what you offer for a ${esc(pc.label.toLowerCase())} shows to customers who design one. Untick everything in a row and that question is skipped for this piece.</p>
      ${obRequired(i, pc, 'materials')}
      <div class="ob-f"><span>Metals</span><div class="ob-chips pics">${[...defs.metals, ...d.customMetals].map((m) => chip('metals', m.value, m.label, m.image || artFor('metal', m.label, pc.value), m.swatch)).join('')}<button class="ob-chip add" data-ob-add-option="metals" data-i="${i}">+ Add new</button></div>
        ${obSuggest('metals', sugg.metals, [...defs.metals, ...d.customMetals].map((m) => m.label), `data-i="${i}"`)}${obOwn(d.customMetals, 'customMetals', 'metals')}</div>
      <div class="ob-f"><span>Karat</span><div class="ob-chips pics">${[...defs.karats, ...d.customKarats].map((k) => chip('karats', k, k, artFor('karat', k))).join('')}<button class="ob-chip add" data-ob-add-option="karats" data-i="${i}">+ Add new</button></div><p class="hint">Not asked when the customer picks platinum.</p>
        ${obSuggest('karats', sugg.karats, [...defs.karats, ...d.customKarats], `data-i="${i}"`)}${obOwn(d.customKarats, '', 'karats')}</div>
      <div class="ob-f"><span>Stones</span><div class="ob-chips pics">${[...defs.stones, ...d.customStones].map((st) => chip('stones', st.value, st.label, st.image || artFor('stones', st.label, pc.value))).join('')}<button class="ob-chip add" data-ob-add-option="stones" data-i="${i}">+ Add new</button></div>
        ${obSuggest('stones', sugg.stones, [...defs.stones, ...d.customStones].map((m) => m.label), `data-i="${i}"`)}${obOwn(d.customStones, 'customStones', 'stones')}</div>
      <div class="ob-f"><span>Budget ranges for a ${esc(pc.label.toLowerCase())}</span>
        ${pc.budgets.map((b, k) => { const src = artFor('budget', b, pc.value); return `<div class="ob-custom">${src ? `<img class="ob-thumb" src="${esc(src)}" alt="" loading="lazy" />` : ''}<input class="in" data-ob="${P_}.budgets.${k}" value="${esc(b)}" /><button class="btn small" data-ob-del-budget="${i}.${k}">Remove</button></div>`; }).join('') || '<p class="hint">No budget question for this piece.</p>'}
        <div class="ob-row"><button class="btn small" data-ob-add-budget="${i}">+ Add range</button>${others.map((x) => `<button class="btn small" data-ob-copy-budget="${i}.${d.pieces.indexOf(x)}">Same as ${esc(x.label)}</button>`).join('')}</div>
        ${obSuggest('budget', sugg.budgets, pc.budgets, `data-i="${i}"`)}</div>`;
  }
  const specs = (defs.specs[pc.value] || []).map((sp) => {
    const picked = obSpecPicked(pc, sp);
    const on = picked.length > 0;
    const own = pc.customSpecs[sp.id] || [];
    return `
      <div class="ob-spec ${on ? '' : 'off'}">
        <label class="ob-spec-head"><input type="checkbox" data-ob-spec-on="${i}.${sp.id}" ${on ? 'checked' : ''} /><b>${esc(sp.label)}</b><small>${on ? 'Asked' : 'Not asked'}</small></label>
        ${on ? `<div class="ob-chips pics">${[...sp.options, ...own].map((o) => { const sel = picked.includes(o.value); const src = o.image || artFor(sp.id, o.label, pc.value); return `<button class="ob-chip ${src ? 'pic' : ''} ${sel ? 'on' : 'off'}" data-ob-spec="${i}.${sp.id}" data-v="${esc(o.value)}" aria-pressed="${sel}">${src ? `<img src="${esc(src)}" alt="" loading="lazy" />` : ''}${esc(o.label)}${sel ? '<span class="ob-selected" aria-hidden="true">✓</span>' : ''}</button>`; }).join('')}<button class="ob-chip add" data-ob-add-spec="${i}.${sp.id}">+ Add new</button></div>
          ${obSuggest('spec', [...suggestOptions(sp.id, sp.label), ...(P.me.onboardingSuggestions?.specs?.[`${pc.value}.${sp.id}`] || [])], [...sp.options, ...own].map((o) => o.label), `data-i="${i}" data-spec="${sp.id}"`)}${obOwn(own, `${P_}.customSpecs.${sp.id}`, `spec:${i}:${sp.id}`)}` : ''}
      </div>`;
  }).join('');
  const qs = pc.questions.map((q, k) => `
    <div class="ob-q">
      <input class="in" data-ob="${P_}.questions.${k}.label" value="${esc(q.label)}" placeholder="Question, e.g. Which finish do you like?" />
      <input class="in" data-ob="${P_}.questions.${k}.options" value="${esc(q.options || '')}" placeholder="Answers, separated by commas (empty = customer types an answer)" />
      <button class="btn small" data-ob-del-question="${i}.${k}">Remove</button>
    </div>`).join('');
  return `${head}
    ${obRequired(i, pc, 'details')}
    <p class="ob-lead">${specs ? `The specifics you ask about a ${esc(pc.label.toLowerCase())}. Customers only see these when they design one. Turn off what you don't ask and untick sizes you don't make.` : `Anything you need to know about a ${esc(pc.label.toLowerCase())}? Add your own questions; customers only see them when they design one.`}</p>
    ${specs}
    <div class="ob-f"><span>Your own questions${specs ? ' (optional)' : ''}</span>${qs}
      ${pc.questions.length < 6 ? `<button class="btn small" data-ob-add-question="${i}">+ Add a question</button>${obSuggest('question', SUGGESTED.questions, pc.questions.map((q) => q.label), `data-i="${i}"`)}` : ''}</div>`;
}

// Proizvodi iz radnje: kupac ih vidi ispod svog AI pregleda, prvo oni za komad koji je dizajnirao.
function obProductsView() {
  const d = OB.d;
  const cards = d.products.map((x, k) => {
    const path = `products.${k}`;
    const pcs = d.pieces.map((pc) => { const on = x.pieces.includes(pc.uid); return `<button class="ob-chip small ${on ? 'on' : 'off'}" data-ob-prod-piece="${k}" data-v="${esc(pc.uid)}" aria-pressed="${on}">${esc(pc.label)}${on ? '<span class="ob-selected" aria-hidden="true">✓</span>' : ''}</button>`; }).join('');
    return `
      <div class="ob-product">
        ${obPick(`${path}.image`, { label: 'Product photo' })}
        <div class="ob-product-body">
          <div class="ob-grid2">
            <label class="ob-f"><span>Name</span><input class="in" data-ob="${path}.name" value="${esc(x.name)}" placeholder="Miami Cuban chain 18&quot;" /></label>
            <label class="ob-f"><span>Price</span><input class="in" data-ob="${path}.price" value="${esc(x.price)}" placeholder="$1,250" /></label>
          </div>
          <label class="ob-f"><span>Link to the product in your shop</span><input class="in" type="url" data-ob="${path}.url" value="${esc(x.url)}" placeholder="https://yourstore.com/products/..." /></label>
          <label class="ob-f"><span>Short description</span><textarea class="in" rows="2" data-ob="${path}.description" placeholder="14K yellow gold, 8 mm, lifetime warranty">${esc(x.description)}</textarea></label>
          <div class="ob-f"><span>Recommend it with</span><div class="ob-chips">${pcs}</div><p class="hint">${x.pieces.length ? 'Shown only to customers who design one of these.' : 'Nothing selected: shown with every piece.'}</p></div>
          <button class="link" data-ob-del-product="${k}">Remove product</button>
        </div>
      </div>`;
  }).join('');
  return `
    <h2>Shop products</h2>
    <p class="ob-lead">Optional. Add pieces from your online shop. When a customer finishes the form, they see them under their AI preview with the price and a link to your shop, matched to the piece they designed.</p>
    ${cards}
    ${d.products.length < 24 ? '<button class="btn" data-ob-act="add-product">+ Add a product</button>' : ''}`;
}

// Fotografija: smanji u browseru (logo 600 px PNG, ostalo 1200 px WebP), pa u R2.
async function obUpload(input) {
  const file = input.files[0];
  if (!file || readOnly() || OB.submitting) return;
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return JLUI.alert('Please choose a JPG, PNG or WebP photo.');
  if (file.size > 20 * 1024 * 1024) return JLUI.alert('Please choose a photo smaller than 20 MB.');
  const isLogo = input.dataset.obFile === 'store.logo';
  const label = input.closest('.ob-photo');
  const owner = input.dataset.uid || input.dataset.obFile;
  if (OB.uploads.has(owner)) return;
  OB.uploads.set(owner, true);
  input.disabled = true;
  JLUI.uploadBusy(label, true);
  try {
    let blob = file;
    try {
      const bmp = await createImageBitmap(file);
      const max = isLogo ? 600 : 1200;
      const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k);
      c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      blob = (await new Promise((r) => c.toBlob(r, isLogo ? 'image/png' : 'image/webp', 0.86))) || file;
    } catch {}
    const fd = new FormData();
    fd.set('file', blob, isLogo ? 'logo.png' : 'photo.webp');
    const res = await fetch(obUrl('/api/portal/onboarding/upload'), { method: 'POST', credentials: 'same-origin', body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload failed.');
    // decode() u tabu u pozadini ne završava nikad; najviše 1,5 s čekanja da slika ne trepne, pa dalje.
    const loaded = new Image(); loaded.src = data.url;
    try { await Promise.race([loaded.decode(), new Promise((r) => setTimeout(r, 1500))]); } catch {}
    // Slika ide stilu po njegovom id-ju (ne po rednom broju, koji se može promijeniti dok slika putuje).
    const id = input.dataset.uid;
    if (!id) obSet('store.logo', data.url);
    else {
      const st = [...(OB.d?.pieces.flatMap((pc) => [pc, ...(pc.styles || []), ...Object.values(pc.customSpecs || {}).flat()]) || []), ...(OB.d?.products || []), ...(OB.d?.customMetals || []), ...(OB.d?.customStones || [])].find((x) => x.uid === id);
      if (st) st.image = data.url;
    }
    obSave(true);
  } catch (e) {
    JLUI.alert(e.message);
  } finally { OB.uploads.delete(owner); JLUI.uploadBusy(label, false); input.disabled = readOnly(); input.value = ''; if (OB.d) { const y = scrollY; renderOnboarding(); scrollTo(0, y); } }
}

app.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.previewBg !== undefined) { OB.previewBg = el.value; syncPreviewBackground(); return; }
  if (!OB.d || !el.dataset.ob) return;
  if (readOnly() || OB.submitting) return;
  obSet(el.dataset.ob, el.value);
  if (el.dataset.ob === 'store.accent') document.querySelectorAll('.ob-swatch.on').forEach((x) => x.classList.remove('on'));
  if (el.dataset.ob === 'store.name') { const heading = document.querySelector('[data-store-heading]'); if (heading) heading.textContent = el.value || P.me.client.name; }
  if (el.dataset.ob === 'store.name' || el.dataset.ob === 'store.accent') { const n = document.querySelector('[data-ob-act="next"]'); if (n) n.disabled = !obCan(OB.step); }
  obSave();
  queueOnboardingPreview();
  obMarkProblems();
});
app.addEventListener('change', (e) => {
  const el = e.target;
  if (!OB.d) return;
  if (el.dataset.obFile) obUpload(el);
  if (el.dataset.obReq && !readOnly() && !OB.submitting) {
    const [i, key] = el.dataset.obReq.split('.');
    OB.d.pieces[+i].required[key] = el.checked;
    obSave(); const y = scrollY; renderOnboarding(); scrollTo(0, y);
  }
  if (el.dataset.obSpecOn && !readOnly() && !OB.submitting) {
    const [i, id] = el.dataset.obSpecOn.split('.');
    const sp = P.me.onboardingDefaults.specs[OB.d.pieces[+i].value]?.find((x) => x.id === id);
    if (sp) { OB.d.pieces[+i].specs[id] = el.checked ? [...sp.options, ...(OB.d.pieces[+i].customSpecs[id] || [])].map((o) => o.value) : []; obSave(); const y = scrollY; renderOnboarding(); scrollTo(0, y); }
  }
  if (el.dataset.obKeep && !readOnly() && !OB.submitting) { obSet(`${el.dataset.obKeep}.keep`, el.checked); el.closest('.ob-style')?.classList.toggle('off', !el.checked); obSave(); queueOnboardingPreview(); }
});
app.addEventListener('click', async (e) => {
  if (!OB.d) return;
  const t = e.target.closest('button');
  if (!t) return;
  if (OB.submitting) return;
  if (readOnly() && !['next', 'back', 'fix-next', 'fix-done'].includes(t.dataset.obAct) && t.dataset.obGo === undefined && t.dataset.obFix === undefined) return;
  const d = OB.d;
  const defs = P.me.onboardingDefaults;
  const redraw = () => { obSave(); const y = scrollY; renderOnboarding(); scrollTo(0, y); };
  if (t.dataset.obGo !== undefined) { obGo(t.dataset.obGo); obSave(true); renderOnboarding(); scrollTo(0, 0); return; }
  const act = t.dataset.obAct;
  if (t.dataset.obFix !== undefined) { const x = obProblems()[+t.dataset.obFix]; if (x) obFix(x); return; }
  if (act === 'fix-next') { const x = obProblems()[0]; if (x) obFix(x); return; }
  if (act === 'fix-done') { OB.fixing = false; OB.step = 'send'; obSave(true); renderOnboarding(); scrollTo(0, 0); return; }
  if (act === 'next' && obCan(OB.step)) { OB.step = obSteps()[obIdx() + 1][0]; obSave(true); renderOnboarding(); scrollTo(0, 0); }
  if (act === 'back') { OB.step = obSteps()[Math.max(0, obIdx() - 1)][0]; obSave(true); renderOnboarding(); scrollTo(0, 0); }
  if (t.dataset.obAccent) { d.store.accent = t.dataset.obAccent; redraw(); }
  if (t.dataset.obTheme) { d.store.theme = t.dataset.obTheme; redraw(); }
  if (t.dataset.obPics) { d.store.imageStyle = t.dataset.obPics; redraw(); }
  if (t.dataset.obAddOption) {
    const kind = t.dataset.obAddOption;
    const answer = kind === 'metals'
      ? await JLUI.material('Name the metal and choose its circle color.', { title: 'Add a metal' })
      : await JLUI.prompt(kind === 'karats' ? 'Karat or purity (e.g. 22K)' : 'Name of the stone (e.g. Ruby)', { title: kind === 'karats' ? 'Add a karat' : 'Add a stone', max: 40 });
    const label = typeof answer === 'string' ? answer : answer?.label;
    if (!label) return;
    const count = kind === 'karats' ? d.customKarats.length : d[kind === 'metals' ? 'customMetals' : 'customStones'].length;
    if (count >= 12) return JLUI.alert('You can add up to 12 of your own options here.');
    obAddCustom(kind, +t.dataset.i, label, answer?.swatch);
    redraw();
  }
  if (t.dataset.obAddSpec) {
    const [i, id] = t.dataset.obAddSpec.split('.');
    const label = await JLUI.prompt('Name of the option', { title: 'Add an option', max: 40 });
    if (!label) return;
    obAddSpec(+i, id, label);
    redraw();
  }
  if (t.dataset.obSuggest) {
    const kind = t.dataset.obSuggest;
    const label = t.dataset.label;
    const i = +t.dataset.i;
    if (kind === 'piece') { const pc = { uid: uid(), value: '', label, image: optionArt('type', { label }), styles: [] }; obPieceDefaults(pc); d.pieces.push(pc); }
    if (kind === 'style') d.pieces[i].styles.push({ uid: uid(), value: '', label, image: styleArt(d.pieces[i].value, label), note: '', custom: true, keep: true });
    if (kind === 'budget') d.pieces[i].budgets.push(label);
    if (kind === 'question') d.pieces[i].questions.push({ uid: uid(), label, options: SUGGESTED.questions.find((q) => q.label === label)?.options || '' });
    if (kind === 'spec') obAddSpec(i, t.dataset.spec, label);
    if (['metals', 'stones', 'karats'].includes(kind)) obAddCustom(kind, i, label, t.dataset.swatch);
    redraw();
  }
  if (t.dataset.obDelOwn) {
    const k = +t.dataset.k;
    const [kind, i, id] = t.dataset.obDelOwn.split(':');
    if (kind === 'spec') {
      const pc = d.pieces[+i];
      const [gone] = pc.customSpecs[id].splice(k, 1);
      if (Array.isArray(pc.specs[id])) pc.specs[id] = pc.specs[id].filter((v) => v !== gone.value);
    } else if (kind === 'karats') {
      const [gone] = d.customKarats.splice(k, 1);
      for (const pc of d.pieces) pc.karats = pc.karats.filter((v) => v !== gone);
    } else {
      const [gone] = d[kind === 'metals' ? 'customMetals' : 'customStones'].splice(k, 1);
      d[kind] = d[kind].filter((v) => v !== gone.value);
      for (const pc of d.pieces) pc[kind] = pc[kind].filter((v) => v !== gone.value);
    }
    redraw();
  }
  if (t.dataset.obPiece) {
    const v = t.dataset.obPiece;
    const i = d.pieces.findIndex((p) => p.value === v);
    if (i >= 0) {
      const custom = (d.pieces[i].styles || []).some((s) => s.custom || (s.image && !s.image.startsWith('/library/')));
      if (custom && !(await JLUI.confirm('Remove this piece and the styles and photos you added for it?'))) return;
      const [gone] = d.pieces.splice(i, 1);
      for (const x of d.products) x.pieces = x.pieces.filter((u) => u !== gone.uid);
    } else {
      const p = defs.pieces.find((x) => x.value === v);
      const pc = { uid: uid(), value: v, label: p.label, styles: (defs.styles[v] || []).map((s) => ({ ...s, uid: uid(), keep: true })) };
      obPieceDefaults(pc);
      d.pieces.push(pc);
    }
    redraw();
  }
  if (act === 'add-piece') {
    const name = await JLUI.prompt('What is the piece called? (e.g. Belt buckle)');
    if (!name?.trim()) return;
    const pc = { uid: uid(), value: '', label: name.trim().slice(0, 60), styles: [] };
    obPieceDefaults(pc);
    d.pieces.push(pc);
    redraw();
  }
  if (t.dataset.obDelPiece) { const [gone] = d.pieces.splice(+t.dataset.obDelPiece, 1); for (const x of d.products) x.pieces = x.pieces.filter((u) => u !== gone.uid); redraw(); }
  if (t.dataset.obAddStyle !== undefined) {
    const p = d.pieces[+t.dataset.obAddStyle];
    (p.styles ||= []).push({ uid: uid(), value: '', label: '', image: '', note: '', custom: true, keep: true });
    redraw();
    const inputs = document.querySelectorAll(`[data-ob^="pieces.${t.dataset.obAddStyle}.styles."][data-ob$=".label"]`);
    inputs[inputs.length - 1]?.focus();
  }
  if (t.dataset.obDelStyle) { const [i, j] = t.dataset.obDelStyle.split('.').map(Number); d.pieces[i].styles.splice(j, 1); redraw(); }
  const flip = (list, v) => { const k = list.indexOf(v); if (k >= 0) list.splice(k, 1); else list.push(v); };
  if (t.dataset.obPtoggle) { const [i, k] = t.dataset.obPtoggle.split('.'); flip(d.pieces[+i][k], t.dataset.v); redraw(); }
  if (t.dataset.obSpec) {
    const [i, id] = t.dataset.obSpec.split('.');
    const pc = d.pieces[+i];
    const sp = defs.specs[pc.value]?.find((x) => x.id === id);
    if (!sp) return;
    pc.specs[id] = [...obSpecPicked(pc, sp)];
    flip(pc.specs[id], t.dataset.v);
    redraw();
  }
  if (t.dataset.obAddBudget !== undefined) { const i = +t.dataset.obAddBudget; d.pieces[i].budgets.push(''); redraw(); document.querySelectorAll(`[data-ob^="pieces.${i}.budgets."]`).forEach((x, k, all) => k === all.length - 1 && x.focus()); }
  if (t.dataset.obDelBudget) { const [i, k] = t.dataset.obDelBudget.split('.').map(Number); d.pieces[i].budgets.splice(k, 1); redraw(); }
  if (t.dataset.obCopyBudget) { const [i, from] = t.dataset.obCopyBudget.split('.').map(Number); d.pieces[i].budgets = [...d.pieces[from].budgets]; redraw(); }
  if (t.dataset.obAddQuestion !== undefined) {
    const i = +t.dataset.obAddQuestion;
    if (d.pieces[i].questions.length >= 6) return;
    d.pieces[i].questions.push({ uid: uid(), label: '', options: '' });
    redraw();
    document.querySelectorAll(`[data-ob^="pieces.${i}.questions."][data-ob$=".label"]`).forEach((x, k, all) => k === all.length - 1 && x.focus());
  }
  if (t.dataset.obDelQuestion) { const [i, k] = t.dataset.obDelQuestion.split('.').map(Number); d.pieces[i].questions.splice(k, 1); redraw(); }
  if (act === 'add-product') {
    if (d.products.length >= 24) return;
    d.products.push({ uid: uid(), name: '', price: '', url: '', description: '', image: '', pieces: [] });
    redraw();
    document.querySelectorAll('[data-ob^="products."][data-ob$=".name"]').forEach((x, k, all) => k === all.length - 1 && x.focus());
  }
  if (t.dataset.obDelProduct !== undefined) {
    const x = d.products[+t.dataset.obDelProduct];
    if ((x.name || x.image) && !(await JLUI.confirm('Remove this product?'))) return;
    d.products.splice(+t.dataset.obDelProduct, 1);
    redraw();
  }
  if (t.dataset.obProdPiece !== undefined) { flip(d.products[+t.dataset.obProdPiece].pieces, t.dataset.v); redraw(); }
  if (act === 'send') {
    const problems = obProblems();
    if (problems.length) return obFix(problems[0]);
    if (OB.uploads.size) return JLUI.alert('Wait for your photos to finish uploading before sending.');
    if (!(await JLUI.confirm('Send your answers to our team? You won\'t be able to edit them here after that, but you can always message us changes.'))) return;
    OB.submitting = true;
    OB.err = '';
    t.disabled = true;
    t.innerHTML = '<span class="jl-spinner"></span> Sending…';
    try {
      // Prvo sačekaj čuvanje koje je već krenulo, pa pošalji zadnju verziju, pa tek onda Send.
      clearTimeout(OB.timer);
      clearTimeout(OB.retry);
      if (OB.inflight) await OB.inflight;
      const r = await api(obUrl('/api/portal/onboarding/submit'), { method: 'POST', body: JSON.stringify({ data: { ...OB.d, step: OB.step }, rev: OB.rev }), json: true });
      OB.rev = r.rev ?? OB.rev;
      OB.dirty = false;
      clearTimeout(OB.timer); clearTimeout(OB.retry); clearTimeout(OB.previewTimer);
      P.me.onboarding.status = r.status || 'submitted';
      OB.d = null;
      render();
      scrollTo(0, 0);
    } catch (err) {
      // Izgubljen odgovor poslije uspješnog upisa: provjeri status prije nego ponudimo ponovno slanje.
      try {
        const me = await api('/api/portal/me');
        if (me.onboarding?.status && me.onboarding.status !== 'draft') { P.me = me; OB.dirty = false; OB.d = null; render(); return; }
      } catch {}
      OB.err = err.message === 'Something went wrong. Please try again.' ? 'Your answers are still here. We could not send them just now. Please try Send again.' : err.message;
      OB.submitting = false;
      renderOnboarding();
    } finally { OB.submitting = false; }
  }
});
