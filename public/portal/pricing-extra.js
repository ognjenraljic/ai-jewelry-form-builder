// Pricing tab, nove tabele i pravila (District 1.12.2026, Enriqueovi odgovori): moissanite tabela, težine prstena / minđuša /
// privjesaka, pravila sata, hitne narudžbe, uslovi ponude. Isti stil tabela kao Diamond chart (.dt), sve polja idu kroz
// postojeći Save: brojevi kao data-price, tekst data-pstr, prekidači data-pbool, lista data-plist. Tabele sa redovima
// (moissanite, težine) čita readExtra() jer se čuvaju kao nizovi i objekti sa nepromjenjivim opisima redova.
import { SUGGESTED_PRICING as S, moissKind } from '/pricing.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money2 = (n) => `$${(Math.round(Number(n) * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
const KIND = { pave: 'Pavé', accent: 'Prong accent', center: 'Prong center' };
const cell = (path, v, { step = '0.01', label = '' } = {}) => `<input class="dt-in" type="number" min="0" step="${step}" inputmode="decimal" data-price="${esc(path)}" value="${v ?? ''}" aria-label="${esc(label || path)}" />`;
const sw = (attrs, checked, text) => `<label class="pswitch"><input type="checkbox" ${attrs} ${checked ? 'checked' : ''} /><span aria-hidden="true"></span><b>${esc(text)}</b></label>`;

