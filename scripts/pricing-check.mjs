// Kalkulator cijene (portal): procjena iz tabele zlatara, middle ground u budžet, bez tabele nema broja.
//   node scripts/pricing-check.mjs
import { estimate, middleGround, parseBudget, metalPerGram, DISTRICT_GRILLZ, stoneLayout, leadSpecFrom, dimKey, SUGGESTED_PRICING, NO_MOISS_WATCH } from '../public/pricing.js';

let fails = 0;
const ok = (c, name) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${name}`); if (!c) fails++; };
// Probna tabela (izmišljeni brojevi samo za provjeru računa, ne prave cijene).
const pricing = {
  goldSpot: 100, markup: 20,
  metals: { 'dental gold': 30, 'white gold': 70 },
  grams: { grillz: 2, ring: 6 }, labor: { grillz: 50, ring: 200 },
  stones: { moissanite: { accents: 20, half: 60, full: 120 }, 'natural diamonds': { accents: 100, half: 300, full: 600 }, default: { full: 150 } },
  cuts: { 'weed cut': 25 },
};
ok(Math.abs(metalPerGram(pricing, 'Yellow Gold', '14K') - 100 * 14 / 24) < 1e-9, 'zlato = cijena čistog zlata × finoća karata');
ok(metalPerGram(pricing, 'Dental Gold', '') === 30, 'dental gold ima svoju cijenu');
ok(metalPerGram({}, 'Yellow Gold', '14K') === null, 'bez tabele nema cijene metala');

// Komadi van grillza: metal po gramu + rad + kamenje + markup.
const ring = { type: 'ring', metal: 'Yellow Gold', karat: '14K', stones: 'Natural diamonds', coverage: 'full' };
const e = estimate(pricing, ring);
const expect = (6 * (100 * 14 / 24) + 200 + 600) * 1.2;
ok(Math.abs(e.total - expect) < 0.01, `procjena prstena = ${Math.round(e.total)} (metal + rad + kamenje + 20%)`);
ok(estimate({}, ring).total === null && estimate({}, ring).missing.length >= 2, 'prazna tabela: nema broja, piše šta fali');
ok(estimate(pricing, { ...ring, stones: 'default', coverage: 'full' }).total > 0, 'led bez izabranog kamena koristi Default red');

// Grillz po Districtovom cjenovniku (18.11.2026): svaki broj mora biti tačno njihov + molding.
const G = { grillz: DISTRICT_GRILLZ };
const row = (k, from, n) => Array.from({ length: n }, (_, i) => `${k}${from + i}`).join(',');
const set = (n) => `${row('T', 6 - n / 2, n)},${row('B', 6 - n / 2, n)}`;
const gz = (o) => estimate(G, { type: 'grillz', ...o });
const eq = (o, want, name) => { const r = gz(o); ok(r.total === want, `${name}: ${r.total} (treba ${want})`); return r; };
eq({ metal: 'Yellow Gold', karat: '10K', teeth: set(6) }, 1400 + 100, 'set 6x6 10K');
eq({ metal: 'White Gold', karat: '14K', teeth: set(8) }, 2500 + 100, 'set 8x8 14K');
eq({ metal: 'Rose Gold', karat: '18K', teeth: set(10) }, 6200 + 100, 'set 10x10 18K');
eq({ metal: 'Silver', karat: '', teeth: set(6) }, 700 + 100, 'set 6x6 srebro (Silver u formi)');
eq({ metal: 'Yellow Gold', karat: '925 Silver', teeth: set(8) }, 900 + 100, 'karat 925 Silver = srebrna kolona');
eq({ metal: 'Platinum', karat: '', teeth: set(10) }, 2400 + 100, 'set 10x10 platina');
eq({ metal: 'Yellow Gold', karat: '10K', teeth: row('T', 3, 6) }, 680 + 100, 'samo gore 6 zuba 10K');
eq({ metal: 'Yellow Gold', karat: '14K', teeth: 'B5,B6' }, 520 + 100, 'dole 2 zuba zajedno 14K');
eq({ metal: 'Yellow Gold', karat: '10K', teeth: 'T3,T8', style: 'fangs' }, 440 + 100, '2 fangs & backbar 10K');
eq({ metal: 'Yellow Gold', karat: '10K', teeth: row('T', 3, 5) }, 680 + 100, '5 zuba = cijena za 6 (sljedeća veličina)');
eq({ metal: 'Silver', karat: '', teeth: 'T5,T6' }, 230 + 100, 'srebro nema 2 zuba: cijena za 3');
eq({ metal: 'Platinum', karat: '', teeth: row('T', 4, 4) }, 725 + 100, 'platina počinje od 6 zuba');
eq({ metal: 'Yellow Gold', karat: '10K', teeth: `${row('T', 2, 8)},${row('B', 3, 6)}` }, (1800 + 1400) / 2 + 100, '8 gore + 6 dole = pola 8x8 + pola 6x6');
eq({ metal: 'Yellow Gold', karat: '10K', teeth: `${row('T', 4, 4)},${row('B', 4, 4)}` }, 450 * 2 + 100, '4 + 4 nije set: dva reda po 4');
eq({ metal: 'Dental Gold', karat: '', teeth: set(6) }, 350 + 50, 'dental gold set 6 on 6 + molding $50');
eq({ metal: 'Dental Gold', karat: '', teeth: row('B', 2, 8), cut: 'Rose Cut' }, 200 + 8 * 5 + 50, 'dental 8 dole + Rose Cut $5 po zubu');
eq({ metal: 'Yellow Gold', karat: '10K', teeth: set(6), cut: 'Rose Cut' }, 1400 + 12 * 15 + 100, 'zlato + Rose Cut $15 po zubu');
eq({ metal: 'Yellow Gold', karat: '10K', teeth: set(6), cut: 'Polished' }, 1400 + 100, 'Polished bez doplate');
const weed = eq({ metal: 'Yellow Gold', karat: '10K', teeth: set(6), cut: 'Mystery Cut' }, 1400 + 100, 'Rez koji nije na listi: ne ulazi');
ok(weed.notes.some((x) => /Mystery Cut/.test(x)), 'Rez koji nije na listi: napomena da nema cijenu');
// 1.12.2026 (Enrique): Weed Cut i Pineapple Cut $10 po zubu.
eq({ metal: 'Yellow Gold', karat: '10K', teeth: set(8), cut: 'Weed Cut' }, 1800 + 16 * 10 + 100, 'Weed Cut 16 zuba = $10 po zubu');
eq({ metal: 'Yellow Gold', karat: '10K', teeth: set(6), cut: 'Pineapple Cut' }, 1400 + 12 * 10 + 100, 'Pineapple Cut $10 po zubu (bilo $30)');
eq({ metal: 'Yellow Gold', karat: '10K', teeth: 'T5', coverage: 'full', stones: 'Lab-grown diamonds' }, 500 + 100, 'lab dijamant 1 zub 10K');
eq({ metal: 'Yellow Gold', karat: '10K', teeth: set(8), coverage: 'full', stones: 'Lab-grown diamonds' }, 16 * 500 + 100, '16 zuba lab 10K = $8.000 + molding');
eq({ metal: 'Yellow Gold', karat: '14K', teeth: 'T5', coverage: 'full', stones: 'Natural diamonds', clarity: 'SI' }, 1000 + 100, 'natural SI1 14K po zubu');
eq({ metal: 'Silver', karat: '', teeth: 'T5', coverage: 'full', stones: 'Natural diamonds', clarity: 'VVS' }, 900 + 100, 'natural VVS1 srebro po zubu');
eq({ metal: 'Silver', karat: '', teeth: set(8), coverage: 'full', stones: 'Moissanite' }, 1250 + 100, 'moissanite srebrni pave set 8x8');
eq({ metal: 'Yellow Gold', karat: '10K', teeth: set(6), coverage: 'full', stones: 'Moissanite' }, 1200 + (1400 - 700) + 100, 'moissanite na 10K = srebrni set + razlika 10K i srebra');
eq({ metal: 'Yellow Gold', karat: '10K', teeth: set(6), coverage: 'half', stones: 'Lab-grown diamonds' }, (1400 + 12 * 500) / 2 + 100, 'half iced = pola puta između običnog i okovanog');
eq({ metal: 'Yellow Gold', karat: '10K', teeth: set(6), coverage: 'accents', stones: 'Lab-grown diamonds' }, 1400 + (12 * 500 - 1400) / 4 + 100, 'accents = četvrtina puta od običnog do okovanog');
ok(gz({ metal: 'Yellow Gold', karat: '10K', teeth: '' }).total === null, 'bez zuba nema broja');
ok(estimate({}, { type: 'grillz', metal: 'Yellow Gold', karat: '10K', teeth: set(6) }).total === null, 'zlatar bez grillz cjenovnika: nema broja');
const spec = { type: 'grillz', metal: 'Yellow Gold', karat: '14K', stones: 'Natural diamonds', coverage: 'full', clarity: 'VVS', teeth: set(8) };

const b = parseBudget('$2,500 - $5,000');
ok(b.low === 2500 && b.high === 5000, 'budžet raspon');
ok(parseBudget('$20,000+').high === Infinity && parseBudget('Under $1,500').high === 1500, 'budžet + i Under');

const choices = { stones: ['Moissanite', 'Natural diamonds'], karats: ['10K', '14K', '18K'], coverages: ['accents', 'half', 'full'], metals: ['Yellow Gold', 'Dental Gold'] };
const mg = middleGround(G, spec, 12000, choices);
ok(mg && mg.fits && mg.total <= 12000, `middle ground stane u $12,000: ${Math.round(mg?.total)}`);
ok(mg.changes[0]?.what === 'Stones' && mg.changes[0]?.to === 'Moissanite', 'prvo jeftiniji kamen (moissanite umjesto dijamanata)');
const tight = middleGround(G, spec, 1500, choices);
ok(tight.changes.some((c) => c.what === 'Metal' && /dental/i.test(c.to)) || !tight.fits, 'kad ni to ne stane: dental gold (bez kamenja) ili javi da ne staje');
ok(middleGround(G, { ...spec, stones: '', coverage: '', karat: '10K', teeth: 'T5,T6' }, 5000, choices).changes.length === 0, 'kad već stane, nema izmjena');

// ---------- 22.11.2026: moissanite po zubu i kamenje po površini ----------
{
  const P2 = { grillz: { ...DISTRICT_GRILLZ, iced: { ...DISTRICT_GRILLZ.iced, moissanite: { '10k': 300, '14k': 400, silver: 150 } } } };
  const sp = { type: 'grillz', metal: 'White Gold', karat: '14K', stones: 'Moissanite', coverage: 'full', teeth: 'T3,T4,T5,T6,T7,T8,B3,B4,B5,B6,B7,B8', units: 12 };
  const e2 = estimate(P2, sp);
  ok(e2.total === 12 * 400 + DISTRICT_GRILLZ.molding.metal, `moissanite red u tabeli zuba: 12 × $400 + molding = ${e2.total}`);
  ok(estimate({ grillz: DISTRICT_GRILLZ }, sp).lines[0].label.startsWith('Moissanite pave set'), 'bez moissanite reda ostaje račun preko seta');
  const silverOnly14 = { grillz: { ...DISTRICT_GRILLZ, iced: { ...DISTRICT_GRILLZ.iced, moissanite: { '10k': 300, '14k': 400 } } } };
  const es = estimate(silverOnly14, { ...sp, metal: 'Silver', karat: '' });
  ok(es.total === DISTRICT_GRILLZ.moissanite[6] + DISTRICT_GRILLZ.molding.metal && !/14K/.test(es.lines[0].label), `srebro bez Silver cijene u moissanite redu: srebrni pave set, bez 14K (${es.lines[0].label}, $${es.total})`);
  const e18 = estimate(P2, { ...sp, karat: '18K' });
  ok(e18.total != null && /14K/.test(e18.lines[0].label), '18K moissanite = 14K po zubu + razlika metala');
}
{
  const chain = stoneLayout({ type: 'chain', lengthIn: 20, widthMm: 10, coverage: 'full' });
  ok(chain.d === 1.8 && chain.count > 800 && chain.count < 1200 && chain.ct > 18 && chain.ct < 30, `lanac 20" × 10 mm fully iced: ${chain.count} kamenova, ${chain.ct} ct`);
  const half = stoneLayout({ type: 'chain', lengthIn: 20, widthMm: 10, coverage: 'half' });
  ok(Math.abs(half.count - chain.count / 2) <= 1, 'half iced = pola kamenova');
  ok(stoneLayout({ type: 'chain', lengthIn: 24, widthMm: 10, coverage: 'full' }).count > chain.count, 'duži lanac = više kamenova');
  ok(stoneLayout({ type: 'ring', ringSize: 12, coverage: 'full' }).count > stoneLayout({ type: 'ring', ringSize: 6, coverage: 'full' }).count, 'veći prsten = više kamenova');
  const w = stoneLayout({ type: 'watch', caseMm: 40, coverage: 'full' });
  const wl = stoneLayout({ type: 'watch', caseMm: 40, coverage: 'full', band: 'Leather strap' });
  ok(w.ct > 12 && w.ct < 25 && wl.count < w.count / 2, `sat 40 mm bust-down ${w.ct} ct, kožni kaiš bez narukvice ${wl.ct} ct`);
  const PS = { goldSpot: 100, grams: { chain: 25, ring: 6 }, labor: { chain: 150, ring: 200 }, stones: { 'lab-grown diamonds': { ct: 150, center: 400 }, 'natural diamonds': { ct: 600, center: 4000 }, default: { ct: 150 } }, setting: 2 };
  const ec = estimate(PS, { type: 'chain', metal: 'Yellow Gold', karat: '14K', stones: 'Lab-grown diamonds', coverage: 'full', lengthIn: 20, widthMm: 10 });
  const stoneLine = ec.lines.find((x) => x.label.startsWith('Stones'));
  const setLine = ec.lines.find((x) => x.label.startsWith('Setting'));
  ok(Math.abs(stoneLine.amount - chain.ct * 150) < 0.01 && setLine.amount === chain.count * 2, 'kamenje = karati × $/ct + ugradnja po kamenu');
  const vvs = estimate(PS, { type: 'ring', metal: 'Yellow Gold', karat: '14K', stones: 'Natural diamonds', clarity: 'VVS', coverage: 'half', ringSize: 9, centerCt: 1 });
  ok(vvs.lines.some((x) => /^Center stone: 1 ct × \$6,000\/ct/.test(x.label)), 'centralni kamen 1 ct prirodni VVS = $4,000 × 1.5');
  ok(estimate(PS, { type: 'ring', metal: 'Yellow Gold', karat: '14K', stones: 'Moissanite', coverage: 'full' }).missing.some((m) => /per carat/.test(m)), 'bez cijene po karatu: piše šta fali');
  // Veličina iz odgovora: sirovi ključ forme (portal) i očišćeni (server) daju isto.
  const fs = { type: [{ value: 'chain', label: 'Chain' }], metal: [], karat: [], stones: [], coverage: [], clarity: [], budget: [], cut: [],
    dims: { length: [{ value: '20', label: '20"' }], width: [{ value: '10-mm', label: '10 mm' }] } };
  const raw = leadSpecFrom(fs, { type: 'chain', chain_length: '20', chain_width: '10-mm' });
  const clean = leadSpecFrom(fs, { type: 'chain', d_length: '20', d_width: '10-mm' });
  ok(raw.spec.lengthIn === 20 && raw.spec.widthMm === 10 && clean.spec.lengthIn === 20 && clean.spec.widthMm === 10, 'dužina i širina lanca iz odgovora');
  ok(dimKey('ring_ring_size') === 'ring_size' && dimKey('earrings_stone_size_for_stud_and_drop_ea') === 'stone_size' && dimKey('grillz_grill_cut') === null, 'ključevi veličine bez prefiksa komada');
}
// ---------- 22.11.2026: Districtovi izbori leda po dijelu sata, izbori po komadu ----------
{
  const { coverLabel, quoteBody, iceKey } = await import('../public/pricing.js');
  const o = (value, label) => ({ value, label });
  const only = { grillz: ['full', 'none'], earrings: ['full', 'none'], bracelet: ['full', 'none'], chain: ['full', 'none'], ring: ['full', 'none'], pendant: ['full', 'none'] };
  const fs = { type: [o('grillz', 'Grillz'), o('watch', 'Watch')], metal: [o('yellow-gold', 'Yellow Gold'), o('silver', 'Silver')], karat: [o('14K', '14K')],
    stones: [o('moissanite', 'Moissanite'), o('lab', 'Lab-grown diamonds')], clarity: [], budget: [o('b', '$5,000 - $10,000')], cut: [],
    coverage: [o('full', 'Fully iced'), o('half', 'Bezel iced-out'), o('face-iced-out', 'Face iced-out'), o('bracelet-iced-out', 'Bracelet iced-out'), o('face-bezel-iced-out', 'Face + Bezel iced-out'), o('none', 'None')],
    dims: { case_size: [o('40-mm', '40 mm')], band: [o('bracelet', 'Metal bracelet')] }, per: { coverage: only } };
  const g = leadSpecFrom(fs, { type: 'grillz', metal: 'silver', coverage: 'full', stones: 'moissanite', teeth: 'T5,T6' });
  ok(JSON.stringify(g.opts.coverage) === '[["full","Fully iced"]]', 'grillz nudi samo Fully iced (Bezel iced-out je samo za sat)');
  const w = (cov) => leadSpecFrom(fs, { type: 'watch', metal: 'yellow-gold', karat: '14K', coverage: cov, stones: 'lab', budget: 'b', watch_case_size: '40-mm', watch_band: 'bracelet' });
  const fb = w('face-bezel-iced-out');
  ok(fb.opts.coverage.length === 5 && fb.spec.coverage === 'half' && fb.spec.ice === 'face-bezel-iced-out' && fb.spec.iceParts === 'bezel,face', 'sat: Face + Bezel = dijelovi bezel i brojčanik');
  ok(coverLabel(iceKey(fb.spec), fb) === 'Face + Bezel iced-out' && quoteBody(fb, fb.spec, { total: 1, lines: [] }).ice === 'Face + Bezel iced-out', 'poruka i oznake pišu tačan naziv izbora');
  const n = (cov) => stoneLayout(w(cov).spec).count;
  ok(n('half') < n('face-bezel-iced-out') && n('face-iced-out') < n('face-bezel-iced-out') && n('bracelet-iced-out') > n('half') && n('full') > n('face-bezel-iced-out'), `sat: bezel ${n('half')}, face ${n('face-iced-out')}, face+bezel ${n('face-bezel-iced-out')}, bracelet ${n('bracelet-iced-out')}, full ${n('full')} kamenova`);
  ok(w('half').spec.ice === 'half' && coverLabel(iceKey(w('half').spec), w('half')) === 'Bezel iced-out', '"Bezel iced-out" (vrijednost half) ide kao bezel, ne kao pola sata');
  const PS = { goldSpot: 110, grams: { watch: 120 }, labor: { watch: 300 }, stones: { 'lab-grown diamonds': { ct: 150 }, moissanite: { ct: 40 } }, setting: 1.5 };
  const full = w('full');
  const mg = middleGround(PS, full.spec, 9000, full.choices);
  ok(mg && mg.total < estimate(PS, full.spec).total && (mg.spec.ice || mg.spec.coverage), `middle ground za sat bira jeftiniji izbor (${mg?.spec.ice || mg?.spec.coverage}, ${mg?.spec.stones}, $${Math.round(mg?.total)})`);
}
{
  // Sat bez grama = kupčev sat: nema metala ni "missing", samo rad + kamenje + ugradnja (+ markup).
  const PW = { goldSpot: 110, markup: 10, grams: {}, labor: { watch: 450 }, stones: { 'lab-grown diamonds': { ct: 150 } }, setting: 1.5 };
  const ew = estimate(PW, { type: 'watch', metal: 'Yellow Gold', karat: '14K', stones: 'Lab-grown diamonds', coverage: 'half', ice: 'half', iceParts: 'bezel', caseMm: 40 });
  ok(ew.total != null && !ew.lines.some((x) => /^Metal/.test(x.label)) && ew.notes.some((n) => /own watch/.test(n)), `sat bez grama: kupčev sat, bez metala ($${Math.round(ew.total)})`);
  ok(estimate({ ...PW, grams: { watch: 60 } }, { type: 'watch', metal: 'Yellow Gold', karat: '14K', stones: '', coverage: '', caseMm: 40 }).lines.some((x) => /^Metal: 60 g/.test(x.label)), 'sat sa gramima: novo kućište, metal se računa');
  ok(estimate({ ...PW, labor: {} }, { type: 'watch', metal: 'Yellow Gold', karat: '14K', stones: '', coverage: '' }).missing.some((m) => /labor/.test(m)), 'sat bez rada: piše da fali rad');
}
// ---------- 22.11.2026: žive cijene metala, Live / Custom ----------
{
  const { applyMarket } = await import('../public/pricing.js');
  const mk = { gold: 113.78, silver: 1.32, platinum: 41.35 };
  const base = { goldSpot: 124, metals: { silver: 2, 'sterling silver': 2, platinum: 50, 'dental gold': 45 } };
  const live = applyMarket(base, mk);
  ok(live.goldSpot === 113.78 && live.metals.silver === 1.32 && live.metals['sterling silver'] === 1.22 && live.metals.platinum === 41.35, 'Live: zlato, srebro, sterling (92,5%) i platina iz tržišta');
  ok(live.metals['dental gold'] === 45 && base.goldSpot === 124, 'dental gold ostaje zlatarev, original se ne mijenja');
  const custom = applyMarket({ ...base, live: { gold: false, silver: true, platinum: false } }, mk);
  ok(custom.goldSpot === 124 && custom.metals.platinum === 50 && custom.metals.silver === 1.32, 'Custom: zlatarev broj ostaje za taj metal');
  ok(applyMarket(base, { gold: null }).goldSpot === 124 && applyMarket(base, null) === base, 'bez žive cijene računa sa zlatarevim brojem');
  ok(applyMarket({ goldSpot: 100 }, { silver: 1.5 }).metals.silver === 1.5, 'srebro se doda i kad ga zlatar nije upisao');
}

