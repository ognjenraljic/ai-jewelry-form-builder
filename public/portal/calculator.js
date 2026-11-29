// Tab "Calculator" u portalu (29.11.2026): zlatar sa kupcem u radnji prolazi istu formu kao kupac (iframe /f/<id>?staff=1),
// cijena se računa uživo u portalu istim kodom kao kartica leada. Forma prvo napravi sliku i video (skica, POST
// /api/portal/calculator/draft), a kad kupac hoće, zlatar upiše kontakt i objavi (POST /api/portal/calculator/publish):
// pravi upit sa stranicom kupca i porukama ponude.
// Iframe živi izvan #app (render() prepisuje #app), pa ga prebacivanje između tabova i ponovno crtanje portala ne gase.
import { estimate, middleGround, leadSpecFrom, money } from '/pricing.js';
import { qrSvg } from '/qr.js';

let C = null; // { esc, readOnly, P, PR, breakdown, budgetMeter, openLead, clearLeads, goTab }
const K = { root: null, frame: null, formId: '', answers: {}, done: null, ready: false, moreOpen: false, panelOpen: false, shown: null, copied: 0 };

export function initCalculator(ctx) {
  C = ctx;
  K.root = document.createElement('div');
  K.root.id = 'calc-root';
  K.root.className = 'wrap wide cx';
  K.root.hidden = true;
  document.body.appendChild(K.root);
  addEventListener('message', onMessage);
  K.root.addEventListener('click', onClick);
  K.root.addEventListener('change', onChange);
  K.root.addEventListener('toggle', (e) => { if (e.target.matches?.('.cx-panel .calc-more')) K.moreOpen = e.target.open; }, true);
  addEventListener('scroll', sendViewport, { passive: true });
  addEventListener('resize', sendViewport);
}

// Tab se vidi radnjama koje imaju bar jednu aktivnu formu.
export const calculatorOn = () => !!C?.P.me?.forms?.length;

export function openCalculator() {
  if (!calculatorOn()) return;
  if (!K.formId || !C.P.me.forms.some((f) => f.id === K.formId)) K.formId = C.P.me.forms[0].id;
  if (!K.frame) build();
  sync();
  scrollTo({ top: 0 });
}

// Poziva se na kraju svakog render()-a portala: korijen je vidljiv samo na tabu Calculator.
export function syncCalculator() {
  if (!K.root) return;
  const on = C.P.tab === 'calculator' && calculatorOn();
  if (on && !K.frame) { if (!K.formId) K.formId = C.P.me.forms[0].id; build(); }
  K.root.hidden = !on;
  if (on) sendViewport();
}
const sync = syncCalculator;

function frameSrc() { return `/f/${encodeURIComponent(K.formId)}?staff=1`; }

function build() {
  const forms = C.P.me.forms;
  const pick = forms.length > 1
    ? `<label class="cx-pick"><span>Form</span><select class="in" data-cx-form>${forms.map((f) => `<option value="${C.esc(f.id)}" ${f.id === K.formId ? 'selected' : ''}>${C.esc(f.name)}</option>`).join('')}</select></label>`
    : '';
  K.root.innerHTML = `
    <div class="cx-head"><div><h2>Calculator</h2><p>Go through the form with the customer and see the price as you go. Create a unique page when they want it.</p></div>${pick}</div>
    <div class="cx-grid">
      <div class="cx-form"><iframe class="cx-frame" title="Calculator form" src="${C.esc(frameSrc())}" allow="clipboard-write"></iframe></div>
      <aside class="calc cx-panel" aria-live="polite"></aside>
    </div>`;
  K.frame = K.root.querySelector('iframe');
  K.frame.addEventListener('load', sendViewport);
  paint();
}

function reset() {
  K.answers = {};
  K.done = null;
  K.shown = null;
  K.panelOpen = false;
  paint();
}

