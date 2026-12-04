// Metal movement upozorenja timu (4.12.2026): SMS preko Quo-a na brojeve radnje + tag `jl metal alert` u GHL-u.
// Traži lažne servere i .dev.vars (MARKET_BASE, YAHOO_BASE -> mock-metals; QUO_BASE -> mock-quo; GHL_BASE -> mock-ghl):
//   node scripts/mock-metals.mjs 8898 & node scripts/mock-quo.mjs 8911 & node scripts/mock-ghl.mjs 8909 &
//   BASE=http://127.0.0.1:8826 node scripts/metal-team-check.mjs
import { readFileSync } from 'node:fs';
import { usE164, cleanMetalNotify, metalNotify, metalAlertText } from '../src/metals.js';

const BASE = process.env.BASE || 'http://127.0.0.1:8826';
const MOCK = process.env.MOCK || 'http://127.0.0.1:8898';
const QUO = process.env.QUO || 'http://127.0.0.1:8911';
const GHL = process.env.GHL || 'http://127.0.0.1:8909';
const TOKEN = readFileSync(new URL('../.dev.vars', import.meta.url), 'utf8').match(/^ADMIN_TOKEN=(.+)$/m)[1].trim();
const H = { 'x-admin-token': TOKEN, 'content-type': 'application/json' };
let fails = 0;
const ok = (c, m) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (!c) fails++; };
const j = async (r) => ({ status: r.status, body: await r.json().catch(() => ({})) });
const mock = (q) => fetch(`${MOCK}/set?${q}`).then((r) => r.json());
const quo = () => fetch(`${QUO}/_state`).then((r) => r.json());
const ghl = () => fetch(`${GHL}/_state`).then((r) => r.json());

// ---- Čiste funkcije ----
ok(usE164('720 500 6398') === '+17205006398' && usE164('(720) 422-1911') === '+17204221911' && usE164('+1 720-500-6398') === '+17205006398' && usE164('123') === null && usE164('020 500 6398') === null, 'usE164: US brojevi u raznim oblicima, loši odbijeni');
const cn = cleanMetalNotify({ sms: '720 500 6398, (720) 422-1911\n7205006398', ghl: true });
ok(cn.sms.length === 2 && cn.sms[0] === '+17205006398' && cn.ghl === true, 'cleanMetalNotify: zarez i novi red, duplikat izbačen');
ok(/not a US phone number/.test(cleanMetalNotify({ sms: '720 500 6398, abc' }).error || '') && /Up to 5/.test(cleanMetalNotify({ sms: Array.from({ length: 6 }, (_, i) => `720 500 63${10 + i}`) }).error || ''), 'cleanMetalNotify: loš broj i više od 5 = greška');
ok(metalNotify({}).sms.length === 0 && metalNotify({}).ghl === true, 'podrazumijevano: bez brojeva, GHL uključen');
const txt = metalAlertText('District Jewelers', [{ metal: 'silver', from: 45.76, to: 43.43, pct: -5.08 }, { metal: 'gold', from: 3566.2, to: 3745.27, pct: 5.02 }], 'America/Denver', Date.UTC(2026, 11, 4, 5, 55));
ok(txt === 'District Jewelers: Metal movement, Dec 3, 10:55 PM MST\nSilver moved -5.08% · $45.76 to $43.43 per oz\nGold moved +5.02% · $3,566.20 to $3,745.27 per oz', `tekst poruke (vrijeme po radnji):\n${txt}`);

// ---- Radnja sa Quo-om i GHL-om ----
await mock('XAU=3500&XAG=40&XPT=1250&fail=0');
const client = (await fetch(`${BASE}/api/admin/clients`, { method: 'POST', headers: H, body: JSON.stringify({ name: 'Metal Team Jewelers' }) }).then(j)).body.client;
const link = (await fetch(`${BASE}/api/admin/clients/${client.id}/portal-link`, { method: 'POST', headers: H, body: '{}' }).then(j)).body.url;
const C = { 'x-portal-token': link.match(/k=([a-z0-9]+)/)[1], 'content-type': 'application/json' };
const V = { 'x-portal-token': (await fetch(`${BASE}/api/admin/clients/${client.id}/view-as`, { method: 'POST', headers: H }).then(j)).body.token, 'content-type': 'application/json' };
const get = (path, h = C) => fetch(`${BASE}${path}`, { headers: h }).then(j);
const put = (b, h = C) => fetch(`${BASE}/api/portal/metals/settings`, { method: 'PUT', headers: h, body: JSON.stringify(b) }).then(j);
const sweep = () => fetch(`${BASE}/api/admin/metals/sweep`, { method: 'POST', headers: H }).then(j);
const test = (h = C) => fetch(`${BASE}/api/portal/metals/test`, { method: 'POST', headers: h, body: '{}' }).then(j);
const ALERTS = { on: true, threshold: 5, metals: { gold: true, silver: true, platinum: true } };