// ---------- Moissanite ----------
export function moissViews(pr) {
  const m = pr.moissanite || {};
  const chart = m.chart || {};
  const keys = Object.keys({ ...S.moissanite.chart, ...chart }).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
  const rows = keys.map((k) => {
    const mm = Number(k.slice(1)) / 10;
    const r = chart[k] || {};
    const kind = r.kind || S.moissanite.chart[k]?.kind || moissKind(mm);
    const inst = (Number(r.stone) || 0) + (Number(r.labor) || 0);
    return `<tr data-mrow><th scope="row">${mm.toFixed(1)}</th><td>${cell(`moissanite.chart.${k}.ct`, r.ct, { step: '0.001', label: `Carat at ${mm} mm` })}</td><td>${cell(`moissanite.chart.${k}.stone`, r.stone, { label: `Stone price at ${mm} mm` })}</td><td>${cell(`moissanite.chart.${k}.labor`, r.labor, { label: `Labor at ${mm} mm` })}</td><td class="dt-txt">${KIND[kind] || kind}</td><td class="dt-txt dt-inst" data-minst>${r.stone != null || r.labor != null ? money2(inst) : ''}</td></tr>`;
  }).join('');
  const chartCard = `<div class="pcard2 pwide dchart">
      <div class="dchart-head"><div><h3>Moissanite chart</h3><p class="hint">Retail price of one round moissanite and the setting labor per stone, by size. A piece with many stones: price per stone × stones + labor × stones (pavé up to 2.5 mm, prong accent 2.8 to 5 mm). A center stone is priced by carat, with the prong center labor below. Fixed prices, no markup. Grillz and watches use their own price lists.</p></div>
        ${sw('data-miss-on', m.on !== false && Object.keys(chart).length, 'Use the chart')}</div>
      <div class="dt-wrap"><table class="dt dt-m">
        <colgroup><col class="c-mm" /><col /><col /><col /><col /><col /></colgroup>
        <thead><tr><th scope="col">Size, mm</th><th scope="col">Carat</th><th scope="col">Stone, $</th><th scope="col">Labor, $</th><th scope="col">Setting type</th><th scope="col">Installed, $</th></tr></thead>
        <tbody>${rows}</tbody></table></div>
    </div>`;
  const shapes = Object.keys({ ...S.moissanite.fancy, ...(m.fancy || {}) });
  const fancyRows = shapes.flatMap((sh) => {
    const list = m.fancy?.[sh]?.length ? m.fancy[sh] : S.moissanite.fancy[sh] || [];
    return list.map((r, i) => `<tr data-mrow><th scope="row">${esc(sh[0].toUpperCase() + sh.slice(1))}</th><td class="dt-txt">${esc(r.size)}</td><td>${cell(`moissanite.fancy.${sh}.${i}.ct`, r.ct, { step: '0.01', label: `${sh} ${r.size} carat` })}</td><td>${cell(`moissanite.fancy.${sh}.${i}.stone`, r.stone, { label: `${sh} ${r.size} stone price` })}</td><td class="dt-txt dt-inst" data-minst-fancy>${r.stone != null ? money2(Number(r.stone) + (Number(m.labor?.center ?? S.moissanite.labor.center) || 0)) : ''}</td></tr>`);
  }).join('');
  const fancyCard = `<details class="pcard2 pwide pfold"><summary><span>Moissanite fancy shapes</span><small>oval, princess, emerald, cushion, pear, marquise, radiant, heart, asscher, baguette, trillion</small></summary>
      <p class="hint">Stone price for one fancy cut, by size. A center stone takes the row with the nearest carat. Installed = stone + the prong center labor.</p>
      <div class="dt-wrap"><table class="dt dt-m dt-f"><thead><tr><th scope="col">Shape</th><th scope="col">Size, mm</th><th scope="col">Carat</th><th scope="col">Stone, $</th><th scope="col">Installed, $</th></tr></thead><tbody>${fancyRows}</tbody></table></div></details>`;
  const lb = m.labor || {};
  const mn = m.min || {};
  const LABS = [['center', 'Prong set, center stone'], ['accent', 'Prong set, accent stone'], ['bezelCenter', 'Bezel set, center stone'], ['bezelAccent', 'Bezel set, accent stone'], ['pave', 'Pavé / micro-pavé, per stone'], ['channel', 'Channel set, per stone'], ['tennis', 'Tennis chain or bracelet, per stone']];
  const inp = (path, v) => `<input class="in pin" type="number" min="0" step="0.01" inputmode="decimal" data-price="${esc(path)}" value="${v ?? ''}" />`;
  const laborCard = `<div class="pcard2 pwide"><h3>Moissanite setting labor</h3>
      <p class="hint">Labor per stone and the minimum per piece. The estimate uses the center prong (or bezel when the customer picks a bezel setting) for the center stone, pavé for small stones over a surface.</p>
      <div class="ptable pt-modern" style="grid-template-columns: minmax(0, 1.6fr) repeat(2, minmax(0, 1fr))"><span class="pt-h"></span><span class="pt-h">Per stone, $</span><span class="pt-h">Minimum per piece, $</span>
      ${LABS.map(([k, l]) => `<span class="pt-r">${l}</span>${inp(`moissanite.labor.${k}`, lb[k])}${inp(`moissanite.min.${k}`, mn[k])}`).join('')}</div></div>`;
  return `${chartCard}<div class="pgrid2 pgap">${fancyCard}${laborCard}</div>`;
}

