// Pricing tab 27.11.2026: tabela dijamanata, pravila, ostali rad i cjenovnik sata se čuvaju i vraćaju (API, bez pregledača).
//   BASE=http://127.0.0.1:8871 node scripts/pricing-tab-check.mjs   (token iz .dev.vars; na kraju ispiše PORTAL= link)
import { readFileSync } from 'node:fs';
import { SUGGESTED_PRICING, DISTRICT_DIAMOND_CHART, DISTRICT_MOISSANITE, DISTRICT_WEIGHTS } from '../public/pricing.js';

const BASE = process.env.BASE || 'http://127.0.0.1:8871';
const TOKEN = readFileSync(new URL('../.dev.vars', import.meta.url), 'utf8').match(/^ADMIN_TOKEN=(.+)$/m)[1].trim();
const H = { 'x-admin-token': TOKEN, 'content-type': 'application/json' };
let fails = 0;
const ok = (c, m) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (!c) fails++; };
const j = async (r) => ({ status: r.status, body: await r.json().catch(() => ({})) });

const tag = Date.now().toString(36).slice(-4);
const client = (await fetch(`${BASE}/api/admin/clients`, { method: 'POST', headers: H, body: JSON.stringify({ name: `Pricing Tab Jewelers ${tag}` }) }).then(j)).body.client;
await fetch(`${BASE}/api/admin/forms`, { method: 'POST', headers: H, body: JSON.stringify({ clientId: client.id, template: 'custom-enquiry' }) });
await fetch(`${BASE}/api/admin/forms`, { method: 'POST', headers: H, body: JSON.stringify({ clientId: client.id, template: 'grillz' }) });
const link = (await fetch(`${BASE}/api/admin/clients/${client.id}/portal-link`, { method: 'POST', headers: H, body: '{}' }).then(j)).body.url;
const C = { 'x-portal-token': link.match(/k=([a-z0-9]+)/)[1], 'content-type': 'application/json' };

const put = await fetch(`${BASE}/api/portal/pricing`, { method: 'PUT', headers: C, body: JSON.stringify({ pricing: { ...SUGGESTED_PRICING, markup: 30 } }) }).then(j);
ok(put.status === 200, `Save cijena (${put.status} ${put.body.error || ''})`);
const pr = put.body.pricing || {};
ok(pr.diamonds?.on === true && Object.keys(pr.diamonds.chart || {}).length === 91, `tabela dijamanata sačuvana: ${Object.keys(pr.diamonds?.chart || {}).length} redova`);
ok(pr.diamonds?.chart?.m10?.ct === 0.005 && pr.diamonds?.chart?.m26?.ct === 0.07, 'karat na 4 decimale (1.0 mm = 0.005 ct)');
ok(JSON.stringify(pr.diamonds.chart) === JSON.stringify(DISTRICT_DIAMOND_CHART), 'svih 91 red identičan Excelu');
ok(pr.watch?.moissanite?.full === 2500 && pr.watch.moissanite.all === 2500 && pr.watch.moissanite.face === 800, 'cjenovnik sata sačuvan');
ok(pr.diamondRules?.vvs === 20 && pr.diamondRules?.paveMin === 75, 'pravila sačuvana');
ok(Object.keys(pr.settingExtra || {}).length === 8, 'ostali rad ugradnje sačuvan (8)');