function onMessage(e) {
  if (e.origin !== location.origin || !K.frame || e.source !== K.frame.contentWindow) return;
  const d = e.data || {};
  if (d.type === 'aik:staff-ready') {
    reset();
    K.ready = true;
    K.frame.contentWindow.postMessage({ type: 'aik:staff-init', readOnly: !!C.readOnly() }, location.origin);
    sendViewport();
  } else if (d.type === 'aik:staff-answers') {
    K.answers = d.answers && typeof d.answers === 'object' ? d.answers : {};
    paint();
  } else if (d.type === 'aik:resize' && d.form === K.formId) {
    K.frame.style.height = `${Math.max(560, Math.ceil(d.height) + 8)}px`;
    sendViewport();
  } else if (d.type === 'aik:step') {
    const r = K.frame.getBoundingClientRect();
    if (r.top < 0) scrollTo({ top: scrollY + r.top - 8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  } else if (d.type === 'aik:staff-done' && d.leadId) {
    K.done = { leadId: String(d.leadId), pageUrl: String(d.pageUrl || ''), name: String(d.name || ''), email: String(d.email || '') };
    K.panelOpen = true;
    C.clearLeads();
    paint();
  }
}

// Forma u iframe-u zna šta se vidi na ekranu portala (traka Continue ostaje pri dnu ekrana, kao i u ugrađenoj formi).
let vpFrame = 0;
function sendViewport() {
  if (vpFrame || !K.frame || K.root.hidden) return;
  vpFrame = requestAnimationFrame(() => {
    vpFrame = 0;
    if (!K.frame?.contentWindow || K.root.hidden) return;
    const r = K.frame.getBoundingClientRect();
    const panel = K.root.querySelector('.cx-panel');
    const bar = panel && getComputedStyle(panel).position === 'fixed' ? panel.getBoundingClientRect().height : 0;
    const top = Math.max(0, -r.top);
    const height = innerHeight - bar - Math.max(0, r.top);
    if (height > 0) K.frame.contentWindow.postMessage({ type: 'aik:viewport', top, height }, location.origin);
  });
}

function onChange(e) {
  const sel = e.target.closest?.('[data-cx-form]');
  if (!sel || sel.value === K.formId) return;
  K.formId = sel.value;
  reset();
  K.frame.src = frameSrc();
}

async function onClick(e) {
  const t = e.target.closest?.('[data-cx]');
  if (!t) return;
  const act = t.dataset.cx;
  if (act === 'sum') { K.panelOpen = !K.panelOpen; K.root.querySelector('.cx-panel')?.classList.toggle('open', K.panelOpen); sendViewport(); }
  else if (act === 'copy' && K.done?.pageUrl) {
    try { await navigator.clipboard.writeText(K.done.pageUrl); t.textContent = 'Copied'; } catch { K.root.querySelector('[data-cx-url]')?.select(); t.textContent = 'Press Cmd+C'; }
    setTimeout(() => { t.textContent = 'Copy'; }, 1600);
  } else if (act === 'lead' && K.done) C.openLead(K.done.email, K.done.leadId);
  else if (act === 'pricing') C.goTab('pricing');
}

// ---------- Panel cijene ----------
let lastTotal = null;
function paint() {
  const el = K.root?.querySelector('.cx-panel');
  if (!el) return;
  const { sum, body } = panelParts();
  el.classList.toggle('open', K.panelOpen);
  el.innerHTML = `<button type="button" class="cx-sum" data-cx="sum" aria-expanded="${K.panelOpen}">${sum}</button><div class="cx-body">${body}</div>`;
  const n = el.querySelector('[data-cx-count]');
  if (n) countTo(n, Number(n.dataset.cxFrom), Number(n.dataset.cxCount));
  sendViewport();
}

function countTo(el, from, to) {
  if (from === to || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = money(to); return; }
  const t0 = performance.now();
  const step = (t) => {
    const k = Math.max(0, Math.min(1, (t - t0) / 380));
    el.textContent = money(from + (to - from) * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function panelParts() {
  const P = C.P;
  const esc = C.esc;
  const done = K.done ? doneBox() : '';
  const head = (txt) => `<span class="cx-sum-t">${esc(txt)}</span>`;
  if (!P.me.pricing) {
    return { sum: `${head('Estimated price')}<em>Prices missing</em>`, body: `${done}<div class="calc-box"><p class="calc-title">Estimated price</p><p class="calc-empty">Add your prices and the estimate appears here as you go through the form.</p><button type="button" class="btn small" data-cx="pricing">Set prices</button></div>` };
  }
  const ls = leadSpecFrom(P.me.formSpecs?.[K.formId], K.answers);
  if (!ls) {
    lastTotal = null;
    return { sum: `${head('Estimated price')}<em>Pick a piece</em>`, body: `${done}<div class="calc-box"><p class="calc-title">Estimated price</p><p class="calc-empty">Pick a piece in the form and the price shows here.</p></div>` };
  }
  const pr = C.PR();
  const est = estimate(pr, ls.spec);
  if (est.total == null) {
    lastTotal = null;
    return { sum: `${head('Estimated price')}<em>Missing prices</em>`, body: `${done}<div class="calc-box"><p class="calc-title">Estimated price</p><p class="calc-empty">Missing in your prices: ${est.missing.map(esc).join(', ')}.</p><button type="button" class="btn small" data-cx="pricing">Set prices</button></div>` };
  }
  const total = Math.round(est.total);
  const from = lastTotal ?? total;
  lastTotal = total;
  const budget = ls.budget ? C.budgetMeter(total, ls.budget, ls.budgetLabel) || (ls.budgetLabel ? `<p class="calc-diff">Budget ${esc(ls.budgetLabel)}</p>` : '') : (ls.budgetLabel ? `<p class="calc-diff">Budget ${esc(ls.budgetLabel)}</p>` : '');
  const main = `<div class="calc-box"><p class="calc-title">Estimated price</p><p class="calc-num" data-cx-count="${total}" data-cx-from="${from}">${money(from)}</p>${budget ? `<div class="bm-wrap">${budget}</div>` : ''}${C.breakdown(est, K.moreOpen)}</div>`;
  let fit = '';
  const high = ls.budget?.high;
  if (Number.isFinite(high) && total > high) {
    const mg = middleGround(pr, ls.spec, high, ls.choices);
    if (mg && mg.changes.length) {
      fit = `<div class="calc-box quote"><p class="calc-title">${mg.fits ? 'Fits the budget' : 'Closest to the budget'}</p><p class="calc-num">${money(mg.total)}</p><ul class="qdiff" aria-label="Changes from the customer's picks">${mg.changes.map((c) => `<li><span>${esc(c.what)}</span>${esc(c.from)} <i aria-hidden="true">→</i> <b>${esc(c.to)}</b></li>`).join('')}</ul></div>`;
    }
  }
  return { sum: `${head('Estimated price')}<b>${money(total)}</b>`, body: `${done}${main}${fit}` };
}

function doneBox() {
  const esc = C.esc;
  const d = K.done;
  let qr = '';
  try { qr = d.pageUrl ? qrSvg(d.pageUrl, { size: 164, label: 'QR code for the customer\'s sales page' }) : ''; } catch { qr = ''; }
  return `<div class="calc-box cx-done"><p class="calc-title">Unique page created</p>
    <p class="cx-who">${esc(d.name)}${d.email ? ` · ${esc(d.email)}` : ''}</p>
    ${d.pageUrl ? `<label class="cx-url"><span>Customer's sales page</span><span class="cx-urlrow"><input class="in" readonly value="${esc(d.pageUrl)}" data-cx-url onfocus="this.select()" /><button type="button" class="btn small" data-cx="copy">Copy</button><a class="btn small ghost" href="${esc(d.pageUrl)}" target="_blank" rel="noopener">Open</a></span></label>` : ''}
    ${qr ? `<div class="cx-qr">${qr}<small>The customer can scan this to open their page.</small></div>` : ''}
    <button type="button" class="btn small" data-cx="lead">Open lead</button>
    <p class="calc-diff">Send the quote from the lead with Approve &amp; send.</p></div>`;
}