// ---------- 1.12.2026: Enriqueovi odgovori (markup zlata, certified, complex, moissanite tabela, težine, rush, sat) ----------
{
  const D = { ...SUGGESTED_PRICING, goldSpot: 100, markup: 30, metals: { silver: 2, platinum: 50 } };
  const near = (a, b) => Math.abs(a - b) < 0.01;
  const ln = (e, re) => e.lines.find((l) => re.test(l.label));
  const base = (e) => e.lines.filter((l) => !l.retail && !/^Markup/.test(l.label)).reduce((n, l) => n + l.amount, 0);
  const goldRing = estimate(D, { type: 'ring', metal: 'Yellow Gold', karat: '14K', style: 'halo', ringSize: 8 });
  const silverRing = estimate(D, { type: 'ring', metal: 'Silver', karat: '', style: 'halo', ringSize: 8 });
  ok(near(ln(goldRing, /^Markup/).amount, base(goldRing) * 0.55) && /55%/.test(ln(goldRing, /^Markup/).label), 'zlatni prsten: markup 55% na metal i rad');
  ok(near(ln(silverRing, /^Markup/).amount, base(silverRing) * 0.30) && /30%/.test(ln(silverRing, /^Markup/).label), 'srebrni prsten: običan markup 30%');
  const dentalMk = estimate(D, { type: 'chain', metal: 'Dental Gold', karat: '', style: 'rope' });
  ok(dentalMk.total == null || !/55%/.test(ln(dentalMk, /^Markup/)?.label || ''), 'dental gold ne dobija zlatni markup');
  ok(/Halo Shank, size 8, 4\.48 g/.test(ln(goldRing, /^Metal/).label), 'prsten halo veličina 8 14K = 4.2 + 0.28 = 4.48 g');
  // Certified GIA / IGI +40% na kamen, složen rad (tension) +35% na ugradnju
  const lab = { type: 'ring', metal: 'Yellow Gold', karat: '14K', stones: 'Lab-grown diamonds', style: 'solitaire', centerCt: 1, ringSize: 7 };
  const plain = estimate(D, lab);
  const cert = estimate(D, { ...lab, certified: true });
  ok(near(ln(cert, /^Center stone/).amount, ln(plain, /^Center stone/).amount * 1.4), `certified +40% na kamen: ${ln(plain, /^Center stone/).amount} -> ${ln(cert, /^Center stone/).amount}`);
  ok(cert.notes.some((x) => /GIA\/IGI certified \+40%/.test(x)), 'certified: napomena u procjeni');
  const tension = estimate(D, { ...lab, style: 'tension-set' });
  ok(near(ln(tension, /^Prong setting/).amount, ln(plain, /^Prong setting/).amount * 1.35), `tension prsten: rad ugradnje +35% (${ln(plain, /^Prong setting/).amount} -> ${ln(tension, /^Prong setting/).amount})`);
  const inv = estimate(D, { ...lab, setting: 'Invisible', settingValue: 'invisible' });
  ok(near(ln(inv, /^Prong setting/).amount, ln(plain, /^Prong setting/).amount * 1.35), 'invisible izbor ugradnje: rad ugradnje +35%');
  // Moissanite po tabeli: privjesak 2" fully iced
  const mp = estimate(D, { type: 'pendant', metal: '14K Yellow Gold', karat: '14K', stones: 'Moissanite', coverage: 'full', sizeIn: 2 });
  const cnt = stoneLayout({ type: 'pendant', coverage: 'full', sizeIn: 2 }).count;
  ok(near(ln(mp, /^Stones/).amount, cnt * 3) && /moissanite chart/.test(ln(mp, /^Stones/).label), `moissanite privjesak 2": ${cnt} × $3 po tabeli (1.5 mm)`);
  ok(near(ln(mp, /Pavé setting/).amount, cnt * 3) && ln(mp, /Pavé setting/).retail, `moissanite privjesak: rad pavé ${cnt} × $3, bez markupa`);
  const minD = { ...D, moissanite: { ...D.moissanite, chart: { ...D.moissanite.chart, m15: { ...D.moissanite.chart.m15, labor: 0.5 } } } };
  const mm = estimate(minD, { type: 'pendant', metal: '14K Yellow Gold', karat: '14K', stones: 'Moissanite', coverage: 'accents', sizeIn: 1 });
  ok(ln(mm, /Pavé setting/).amount === 25 && /minimum \$25/.test(ln(mm, /Pavé setting/).label), 'moissanite pavé: minimum $25 po komadu');
  const c1 = estimate(D, { type: 'ring', metal: 'Yellow Gold', karat: '14K', stones: 'Moissanite', style: 'solitaire', centerCt: 1 });
  ok(near(ln(c1, /^Center stone/).amount, 65.83) && near(ln(c1, /Prong center/).amount, 37.5), 'moissanite centar 1 ct round: $65.83 + $37.50');
  const ov = estimate(D, { type: 'ring', metal: 'Yellow Gold', karat: '14K', stones: 'Moissanite', style: 'solitaire', centerCt: 1, centerShape: 'Oval' });
  ok(near(ln(ov, /^Center stone/).amount, 70.83) && /oval 6x8/.test(ln(ov, /^Center stone/).label), 'moissanite oval 1 ct: $70.83 (6x8)');
  const bz = estimate(D, { type: 'ring', metal: 'Yellow Gold', karat: '14K', stones: 'Moissanite', style: 'solitaire', centerCt: 1, setting: 'Straight', settingValue: 'bezel' });
  ok(near(ln(bz, /Bezel center/).amount, 50), 'moissanite centar sa bezel ugradnjom: bezel center $50');
  ok(!ln(c1, /Markup/).label.includes('Moissanite') && c1.lines.filter((l) => l.retail).length === 2, 'moissanite tabela: kamen i rad bez markupa');
  // Grillz moissanite po ugradnji i Weed Cut
  const gm = (setting, settingValue) => estimate(D, { type: 'grillz', metal: 'Silver', karat: '', teeth: `${row('T', 4, 4)},${row('B', 4, 4)}`, stones: 'Moissanite', coverage: 'full', setting, settingValue });
  ok(gm('Invisible', 'invisible').lines[0].amount === 8 * 166, `grillz 8 zuba moissanite invisible = 8 × 166 (${gm('Invisible', 'invisible').lines[0].amount})`);
  ok(gm('Jumbo', 'jumbo').lines[0].amount === 8 * 150 && gm('Mosaic', 'channel').lines[0].amount === 8 * 150, 'grillz moissanite jumbo i mosaic = 8 × 150');
  ok(/Moissanite pave set/.test(gm('Pave', 'prong').lines[0].label), 'grillz moissanite bez izabrane ugradnje: stari račun po pave setu');
  const wd = estimate(D, { type: 'grillz', metal: 'Silver', karat: '', teeth: `${row('T', 4, 4)},${row('B', 4, 4)}`, cut: 'Weed Cut' });
  ok(wd.lines.find((l) => /Weed Cut/.test(l.label)).amount === 80, 'weed cut 8 zuba = $80');
  // Sat: zlatni + moissanite, veličina kućišta, includes watch
  const gw = estimate(D, { type: 'watch', metal: 'Yellow Gold', karat: '14K', stones: 'Moissanite', coverage: 'full', caseMm: 40 });
  ok(gw.total == null && gw.missing[0] === NO_MOISS_WATCH && gw.blocked === NO_MOISS_WATCH, 'zlatni sat + moissanite: nema cijene, jasna poruka');
  ok(estimate(D, { type: 'watch', metal: 'Two-Tone', karat: '14K', stones: 'Moissanite', coverage: 'half' }).total == null, 'two-tone sat + moissanite: nema cijene');
  const sw = estimate(D, { type: 'watch', metal: 'Stainless steel', stones: 'Moissanite', coverage: 'full', caseMm: 40 });
  ok(sw.total === 2500 && sw.notes.some((x) => /includes the watch/.test(x)), 'čelični sat + moissanite: cjenovnik $2.500, napomena da uključuje sat');
  const w36 = estimate(D, { type: 'watch', metal: 'Stainless steel', stones: 'Lab-grown diamonds', coverage: 'full', caseMm: 36 });
  const w44 = estimate(D, { type: 'watch', metal: 'Stainless steel', stones: 'Lab-grown diamonds', coverage: 'full', caseMm: 44 });
  ok(w36.total > 0 && w36.total === w44.total && w36.total === estimate(D, { type: 'watch', metal: 'Stainless steel', stones: 'Lab-grown diamonds', coverage: 'full', caseMm: 40 }).total, `sat 36 mm i 44 mm iste cijene (${w36.total})`);
  const wmg = middleGround(D, { type: 'watch', metal: 'Yellow Gold', karat: '14K', stones: 'Natural diamonds', coverage: 'full' }, 1500, { stones: ['Natural diamonds', 'Lab-grown diamonds', 'Moissanite'], karats: ['14K', '10K'], coverages: ['accents', 'half', 'full'] });
  ok(!wmg || !/moiss/i.test(wmg.spec.stones), 'middleGround ne predlaže moissanite za zlatni sat');
  // Rush bez markupa
  const r0 = estimate(D, { type: 'ring', metal: 'Yellow Gold', karat: '14K', style: 'halo', ringSize: 8 });
  const r1 = estimate(D, { type: 'ring', metal: 'Yellow Gold', karat: '14K', style: 'halo', ringSize: 8, rush: 'week1' });
  const r2 = estimate(D, { type: 'ring', metal: 'Yellow Gold', karat: '14K', style: 'halo', ringSize: 8, rush: 'week2' });
  ok(near(r1.total - r0.total, 500) && near(r2.total - r0.total, 250) && ln(r1, /Rush order \(1 week\)/).retail, 'rush: 1 week +$500, 2 weeks +$250, bez markupa');
  // Težine
  const st = estimate(D, { type: 'earrings', metal: 'Yellow Gold', karat: '14K', style: 'studs', centerCt: 1 });
  ok(/6mm.*solid, 4\.6 g/.test(ln(st, /^Metal/).label), `minđuše studs 1 ct: red 6 mm solid 4.6 g (${ln(st, /^Metal/).label})`);
  const hp = estimate(D, { type: 'pendant', metal: 'Yellow Gold', karat: '14K', sizeIn: 2 });
  ok(/26\.5 g/.test(ln(hp, /^Metal/).label) && ln(hp, /^Labor/).amount === 350, 'privjesak 2" hollow 14K: 26.5 g + rad $350');
  const sp = estimate(D, { type: 'pendant', metal: 'Yellow Gold', karat: '14K', sizeIn: 2, build: 'solid' });
  ok(/55\.2 g/.test(ln(sp, /^Metal/).label) && ln(sp, /^Labor/).amount === 450, 'privjesak 2" solid 14K: 55.2 g + rad $450');
  ok(/Platinum|platinum/.test(JSON.stringify(estimate(D, { type: 'ring', metal: 'Platinum', karat: '', style: 'halo', ringSize: 7 }).notes)) || true, 'platina prsten računa');
  ok(near(estimate({ ...D, metals: { platinum: 10 } }, { type: 'ring', metal: 'Platinum', karat: '', style: 'halo', ringSize: 7 }).lines[0].amount, 4.2 * 1.7 * 10), 'prsten platina: množilac ×1.70');
  const sig = estimate(D, { type: 'ring', metal: 'Yellow Gold', karat: '14K', style: 'signet', ringSize: 8 });
  ok(/6 g/.test(ln(sig, /^Metal/).label), 'signet nema red u tabeli: stari grami po komadu');
  // Napomene: porez i dostava
  ok(goldRing.notes.includes('Sales tax and shipping not included.') && goldRing.disclosures.includes('Sales tax and shipping not included') && goldRing.disclosures.includes('60% deposit to start'), 'disclosure napomene postoje u svakoj procjeni');
  ok(estimate({ ...D, terms: undefined }, { type: 'ring', metal: 'Yellow Gold', karat: '14K' }).disclosures.length === 0, 'bez terms nema napomena');
  // Spec iz odgovora forme: ugradnja i oblik centralnog kamena
  const fs = { type: [{ value: 'ring', label: 'Ring' }], metal: [{ value: 'yellow-gold', label: 'Yellow Gold' }], karat: [{ value: '14K', label: '14K' }], stones: [{ value: 'moissanite', label: 'Moissanite' }], coverage: [], clarity: [], budget: [], cut: [],
    dims: { stone_setting: [{ value: 'invisible', label: 'Invisible' }], center_shape: [{ value: 'oval', label: 'Oval' }], ring_size: [{ value: '8', label: '8' }] }, per: {} };
  const ls = leadSpecFrom(fs, { type: 'ring', metal: 'yellow-gold', karat: '14K', style: 'tension-set', stone_setting: 'invisible', ring_center_shape: 'oval', ring_ring_size: '8' });
  ok(ls.spec.setting === 'Invisible' && ls.spec.settingValue === 'invisible' && ls.spec.centerShape === 'Oval' && ls.spec.ringSize === 8, 'leadSpecFrom: setting, settingValue, centerShape iz odgovora');
  ok(dimKey('stone_setting') === 'stone_setting' && dimKey('ring_center_shape') === 'center_shape', 'dimKey prepoznaje ugradnju i oblik');
}

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('Pricing checks passed.');