let s = (await get('/api/portal/metals/settings')).body;
ok(s.notify.sms.length === 0 && s.quo.ready === false && s.ghl.connected === false && Array.isArray(s.sends), 'početno: bez brojeva, Quo i GHL nisu povezani');
ok((await put({ alerts: ALERTS, notify: { sms: '720 500 6398, nope' } })).status === 400, 'loš broj: 400');
ok((await put({ alerts: ALERTS, notify: { sms: '720 500 6398' } }, V)).status === 403 && (await test(V)).status === 403, 'admin pregled ne mijenja brojeve i ne šalje probu');
s = (await put({ alerts: ALERTS, notify: { sms: '720 500 6398, (720) 422-1911', ghl: true } })).body;
ok(s.notify.sms.join() === '+17205006398,+17204221911', 'brojevi sačuvani u E.164');
const base0 = s.settings.base.gold;
s = (await put({ alerts: ALERTS, notify: { sms: '720 500 6398, (720) 422-1911', ghl: true } })).body;
ok(s.settings.base.gold === base0, 'čuvanje samo brojeva ne pomjera osnovicu');

// Bez Quo-a: upozorenje se upiše, SMS nije poslat sa jasnim razlogom
await mock('XAU=3700'); // +5.71%
await sweep();
s = (await get('/api/portal/metals/settings')).body;
const noQuo = s.sends.filter((x) => x.at === s.alerts[0]?.at);
ok(s.alerts.length === 1 && noQuo.length === 1 && noQuo[0].status === 'skipped' && /Quo is not connected/.test(noQuo[0].error), 'bez Quo-a: upozorenje postoji, slanje "Not sent" sa razlogom');

// Poveži Quo (broj PNmain00001 = +13035550100) i GHL
await fetch(`${BASE}/api/portal/quo/connect`, { method: 'POST', headers: C, body: JSON.stringify({ key: 'quo-local-test-key-123456' }) });
await fetch(`${BASE}/api/portal/quo/number`, { method: 'POST', headers: C, body: JSON.stringify({ id: 'PNmain00001' }) });
await fetch(`${BASE}/api/portal/ghl`, { method: 'PUT', headers: C, body: JSON.stringify({ token: 'pit-local-test-token-1234567890', locationId: 'LOC1234567890ab', pipelineId: 'pipe1', stages: { new: 'st-new', won: 'st-won' }, enabled: true }) });
s = (await get('/api/portal/metals/settings')).body;
ok(s.quo.ready && s.ghl.connected, 'Quo i GHL povezani');

// Proba
const q0 = (await quo()).messages.length;
const t = await test();
const q1 = (await quo()).messages;
const sent = q1.slice(q0);
ok(t.status === 200 && t.body.sent === 3 && sent.length === 2 && sent.map((m) => m.to[0]).sort().join() === '+17204221911,+17205006398' && sent.every((m) => m.from === 'PNmain00001' && /Test\. Metal price alerts/.test(m.content)), 'proba: dva SMS-a sa Quo broja radnje + GHL');
ok(t.body.sends.filter((x) => x.channel.endsWith('-test')).length === 3, 'proba se vidi u zapisima (sms-test, ghl-test)');