// ---------- Težine ----------
const EAR_ORDER = ['Round Stud / Solitaire Stud', 'Halo Stud', 'Cluster Stud'];
export function weightsView(pr) {
  const w = pr.weights || {};
  const src = (k) => (Array.isArray(w[k]) && w[k].length ? w[k] : S.weights[k]);
  const inp = (path, v, step = '0.01') => `<input class="in pin" type="number" min="0" step="${step}" inputmode="decimal" data-price="${esc(path)}" value="${v ?? ''}" />`;
  const ear = src('earrings').map((r, i) => `<tr><th scope="row">${esc(r.style)}</th><td class="dt-txt">${esc(r.size)}</td><td>${cell(`weights.earrings.${i}.hollow`, r.hollow, { label: `${r.style} ${r.size} hollow grams` })}</td><td>${cell(`weights.earrings.${i}.solid`, r.solid, { label: `${r.style} ${r.size} solid grams` })}</td></tr>`).join('');
  const ring = src('ring').map((r, i) => `<tr><th scope="row">${esc(r.style)}</th><td>${cell(`weights.ring.${i}.base7`, r.base7, { label: `${r.style} grams at size 7` })}</td><td>${cell(`weights.ring.${i}.perSize`, r.perSize ?? 0.28, { step: '0.001', label: `${r.style} grams per size` })}</td></tr>`).join('');
  const pen = src('pendant').map((r, i) => `<tr><th scope="row">${r.in}"</th>${['10k', '14k', '18k'].map((c) => `<td>${cell(`weights.pendant.${i}.hollow.${c}`, r.hollow?.[c], { step: '0.1', label: `${r.in} inch hollow ${c}` })}</td>`).join('')}${['10k', '14k', '18k'].map((c) => `<td>${cell(`weights.pendant.${i}.solid.${c}`, r.solid?.[c], { step: '0.1', label: `${r.in} inch solid ${c}` })}</td>`).join('')}</tr>`).join('');
  const mult = w.mult || {};
  const rm = w.ringMult || {};
  const pl = w.pendantLabor || {};
  const MULT = [['10k', '10K gold'], ['14k', '14K gold (base)'], ['18k', '18K gold'], ['22k', '22K gold'], ['platinum', 'Platinum'], ['silver', 'Silver'], ['palladium', 'Palladium']];
  const RING = [['white', '14K white gold'], ['rose', '14K rose gold'], ['10k', '10K gold'], ['18k', '18K gold'], ['platinum', 'Platinum'], ['palladium', 'Palladium']];
  const row = (path, label, v, unit = '') => `<label class="prow"><span>${label}</span><span class="punit">${unit === '$' ? '<i>$</i>' : ''}${inp(path, v, '0.001')}${unit === 'x' ? '<i>×</i>' : ''}</span></label>`;
  return `<div class="pcard2 pwide dchart pw-card">
      <div class="dchart-head"><div><h3>Weight charts</h3><p class="hint">Grams of metal by style and size, so the estimate prices the metal by weight instead of one grams number per piece. A ring uses its shank, earrings use the pair weight, a pendant uses its size, hollow or solid. Stones are not in these weights. A style without a row (for example signet rings) keeps the grams per piece above.</p></div>
        ${sw('data-w-on', w.on !== false && !!(w.earrings?.length || w.ring?.length || w.pendant?.length), 'Use the charts')}</div>
      <details class="pfold" open><summary><span>Ring shanks</span><small>grams, 14K yellow gold, size 7, plus grams for each size up or down</small></summary>
        <div class="dt-wrap"><table class="dt dt-m"><thead><tr><th scope="col">Shank style</th><th scope="col">Size 7, g</th><th scope="col">Per size, g</th></tr></thead><tbody>${ring}</tbody></table></div></details>
      <details class="pfold"><summary><span>Earrings</span><small>pair weight in grams, 14K, hollow and solid</small></summary>
        <div class="dt-wrap"><table class="dt dt-m"><thead><tr><th scope="col">Style</th><th scope="col">Size</th><th scope="col">Hollow, g</th><th scope="col">Solid, g</th></tr></thead><tbody>${ear}</tbody></table></div></details>
      <details class="pfold"><summary><span>Pendants, hollow and solid</span><small>grams by size in inches, the bail is not included (add 3 to 8 g)</small></summary>
        <div class="dt-wrap"><table class="dt dt-m dt-p"><thead><tr class="dt-groups"><th></th><th colspan="3">Hollow, g</th><th colspan="3">Solid, g</th></tr><tr><th scope="col">Size</th><th scope="col">10K</th><th scope="col">14K</th><th scope="col">18K</th><th scope="col">10K</th><th scope="col">14K</th><th scope="col">18K</th></tr></thead><tbody>${pen}</tbody></table></div></details>
    </div>
    <div class="pgrid2 pgap">
      <div class="pcard2"><h3>Metal multipliers</h3><p class="hint">Earrings and pendants: weight in 14K × the multiplier.</p>${MULT.map(([k, l]) => row(`weights.mult.${k}`, l, mult[k], 'x')).join('')}</div>
      <div class="pcard2"><h3>Ring shank multipliers</h3><p class="hint">Ring weight at 14K yellow gold × the multiplier. Silver uses the metal multiplier.</p>${RING.map(([k, l]) => row(`weights.ringMult.${k}`, l, rm[k], 'x')).join('')}</div>
      <div class="pcard2"><h3>Pendant labor</h3><p class="hint">Replaces the pendant labor in Weight and labor when the pendant charts are on.</p>
        ${row('weights.pendantLabor.hollow', 'Hollow pendant', pl.hollow, '$')}${row('weights.pendantLabor.solid', 'Solid pendant', pl.solid, '$')}
        <label class="prow"><span>Default build<small>used until you pick Hollow or Solid on a lead</small></span><select class="in pin pin-wide" data-pw-def><option value="hollow" ${w.pendantDefault !== 'solid' ? 'selected' : ''}>Hollow</option><option value="solid" ${w.pendantDefault === 'solid' ? 'selected' : ''}>Solid</option></select></label></div>
    </div>`;
}