// 1.12.2026 (District, Enriqueovi odgovori): novi ključevi moraju proći cleanPricing i ostati poslije Save-a.
ok(pr.markupGold === 55 && pr.markup === 30, 'markupGold 55 sačuvan, običan markup ostaje');
ok(pr.diamondRules?.fancy === 0 && pr.diamondRules?.certified === 40 && JSON.stringify(pr.diamondRules?.complexSettings) === '["invisible","tension"]', 'pravila dijamanata: fancy 0, certified 40, complexSettings');
ok(JSON.stringify(pr.moissanite?.chart) === JSON.stringify(DISTRICT_MOISSANITE.chart) && pr.moissanite.on === true, `moissanite tabela sačuvana (${Object.keys(pr.moissanite?.chart || {}).length} redova, identična)`);
ok(JSON.stringify(pr.moissanite?.fancy) === JSON.stringify(DISTRICT_MOISSANITE.fancy), 'moissanite fancy oblici sačuvani (11 oblika)');
ok(JSON.stringify(pr.moissanite?.labor) === JSON.stringify(DISTRICT_MOISSANITE.labor) && JSON.stringify(pr.moissanite?.min) === JSON.stringify(DISTRICT_MOISSANITE.min), 'moissanite rad i minimumi sačuvani (camelCase ključevi)');
ok(JSON.stringify(pr.grillz?.moissaniteSetting) === '{"invisible":166,"jumbo":150,"mosaic":150}' && !pr.grillz?.moissanitesetting, 'grillz.moissaniteSetting sačuvan (camelCase)');
ok(pr.grillz?.additions?.['weed cut'] === 10 && pr.grillz?.additions?.['pineapple cut'] === 10 && pr.grillz?.designs?.['weed cut'] === 10, 'weed i pineapple cut $10 po zubu (additions i designs)');
ok(pr.rush?.week1 === 500 && pr.rush?.week2 === 250, 'rush fees sačuvani');
ok(pr.terms?.deposit === 60 && pr.terms?.taxShipping === true && pr.terms?.depositNote === 'Full payment is welcome.' && pr.terms?.financing === 'Financing available in store.', 'uslovi (depozit, napomena, tax/shipping, financing) sačuvani');
ok(pr.watchRules?.includesWatch === true && pr.watchRules?.caseSizeFixed === true && pr.watchRules?.noMoissaniteOnGold === true, 'pravila sata sačuvana');
ok(JSON.stringify(pr.weights?.earrings) === JSON.stringify(DISTRICT_WEIGHTS.earrings) && JSON.stringify(pr.weights?.ring) === JSON.stringify(DISTRICT_WEIGHTS.ring) && JSON.stringify(pr.weights?.pendant) === JSON.stringify(DISTRICT_WEIGHTS.pendant), `težine sačuvane (${pr.weights?.earrings?.length} minđuša, ${pr.weights?.ring?.length} šankova prstena, ${pr.weights?.pendant?.length} privjesaka)`);
const same = (x, y) => JSON.stringify(Object.entries(x || {}).sort()) === JSON.stringify(Object.entries(y || {}).sort());
ok(same(pr.weights?.mult, DISTRICT_WEIGHTS.mult) && same(pr.weights?.ringMult, DISTRICT_WEIGHTS.ringMult) && pr.weights?.pendantLabor?.hollow === 350 && pr.weights?.pendantDefault === 'hollow', 'množioci i rad privjeska sačuvani');
ok(pr.offer?.discount === 0, 'offer.discount 0 sačuvan');
// Promjena po jedne nove vrijednosti u svakoj sekciji, Save, ponovo čitanje
const edit = structuredClone(pr);
edit.markupGold = 60; edit.diamondRules.certified = 45; edit.diamondRules.complexSettings = ['invisible', 'tension', 'halo'];
edit.moissanite.chart.m65.stone = 70; edit.moissanite.fancy.oval[1].stone = 75; edit.moissanite.labor.center = 40; edit.moissanite.min.bezelCenter = 55;
edit.grillz.moissaniteSetting.jumbo = 155; edit.rush.week1 = 450; edit.terms.deposit = 50; edit.terms.financing = 'Financing in store. Ask us.'; edit.watchRules.caseSizeFixed = false;
edit.weights.ring[0].base7 = 3.9; edit.weights.earrings[2].solid = 3.7; edit.weights.pendant[4].hollow['14k'] = 27; edit.weights.mult['18k'] = 1.09; edit.weights.pendantLabor.solid = 460; edit.weights.pendantDefault = 'solid';
const ed = (await fetch(`${BASE}/api/portal/pricing`, { method: 'PUT', headers: C, body: JSON.stringify({ pricing: edit }) }).then(j)).body.pricing || {};
const back = (await fetch(`${BASE}/api/portal/me`, { headers: C }).then(j)).body.pricing || {};
for (const [name, p] of [['Save', ed], ['osvježeno /me', back]]) {
  ok(p.markupGold === 60 && p.diamondRules?.certified === 45 && p.diamondRules?.complexSettings?.length === 3 && p.diamondRules.complexSettings[2] === 'halo', `${name}: markupGold, certified, complexSettings ostaju`);
  ok(p.moissanite?.chart?.m65?.stone === 70 && p.moissanite?.chart?.m65?.kind === 'center' && p.moissanite?.fancy?.oval?.[1]?.stone === 75 && p.moissanite?.labor?.center === 40 && p.moissanite?.min?.bezelCenter === 55, `${name}: moissanite tabela, oblici, rad, minimum ostaju`);
  ok(p.grillz?.moissaniteSetting?.jumbo === 155 && p.rush?.week1 === 450 && p.terms?.deposit === 50 && p.terms?.financing === 'Financing in store. Ask us.' && p.watchRules?.caseSizeFixed === false, `${name}: grillz po ugradnji, rush, uslovi, pravila sata ostaju`);
  ok(p.weights?.ring?.[0]?.base7 === 3.9 && p.weights?.earrings?.[2]?.solid === 3.7 && p.weights?.pendant?.[4]?.hollow?.['14k'] === 27 && p.weights?.mult?.['18k'] === 1.09 && p.weights?.pendantLabor?.solid === 460 && p.weights?.pendantDefault === 'solid', `${name}: težine, množioci, rad privjeska ostaju`);
}
// Nevaljane vrijednosti se odbace (negativno, tekst u broju, predugo)
const bad = structuredClone(pr);
bad.rush.week1 = -5; bad.terms.deposit = 150; bad.terms.depositNote = 'x'.repeat(500); bad.moissanite.chart.m65.stone = 'abc'; bad.weights.ring.push({ style: 'Bad', base7: -1 });
const bd = (await fetch(`${BASE}/api/portal/pricing`, { method: 'PUT', headers: C, body: JSON.stringify({ pricing: bad }) }).then(j)).body.pricing || {};
ok(bd.rush?.week1 === undefined && bd.terms?.deposit === 100 && bd.terms?.depositNote?.length === 200 && bd.moissanite?.chart?.m65?.stone === undefined && !bd.weights?.ring?.some((r) => r.style === 'Bad'), 'nevaljane vrijednosti odbačene (negativno, tekst, predugo, depozit najviše 100)');
await fetch(`${BASE}/api/portal/pricing`, { method: 'PUT', headers: C, body: JSON.stringify({ pricing: pr }) });

// Isključena tabela i čudni ključevi
const off = await fetch(`${BASE}/api/portal/pricing`, { method: 'PUT', headers: C, body: JSON.stringify({ pricing: { ...pr, diamonds: { on: false, chart: { ...pr.diamonds.chart, bad: { natural: 1 }, m999x: { lab: 2 } } } } }) }).then(j);
ok(off.body.pricing?.diamonds?.on === false && !off.body.pricing.diamonds.chart.bad && Object.keys(off.body.pricing.diamonds.chart).length === 91, 'prekidač isključen se čuva, nepoznati ključevi odbijeni');
await fetch(`${BASE}/api/portal/pricing`, { method: 'PUT', headers: C, body: JSON.stringify({ pricing: pr }) });

const me = await fetch(`${BASE}/api/portal/me`, { headers: C }).then(j);
ok(me.body.pricing?.diamonds?.on === true && me.body.pricing?.watch?.moissanite?.half === 1400, '/me vraća tabelu i sat');
console.log(fails ? `${fails} FAILED` : 'Pricing tab checks passed.');
console.log(`PORTAL=${link}`);
process.exit(fails ? 1 : 0);