// Pravo upozorenje
const n0 = (await quo()).messages.length;
const g0 = (await ghl()).tagLog.length;
await mock('XAG=37.9'); // srebro -5.25%
const sw = (await sweep()).body;
const msgs = (await quo()).messages.slice(n0);
ok(sw.notified >= 3 && msgs.length === 2 && msgs.every((m) => /Metal Team Jewelers: Metal movement, .+\nSilver moved -5\.25% · \$40\.00 to \$37\.90 per oz$/.test(m.content)), `upozorenje: SMS na oba broja (${JSON.stringify(msgs[0]?.content)})`);
const gs = await ghl();
const ic = Object.values(gs.contacts).find((c) => c.email === 'metal-alerts@jewelrylead.com');
const tagAdd = gs.tagLog.slice(g0).filter((x) => x.op === 'add' && x.tags.includes('jl metal alert'));
const field = gs.fields.find((f) => f.name === 'JL Metal Alert');
ok(ic && ic.dnd === true && tagAdd.length === 1 && tagAdd[0].contact === ic.id && field && tagAdd[0].fields.some((f) => f.id === field.id && /Silver moved -5\.25%/.test(f.field_value)), 'GHL: interni kontakt (DND), polje JL Metal Alert sa porukom, pa tag jl metal alert');
ok(Object.values(gs.contacts).filter((c) => c.email === 'metal-alerts@jewelrylead.com').length === 1, 'GHL: jedan interni kontakt, ne novi za svako slanje');
s = (await get('/api/portal/metals/settings')).body;
const row = s.sends.filter((x) => x.at === s.alerts[0].at);
ok(row.length === 3 && row.filter((x) => x.channel === 'sms' && x.status === 'sent').length === 2 && row.some((x) => x.channel === 'ghl' && x.status === 'sent' && !x.error), 'Recent alerts: dva SMS-a i GHL po upozorenju');

// Isporuka preko Quo webhooka
const qs = await quo();
const hookPath = new URL((await get('/api/portal/workflows')).body.quo.webhookUrl).pathname;
const wh = Object.values(qs.webhooks).find((w) => w.url.endsWith(hookPath));
const ev = (type, id) => ({ id: `EV${Math.random()}`, type, data: { resource: { id, direction: 'outgoing', status: type.split('.')[1] }, context: { phoneNumberId: 'PNmain00001' } } });
const emit = (event) => fetch(`${QUO}/_emit`, { method: 'POST', body: JSON.stringify({ url: wh.url, webhookId: wh.id, event }) }).then(j).then((x) => x.body);
ok(!!wh, 'Quo webhook postoji');
await emit(ev('message.delivered', msgs[0].id));
await emit(ev('message.undelivered', msgs[1].id));
s = (await get('/api/portal/metals/settings')).body;
const r2 = s.sends.filter((x) => x.at === s.alerts[0].at && x.channel === 'sms');
ok(r2.some((x) => x.status === 'delivered') && r2.some((x) => x.status === 'failed' && x.error), 'isporuka: Delivered i Failed sa razlogom');

// Quo broj radnje sam sebi + Quo greška pri slanju
await put({ alerts: s.settings.alerts, notify: { sms: '303 555 0100, 720 500 6398', ghl: false } });
await fetch(`${QUO}/_fail_send`, { method: 'POST', body: JSON.stringify({ on: true }) });
const g1 = (await ghl()).tagLog.length;
await mock('XAG=42'); // +10.8% od 37.9
await sweep();
await fetch(`${QUO}/_fail_send`, { method: 'POST', body: JSON.stringify({ on: false }) });
s = (await get('/api/portal/metals/settings')).body;
const r3 = s.sends.filter((x) => x.at === s.alerts[0].at);
ok(r3.length === 2 && r3.some((x) => x.target === '+13035550100' && x.status === 'skipped' && /Quo number itself/.test(x.error)) && r3.some((x) => x.target === '+17205006398' && x.status === 'failed'), 'svoj Quo broj se preskače; Quo greška = Failed, upozorenje ipak upisano');
ok((await ghl()).tagLog.length === g1, 'GHL isključen u postavkama: bez taga');

// Workflows tab: kartica
const wf = (await get('/api/portal/workflows')).body;
ok(wf.metalTeam && wf.metalTeam.numbers.join() === '(303) 555-0100,(720) 500-6398' && wf.metalTeam.ghl === false && wf.metalTeam.on === true, 'Workflows: pregled upozorenja timu');

// Isključena upozorenja: ništa ne ide
await put({ alerts: { ...s.settings.alerts, on: false }, notify: { sms: '720 500 6398', ghl: true } });
const n2 = (await quo()).messages.length;
await mock('XAG=60'); await sweep();
ok((await quo()).messages.length === n2, 'upozorenja isključena: nema SMS-a');

await fetch(`${BASE}/api/admin/clients/${client.id}`, { method: 'DELETE', headers: H }).catch(() => {});
console.log(fails ? `\n${fails} FAIL` : '\nSve prošlo.');
process.exit(fails ? 1 : 0);