// ---------- Pravila sata, hitne narudžbe, uslovi ----------
export function watchRulesView(pr) {
  const r = pr.watchRules || {};
  const rule = (k, title, hint) => `<div class="prule">${sw(`data-pbool="watchRules.${k}"`, r[k] === true, title)}<p class="hint">${hint}</p></div>`;
  return `<div class="pcard2 pwide"><h3>Watch rules</h3>
      ${rule('includesWatch', 'Price includes the watch', 'The estimate is for the watch and the work together, so it does not say it is the customer\'s own watch.')}
      ${rule('caseSizeFixed', "Case size doesn't change the price", 'A 36 mm and a 44 mm watch get the same price (stones are counted as for a 40 mm watch).')}
      ${rule('noMoissaniteOnGold', 'No moissanite on gold or two-tone watches', 'Moissanite is blocked on those metals in the estimate and is never suggested as a cheaper option. Lab or natural diamonds only.')}</div>`;
}
export function quoteTermsView(pr) {
  const rush = pr.rush || {};
  const t = pr.terms || {};
  const money = (path, v, step = '1') => `<span class="punit"><i>$</i><input class="in pin" type="number" min="0" step="${step}" inputmode="decimal" data-price="${path}" value="${v ?? ''}" /></span>`;
  return `<div class="pgrid2 pgap">
    <div class="pcard2"><h3>Rush fees</h3><p class="hint">Added to the estimate when you pick Rush on a lead. A fixed fee, no markup.</p>
      <label class="prow"><span>1 week</span>${money('rush.week1', rush.week1)}</label>
      <label class="prow"><span>2 weeks</span>${money('rush.week2', rush.week2)}</label></div>
    <div class="pcard2"><h3>Engraving</h3><p class="hint">Per letter of the name or text the customer writes in the form. A name pendant is the piece itself, so it gets no engraving fee. A fixed fee, no markup.</p>
      <label class="prow"><span>Per letter</span>${money('engraving.perLetter', (pr.engraving || {}).perLetter)}</label></div>
    <div class="pcard2"><h3>Deposit and terms</h3>
      <label class="prow"><span>Deposit to start an order, %<small>minimum for any order</small></span><span class="punit"><input class="in pin" type="number" min="0" max="100" step="1" inputmode="decimal" data-price="terms.deposit" value="${t.deposit ?? ''}" /><i>%</i></span></label>
      <label class="prow"><span>Deposit note</span><input class="in pin-text" type="text" maxlength="200" data-pstr="terms.depositNote" value="${esc(t.depositNote || '')}" placeholder="Full payment is welcome." /></label>
      <label class="prow"><span>Financing</span><input class="in pin-text" type="text" maxlength="200" data-pstr="terms.financing" value="${esc(t.financing || '')}" placeholder="Financing available in store." /></label>
      <div class="prule">${sw('data-pbool="terms.taxShipping"', t.taxShipping !== false && !!pr.terms, 'Say that tax and shipping are not included')}<p class="hint">Shown under every estimate and on the customer's page: "Sales tax and shipping not included · financing · deposit". Tax and shipping are never in the estimate.</p></div></div></div>`;
}

