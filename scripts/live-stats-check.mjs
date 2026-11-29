// Zbirni brojevi za Limbus: GET /api/live-stats (zaseban STATS_TOKEN, samo brojke, bez ličnih podataka).
//   BASE=http://127.0.0.1:8811 node scripts/live-stats-check.mjs   (ADMIN_TOKEN i STATS_TOKEN iz .dev.vars)
//   Bez STATS_TOKEN u .dev.vars provjerava samo da je ruta isključena (404).
import { readFileSync } from 'node:fs';

const BASE = process.env.BASE || 'http://127.0.0.1:8797';
const vars = readFileSync(new URL('../.dev.vars', import.meta.url), 'utf8');
const ADMIN = vars.match(/^ADMIN_TOKEN=(.+)$/m)[1].trim();
const STATS = vars.match(/^STATS_TOKEN=(.+)$/m)?.[1].trim();
let fails = 0;
const ok = (c, m) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (!c) fails++; };
const get = async (h = {}) => { const r = await fetch(`${BASE}/api/live-stats`, { headers: h }); return { status: r.status, text: await r.text() }; };

if (!STATS) {
  ok((await get({ 'x-stats-token': 'x' })).status === 404, 'bez secreta ruta je isključena (404)');
  ok((await get({ 'x-admin-token': ADMIN })).status === 404, 'bez secreta ni ADMIN_TOKEN ne otvara (404)');
  process.exit(fails ? 1 : 0);
}

// Podaci: jedan lead sa ličnim podacima koji se ne smiju pojaviti u odgovoru.
const H = { 'x-admin-token': ADMIN, 'content-type': 'application/json' };
const j = (r) => r.json().catch(() => ({}));
const client = (await fetch(`${BASE}/api/admin/clients`, { method: 'POST', headers: H, body: JSON.stringify({ name: 'Stats Check Jewelers' }) }).then(j)).client;
const form = (await fetch(`${BASE}/api/admin/forms`, { method: 'POST', headers: H, body: JSON.stringify({ clientId: client.id, template: 'custom-enquiry' }) }).then(j)).form;
const fd = new FormData();
for (const [k, v] of Object.entries({ formId: form.id, name: 'Zorica Tajna', email: 'zorica.tajna@example.com', phone: '+1 (303) 555-0177', consent: 'yes' })) fd.set(k, v);
fd.set('answers', JSON.stringify({ type: 'grillz', style: 'set', metal: 'yellow-gold', karat: '14K', teeth: 'T3,T4,T5,T6,T7,T8,B3,B4,B5,B6,B7,B8', stones: 'lab', coverage: 'full', budget: '$1,500 - $2,500' }));
const lead = await fetch(`${BASE}/api/leads`, { method: 'POST', body: fd }).then(j);

ok((await get()).status === 401, 'bez tokena 401');
ok((await get({ 'x-stats-token': STATS + 'x' })).status === 401, 'pogrešan token 401');
ok((await get({ 'x-stats-token': '' })).status === 401, 'prazan token 401');
ok((await get({ 'x-admin-token': ADMIN })).status === 401, 'ADMIN_TOKEN odbijen');
ok((await get({ 'x-stats-token': ADMIN })).status === 401, 'ADMIN_TOKEN u x-stats-token odbijen');
ok((await get({ cookie: 'aik_admin=v1.9999999999.abc' })).status === 401, 'admin kolačić odbijen');
const post = await fetch(`${BASE}/api/live-stats`, { method: 'POST', headers: { 'x-stats-token': STATS } });
ok(post.status !== 200, `POST ne prolazi (${post.status})`);

const res = await get({ 'x-stats-token': STATS });
ok(res.status === 200, 'ispravan token 200');
const d = JSON.parse(res.text);
const keys = { leads: ['today', 'd7', 'won7', 'archived_excluded'], renders: ['today', 'failed24h', 'median_ms_today', 'cost_today'], films: ['today', 'cost_today'], appointments: ['today', 'upcoming7', 'noshow7'], deposits: ['d7'], pika: ['balance'], cost: ['today', 'd7'] };
ok(d.ok === true && typeof d.at === 'number' && d.tz === 'America/Denver', 'ok, at, tz');
for (const [g, ks] of Object.entries(keys)) ok(ks.every((k) => k in (d[g] || {})), `ključevi ${g}: ${ks.join(', ')}`);
ok(d.leads.today >= 1 && d.leads.d7 >= d.leads.today, `lead se broji (danas ${d.leads.today}, 7d ${d.leads.d7})`);
const flat = res.text.toLowerCase();
ok(!/email|phone|"name"|answers|zorica|example\.com|555-0177/.test(flat), 'u odgovoru nema email/phone/name/answers ni podataka kupca');
ok(!flat.includes(lead.leadId?.toLowerCase() || '@@') && !flat.includes(client.id), 'u odgovoru nema id-jeva leada ni klijenta');
const walk = (o) => Object.values(o).every((v) => v === null || ['number', 'boolean'].includes(typeof v) || (typeof v === 'string' && v === d.tz) || (typeof v === 'object' && walk(v)));
ok(walk(d), 'sve su brojke, bool, null (osim tz)');

// Arhivirani lead se ne broji.
const before = d.leads.today;
const link = (await fetch(`${BASE}/api/admin/clients/${client.id}/portal-link`, { method: 'POST', headers: H, body: '{}' }).then(j)).url;
const C = { 'x-portal-token': link.match(/k=([a-z0-9]+)/)[1], 'content-type': 'application/json' };
await fetch(`${BASE}/api/portal/leads/${lead.leadId}`, { method: 'PATCH', headers: C, body: JSON.stringify({ archived: true }) });
const d2 = JSON.parse((await get({ 'x-stats-token': STATS })).text);
ok(d2.leads.today === before - 1, `arhivirani lead ispada (${before} -> ${d2.leads.today})`);

console.log(fails ? `\n${fails} palo` : '\nSve prolazi');
process.exit(fails ? 1 : 0);