// ---------- Čitanje (Save) ----------
const num = (v) => (v === '' || v == null || !Number.isFinite(Number(v)) ? undefined : Number(v));
// Nizovi i objekti sa tabelama: opisi redova (veličina, mm, kind) ostaju iz sačuvanog ili podrazumijevanog reda, brojevi iz polja.
export function readExtra(root, saved) {
  const out = {};
  const get = (prefix) => [...root.querySelectorAll(`[data-price^="${prefix}."]`)].map((el) => ({ path: el.dataset.price.split('.').slice(1), v: num(el.value) })).filter((x) => x.v !== undefined);
  const mp = get('moissanite');
  const onEl = root.querySelector('[data-miss-on]');
  if (onEl || mp.length) {
    const m = { on: onEl ? onEl.checked : saved?.moissanite?.on !== false, chart: {}, fancy: {}, labor: {}, min: {} };
    const sf = saved?.moissanite?.fancy || {};
    for (const { path, v } of mp) {
      const [kind, a, b, c] = path;
      if (kind === 'chart') (m.chart[a] ||= {})[b] = v;
      else if (kind === 'fancy') { const row = ((m.fancy[a] ||= [])[Number(b)] ||= {}); row[c] = v; }
      else if (kind === 'labor' || kind === 'min') m[kind][a] = v;
    }
    for (const k of Object.keys(m.chart)) { const mm = Number(k.slice(1)) / 10; m.chart[k].kind = saved?.moissanite?.chart?.[k]?.kind || S.moissanite.chart[k]?.kind || moissKind(mm); }
    for (const sh of Object.keys(m.fancy)) {
      const base = sf[sh]?.length ? sf[sh] : S.moissanite.fancy[sh] || [];
      m.fancy[sh] = m.fancy[sh].map((row, i) => (row ? { size: base[i]?.size, mm: base[i]?.mm, ...(base[i]?.labor != null ? { labor: base[i].labor } : {}), ...row } : null)).filter((r) => r && r.size);
    }
    out.moissanite = m;
  } else if (saved?.moissanite) out.moissanite = saved.moissanite;
  const wp = get('weights');
  const wOn = root.querySelector('[data-w-on]');
  if (wOn || wp.length) {
    const sw0 = saved?.weights || {};
    const src = (k) => (Array.isArray(sw0[k]) && sw0[k].length ? sw0[k] : S.weights[k]);
    const w = { on: wOn ? wOn.checked : sw0.on !== false, earrings: [], ring: [], pendant: [], mult: {}, ringMult: {}, pendantLabor: {} };
    const rows = { earrings: {}, ring: {}, pendant: {} };
    for (const { path, v } of wp) {
      const [kind, a, b, c] = path;
      if (kind === 'earrings' || kind === 'ring') (rows[kind][a] ||= {})[b] = v;
      else if (kind === 'pendant') { const r = (rows.pendant[a] ||= { hollow: {}, solid: {} }); r[b][c] = v; }
      else if (kind === 'mult' || kind === 'ringMult' || kind === 'pendantLabor') w[kind][a] = v;
    }
    for (const kind of ['earrings', 'ring', 'pendant']) {
      const base = src(kind);
      w[kind] = Object.entries(rows[kind]).map(([i, r]) => ({ ...base[Number(i)], ...r, ...(kind === 'pendant' ? { hollow: r.hollow, solid: r.solid } : {}) })).filter((r) => (kind === 'pendant' ? r.in : r.style));
    }
    const def = root.querySelector('[data-pw-def]');
    w.pendantDefault = def ? def.value : sw0.pendantDefault === 'solid' ? 'solid' : 'hollow';
    out.weights = w;
  } else if (saved?.weights) out.weights = saved.weights;
  return out;
}
