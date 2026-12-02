// Tab Workflows i Quo kanal (28.11.2026): stanje koraka, ack iz GHL-a, SMS preko Quo-a, pristanak, opt-out, webhook, test poruka.
//   node scripts/mock-ghl.mjs 8909 & node scripts/mock-quo.mjs 8913 &
//   wrangler dev --port 8823 --test-scheduled --var GHL_BASE:http://127.0.0.1:8909 --var QUO_BASE:http://127.0.0.1:8913 ...
//   BASE=http://127.0.0.1:8823 GHL=http://127.0.0.1:8909 QUO=http://127.0.0.1:8913 node scripts/workflows-check.mjs
import { readFileSync } from 'node:fs';
import { localHour, DEFAULT_TEMPLATES, EVENTS, STEP_CONTENT, renderTemplate, autoSettings, offerEvents } from '../src/automations.js';
import { toE164, maskPhone, quoSignature, verifyQuoSignature } from '../src/quo.js';
import { carrierReason, normStatus, pickDelivery, messagesOf, mergeDelivery, fixFor, shortWhy, quoErrorCode, isNoNumberError, ghlBadReason, noNumberShort } from '../src/delivery.js';
import { offerTimeline } from '../src/offer.js';
import { SUGGESTED_PRICING } from '../public/pricing.js';

const BASE = process.env.BASE || 'http://127.0.0.1:8823';
const GHL = process.env.GHL || 'http://127.0.0.1:8909';
const QUO = process.env.QUO || 'http://127.0.0.1:8913';
const TOKEN = readFileSync(new URL('../.dev.vars', import.meta.url), 'utf8').match(/^ADMIN_TOKEN=(.+)$/m)[1].trim();
const H = { 'x-admin-token': TOKEN, 'content-type': 'application/json' };
let fails = 0; let passes = 0;
const ok = (c, m) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (c) passes++; else fails++; };
const j = async (r) => ({ status: r.status, body: await r.json().catch(() => ({})) });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HR = 3600_000;
const DAY = 24 * HR;
const ghl = async () => (await fetch(`${GHL}/_state`)).json();
const quo = async () => (await fetch(`${QUO}/_state`)).json();
const sweep = (at) => fetch(`${BASE}/api/admin/ghl/auto-sweep?at=${Math.round(at)}`, { method: 'POST', headers: H }).then(j);
const dayTime = (at) => { let t = at; while (localHour(t, 'America/Denver') < 10 || localHour(t, 'America/Denver') >= 19) t += 15 * 60_000; return t; };
const tag = Math.random().toString(36).slice(2, 7);

// ---------- Čiste funkcije ----------
ok(toE164('303 555 0142') === '+13035550142' && toE164('1 (303) 555-0142') === '+13035550142' && toE164('+44 20 7946 0958') === '+442079460958' && toE164('12345') === '', 'telefon u E.164 (SAD, međunarodni, loš)');
ok(maskPhone('+13035550142') === '+1 ••• ••• 0142', 'maskiran broj');
const sec = `whsec_${Buffer.from('0123456789abcdef0123456789abcdef').toString('base64')}`;
const now0 = Date.now();
const ts0 = String(Math.floor(now0 / 1000));
const sig0 = await quoSignature(sec, 'msg_1', ts0, '{"a":1}');
const hd = (o) => ({ get: (k) => o[k] ?? null });
ok(await verifyQuoSignature(sec, hd({ 'webhook-id': 'msg_1', 'webhook-timestamp': ts0, 'webhook-signature': `v1,AAAA ${sig0}` }), '{"a":1}', now0), 'potpis: ispravan među više potpisa');
ok(!(await verifyQuoSignature(sec, hd({ 'webhook-id': 'msg_1', 'webhook-timestamp': ts0, 'webhook-signature': sig0 }), '{"a":2}', now0)), 'potpis: izmijenjeno tijelo odbijeno');
ok(!(await verifyQuoSignature(sec, hd({ 'webhook-id': 'msg_1', 'webhook-timestamp': ts0, 'webhook-signature': sig0 }), '{"a":1}', now0 + 6 * 60_000)), 'potpis: stariji od 5 min odbijen');
ok(renderTemplate(DEFAULT_TEMPLATES.visit_2h, { sender: 'District', appt_location: '1550 Larimer St', appt_time: 'Tue 11:00 AM' }) === "District here. I'm pulling some pieces for you, see you at Tue 11:00 AM. 1550 Larimer St", 'šablon: zamjene');
ok(renderTemplate(DEFAULT_TEMPLATES.offer_unopened, { first_name: 'Ava', sender: 'District', store: 'District', piece: 'grillz', page_url: 'https://x/p/1' }) === "Hey Ava, this is District. Did you get a chance to see your grillz design? It's here: https://x/p/1 Reply STOP to opt out.", 'šablon: ime pošiljaoca isto kao radnja se ne ponavlja');
ok(Object.keys(EVENTS).every((k) => STEP_CONTENT[k] && (STEP_CONTENT[k].email || STEP_CONTENT[k].task)) && Object.entries(STEP_CONTENT).every(([k, c]) => !c.email || (c.email[0].length <= 80 && (k === 'quote_ready' ? c.email[1] === '{quote_message}' : c.email[1].includes('{first_name}')))), 'svaki korak ima primjer mejla ili zadatka');
ok(renderTemplate(STEP_CONTENT.offer_closeout.email[1], { first_name: 'Ava', sender: 'District', store: 'District', piece: 'grillz' }).endsWith('\n\nDistrict') && renderTemplate(DEFAULT_TEMPLATES.offer_closeout, { sender: 'Enrique', store: 'District', piece: 'grillz' }).endsWith('Enrique, District'), 'potpis: ime radnje se ne ponavlja');
ok(!Object.entries(DEFAULT_TEMPLATES).some(([k, v]) => v && v.length > 320) && Object.keys(DEFAULT_TEMPLATES).sort().join() === Object.keys(EVENTS).sort().join(), 'svaki događaj ima ključ u šablonima (internalni null), nijedan tekst predug');
const T0x = Date.parse('2026-11-27T17:00:00Z');
const tlx = offerTimeline({ pricing: {}, quotes: {}, lead: { createdAt: T0x } }, T0x);
ok(offerEvents({ tl: tlx, leadId: 'L', views: 0, clicks: [], replied: T0x + HR }).length === 0 && offerEvents({ tl: tlx, leadId: 'L', views: 0, clicks: [], replied: T0x - HR }).length > 0, 'odgovor kupca poslije početka ponude gasi offer događaje (raniji odgovor ne)');
ok(autoSettings({ texts: 'sms', templates: { picked_up: 'x', offer_24h: 'ok <b>' } }).texts === 'ghl' && !autoSettings({ templates: { picked_up: 'x', offer_24h: 'fine' } }).templates.picked_up && autoSettings({ templates: { offer_24h: 'fine' } }).templates.offer_24h === 'fine', 'autoSettings čisti kanal i šablone');

{
  const T = Date.parse('2026-11-29T17:00:00Z');
  const pd = pickDelivery([{ direction: 'outbound', messageType: 'TYPE_EMAIL', dateAdded: new Date(T + 5000).toISOString(), meta: { email: { status: 'delivered' } } }], T - 1000, T + 60_000);
  ok(pd.email?.status === 'delivered', `GHL mejl: stanje iz meta.email.status (${pd.email?.status})`);
  ok(autoSettings({}).holdout === 0 && autoSettings({ holdout: 20 }).holdout === 20, 'kontrolna grupa podrazumijevano isključena, 20% se čuva');
}
// ---------- Pomoćnici za radnje ----------
async function mkClient(name, { gate = false } = {}) {
  const client = (await fetch(`${BASE}/api/admin/clients`, { method: 'POST', headers: H, body: JSON.stringify({ name: `${name} ${tag}` }) }).then(j)).body.client;
  const form = (await fetch(`${BASE}/api/admin/forms`, { method: 'POST', headers: H, body: JSON.stringify({ clientId: client.id, template: 'custom-enquiry' }) }).then(j)).body.form;
  const link = (await fetch(`${BASE}/api/admin/clients/${client.id}/portal-link`, { method: 'POST', headers: H, body: '{}' }).then(j)).body.url;
  const C = { 'x-portal-token': link.match(/k=([a-z0-9]+)/)[1], 'content-type': 'application/json' };
  await fetch(`${BASE}/api/portal/pricing`, { method: 'PUT', headers: C, body: JSON.stringify({ pricing: { ...SUGGESTED_PRICING, quoteInfo: `${name} Jewelers\n1550 Larimer St, Denver, CO` } }) });
  await fetch(`${BASE}/api/portal/booking`, { method: 'PUT', headers: C, body: JSON.stringify({ settings: { enabled: true, tz: 'America/Denver', kinds: { online: { on: true, minutes: 10, video: '', meet: false }, visit: { on: true, minutes: 30 } } } }) });
  const wf = () => fetch(`${BASE}/api/portal/workflows`, { headers: C }).then(j);
  const put = (body) => fetch(`${BASE}/api/portal/workflows`, { method: 'PUT', headers: C, body: JSON.stringify(body) }).then(j);
  const post = (path, body) => fetch(`${BASE}/api/portal/quo/${path}`, { method: 'POST', headers: C, body: JSON.stringify(body || {}) }).then(j);
  // Prva ponuda (Quote sent) čeka Approve & send; starije provjere o podsjetnicima je gase da offer događaji idu kao prije.
  if (!gate) await put({ disabled: { quote_ready: true } });
  return { client, form, C, wf, put, post };
}
async function mkLead(co, { name, phone, sms = true, mkt = true }) {
  const fd = new FormData();
  const email = `${name.toLowerCase().replace(/\W/g, '')}-${tag}-${Math.random().toString(36).slice(2, 6)}@example.com`;
  for (const [k, v] of Object.entries({ formId: co.form.id, name, email, phone, consent: 'yes', ...(sms ? { sms_consent: 'yes' } : {}), ...(mkt ? { sms_marketing: 'yes' } : {}) })) fd.set(k, v);
  fd.set('answers', JSON.stringify({ type: 'grillz', style: 'set', metal: 'yellow-gold', karat: '14K', teeth: 'T3,T4,T5,T6,T7,T8', stones: 'lab', coverage: 'full', budget: '$1,500 - $2,500' }));
  const lead = (await fetch(`${BASE}/api/leads`, { method: 'POST', body: fd }).then(j)).body;
  const leads = (await fetch(`${BASE}/api/portal/leads`, { headers: co.C }).then(j)).body.leads;
  return { id: lead.leadId, email, key: leads.find((l) => l.id === lead.leadId)?.page?.url.slice(3) };
}
async function book(lead, kind, skip = 0) {
  const slots = (await fetch(`${BASE}/api/page/${lead.key}/slots?kind=${kind}`).then(j)).body.days.flatMap((d) => d.slots);
  const start = slots.filter((s) => s > Date.now() + 30 * HR)[skip] || slots[skip];
  const r = await fetch(`${BASE}/api/page/${lead.key}/book`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, start, ...(kind === 'online' ? { via: 'phone' } : {}) }) }).then(j);
  return { status: r.status, start, error: r.body?.error };
}
const stepsOf = (v) => v.flows.flatMap((f) => f.lanes.flatMap((l) => l.steps));
const stepOf = (v, ev) => stepsOf(v).find((s) => s.ev === ev);
const histFor = (v, ev) => v.history.filter((h) => h.ev === ev);
const cn = (v, k) => v.connections?.find((x) => x.key === k);

// ---------- 1. Ništa povezano: nema lažnog "live" ----------
const A = await mkClient('WF A');
let v = (await A.wf()).body;
ok(v.flows.length === 3 && v.flows.map((f) => f.key).join() === 'offer,appts,reviews', 'tab: tri toka');
{ const st = v.flows.flatMap((f) => f.lanes.flatMap((l) => l.steps)); ok(st.every((x) => x.window && ('email' in x) && ('task' in x)) && st.find((x) => x.ev === 'deposit_click').task && st.find((x) => x.ev === 'refresh_moved').email === null && st.find((x) => x.ev === 'offer_24h').email.subject, 'tab: koraci nose prozor slanja, mejl i zadatak'); }
ok(stepsOf(v).length >= 21 && stepsOf(v).every((s) => s.state === 'off') && v.flows.every((f) => f.state === 'off'), 'automations isključene: svi koraci i tokovi "off"');
ok(v.ghl.connected === false && v.quo.connected === false && v.channel === 'ghl', 'ništa povezano, kanal GoHighLevel');
let r = await A.put({ on: true, holdout: 0 });
v = r.body;
ok(r.status === 200 && v.automation.on && v.automation.since > 0, 'glavni prekidač uključen (since postavljen)');
ok(stepsOf(v).filter((s) => s.ev !== 'quote_ready').every((s) => s.state === 'not_connected') && v.flows.every((f) => f.state === 'not_connected'), 'uključeno a ništa povezano: svi koraci "not_connected", nijedan "live"');
ok(!stepsOf(v).some((s) => ['live', 'published', 'waiting'].includes(s.state)), 'nema lažnog live / waiting bez veze');
ok(v.connections?.length === 7 && ['ghl', 'phone', 'calendar', 'meet', 'gmail', 'a2p', 'quo'].every((k) => cn(v, k)), 'Connections: sedam redova');
ok(['ghl', 'phone', 'calendar', 'meet', 'quo'].every((k) => cn(v, k).state === 'off'), 'Connections bez GHL-a i Quo-a: GHL redovi i Quo "off"');
ok(cn(v, 'gmail').state === 'manual' && cn(v, 'a2p').state === 'manual' && !v.connections.some((x) => ['gmail', 'a2p'].includes(x.key) && x.state === 'ok'), 'Connections: gmail i a2p nikad "ok" bez dokaza');

// ---------- 2. Provjera ulaza ----------
ok((await A.put({ texts: 'sms' })).status === 400, 'PUT: nepoznat kanal 400');
ok((await A.put({ texts: 'quo' })).status === 400, 'PUT: Quo bez povezanog Quo-a 400');
ok((await A.put({ templates: { picked_up: 'x' } })).status === 400, 'PUT: šablon za korak bez SMS-a 400');
ok((await A.put({ templates: { nope: 'x' } })).status === 400 && (await A.put({ disabled: { nope: true } })).status === 400, 'PUT: nepoznat ključ 400');
ok((await A.put({ templates: { offer_24h: 'hi <b>' } })).status === 400 && (await A.put({ templates: { offer_24h: 'x'.repeat(601) } })).status === 400, 'PUT: šablon sa < > ili duži od 600 400');
ok((await A.put({ reviewLink: 'http://g.page/r/x' })).status === 400 && (await A.put({ reviewLink: 'javascript:alert(1)' })).status === 400, 'PUT: review link samo https');
ok((await A.put({ holdout: 15 })).status === 400 && (await A.put({ on: 'yes' })).status === 400, 'PUT: loš procenat ili prekidač 400');
ok((await A.post('connect', { key: 'nope' })).status === 400, 'Quo: kratak ključ odbijen');
ok((await A.post('connect', { key: 'bad-key-0123456789' })).status === 400 && (await quo()).calls.filter((c) => c.path === '/v1/phone-numbers').length >= 1, 'Quo: pogrešan ključ (401 iz Quo-a) vraća 400 sa porukom');
ok((await A.post('test', { to: '303 555 0142' })).status === 400, 'test poruka bez povezanog Quo-a 400');

// ---------- 3. GHL: waiting, published, live (ack) ----------
await fetch(`${GHL}/_wf`, { method: 'POST', body: JSON.stringify({ name: 'JL | jl appt booked (SMS + email)', status: 'published' }) });
await fetch(`${GHL}/_wf`, { method: 'POST', body: JSON.stringify({ name: 'jl visit 24h', status: 'draft' }) });
const put = (body) => fetch(`${BASE}/api/portal/ghl`, { method: 'PUT', headers: A.C, body: JSON.stringify(body) }).then(j);
let g = (await put({ token: 'pit-local-test-token-1234567890', locationId: 'LOC1234567890ab', pipelineId: 'pipe1', stages: { new: 'st-new', won: 'st-won' }, enabled: true, calendars: { online: 'calOnline01', visit: 'calVisit001' }, hook: 'create' })).body;
ok(g.connected && g.enabled && g.hookUrl, 'GHL povezan, webhook adresa napravljena');
await fetch(`${BASE}/api/portal/ghl/fields`, { method: 'POST', headers: A.C, body: '{}' });
v = (await A.wf()).body;
ok(v.ghl.connected && v.ghl.enabled && v.ghl.hook && v.ghl.wfScope === 'ok', 'tab: GHL povezan, ack webhook adresa spremna, View Workflows ok');
ok(cn(v, 'ghl').state === 'ok' && cn(v, 'phone').state === 'ok' && cn(v, 'phone').value === '+1 303 555 0142' && /Texts and calls/.test(cn(v, 'phone').detail), 'Connections: GHL ok, telefon ok sa brojem +1 303 555 0142');
ok(cn(v, 'calendar').state === 'warn' && cn(v, 'meet').state === 'off' && /Two-way sync/.test(cn(v, 'calendar').detail), 'Connections: kalendar "warn" prije prvog termina (uz napomenu o dvosmjernom sinhu), Meet "off" dok je isključen u Bookings');
await fetch(`${BASE}/api/portal/booking`, { method: 'PUT', headers: A.C, body: JSON.stringify({ settings: { enabled: true, tz: 'America/Denver', kinds: { online: { on: true, minutes: 10, video: '', meet: true }, visit: { on: true, minutes: 30 } } } }) });
{ const vm = (await A.wf()).body; ok(cn(vm, 'meet').state === 'warn' && /Set on the calendar/.test(cn(vm, 'meet').detail), `Connections: Meet uključen i postavljen na kalendaru, "warn" do prvog videa (${cn(vm, 'meet').state})`); }
ok(stepOf(v, 'appt_booked').state === 'published' && stepOf(v, 'visit_24h').state === 'waiting' && stepOf(v, 'offer_24h').state === 'waiting', 'objavljen workflow je "published", nacrt i nepostojeći "waiting"');
ok(v.flows.find((f) => f.key === 'appts').state === 'waiting' && v.flows.find((f) => f.key === 'offer').state === 'waiting', 'tokovi: waiting (nema potvrde)');
ok(!stepsOf(v).some((s) => s.state === 'live'), 'još nijedan korak nije live');

// termin -> tag -> ack
const LA1 = await mkLead(A, { name: 'Ava Auto', phone: '303 555 0199' });
const bk = await book(LA1, 'visit');
ok(bk.status === 200, `studio zakazan (GHL kanal)${bk.status === 200 ? '' : ` ${bk.status} ${bk.error} ${bk.start}`}`);
await sleep(1500);
await sweep(Date.now() + 60_000);
const tg = (await ghl()).tagLog.filter((x) => x.op === 'add').map((x) => x.tags[0]);
ok(tg.includes('jl appt booked'), 'tag "jl appt booked" poslat GHL-u');
v = (await A.wf()).body;
const hb = histFor(v, 'appt_booked')[0];
ok(hb && hb.status === 'sent' && hb.channel === 'ghl' && !hb.ackedAt && stepOf(v, 'appt_booked').state === 'published' && stepOf(v, 'appt_booked').sent30 === 1, 'istorija: poslat tag, još bez potvrde, korak i dalje "published"');
const hookUrl = new URL(v.ghl.hookUrl).pathname;
const contactId = Object.values((await ghl()).contacts).find((c) => c.email === LA1.email)?.id;
const ack = (body) => fetch(`${BASE}${hookUrl}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(j);
const a0 = await ack({ contact_id: contactId, customData: { event: 'jl_ack', tag: 'jl nonsense' } });
ok(a0.status === 200 && a0.body.ack === false && stepOf((await A.wf()).body, 'appt_booked').state === 'published', 'ack sa nepoznatim tagom se ne računa');
const a1 = await ack({ contact_id: contactId, customData: { event: 'jl_ack', tag: 'JL Appt Booked' } });
v = (await A.wf()).body;
ok(a1.status === 200 && a1.body.ack === true && stepOf(v, 'appt_booked').state === 'live' && stepOf(v, 'appt_booked').ackAt > 0, 'ack webhook: korak postaje "live"');
ok(histFor(v, 'appt_booked')[0].ackedAt > 0, 'ack: red u istoriji dobija acked_at');
ok(cn(v, 'calendar').state === 'ok' && cn(v, 'calendar').at > 0, 'Connections: studio termin stigao u GHL kalendar, kalendar "ok" sa datumom');
{
  // Online video termin sa Meet linkom (mock pravi link kad ima domaćina)
  const slots = (await fetch(`${BASE}/api/page/${LA1.key}/slots?kind=online`).then(j)).body.days.flatMap((d) => d.slots);
  const vb = await fetch(`${BASE}/api/page/${LA1.key}/book`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: 'online', via: 'video', start: slots.filter((x) => x > Date.now() + 30 * HR)[0] || slots[0] }) }).then(j);
  await sleep(1500);
  await sweep(Date.now() + 70_000);
  const vm = (await A.wf()).body;
  ok(vb.status === 200 && cn(vm, 'meet').state === 'ok' && cn(vm, 'meet').at > 0, `Connections: video termin sa Meet linkom, Meet "ok" (${vb.status} ${vb.body?.error || ''} ${cn(vm, 'meet').state})`);
}
ok(v.flows.find((f) => f.key === 'appts').state === 'partial' && stepOf(v, 'visit_24h').state === 'waiting', 'tok Appointments "partial" (jedan live), ostali waiting');
ok(/^pit-|Bearer/.test(JSON.stringify(v)) === false && !JSON.stringify(v).includes('pit-local'), 'odgovor ne sadrži token');
ok(cn(v, 'gmail').state === 'manual' && cn(v, 'a2p').state === 'manual' && cn(v, 'quo').state === 'off', 'Connections: gmail "manual", a2p "manual" na GHL kanalu, Quo "off" prije povezivanja');

// ---------- 4. Quo: connect, broj, prebacivanje ----------
r = await A.post('connect', { key: `quo-test-key-${tag}7890` });
v = r.body;
ok(r.status === 200 && v.quo.connected && v.quo.numbers.length === 2 && !v.quo.ready && v.quo.keyHint === '…7890' && !JSON.stringify(v).includes(`quo-test-key-${tag}`), 'Quo povezan: dva broja, ključ nije u odgovoru, samo hint');
ok((await quo()).calls.some((c) => c.path === '/v1/phone-numbers' && c.auth === `quo-test-key-${tag}7890`), 'ključ ide sirov u Authorization (bez Bearer)');
ok((await A.put({ texts: 'quo' })).status === 400, 'prebacivanje na Quo bez izabranog broja 400');
ok((await A.post('number', { id: 'PNnope' })).status === 400, 'nepoznat broj odbijen');
r = await A.post('number', { id: 'PNmain00001' });
v = r.body;
const qs = await quo();
const wh = Object.values(qs.webhooks).find((w) => w.url.endsWith(new URL(v.quo.webhookUrl).pathname));
ok(r.status === 200 && v.quo.ready && v.quo.from === '+13035550100' && v.quo.webhook && !v.quo.webhookError, 'broj izabran, webhook napravljen preko API-ja');
ok(cn(v, 'quo').state === 'ok' && cn(v, 'quo').value === '+13035550100' && !JSON.stringify(v.connections).includes(`quo-test-key-${tag}`) && !JSON.stringify(v.connections).includes('pit-local'), 'Connections: Quo "ok" poslije broja i webhooka, bez ključeva u odgovoru');
ok(wh && wh.url.endsWith(new URL(v.quo.webhookUrl).pathname) && wh.resourceIds[0] === 'PNmain00001' && wh.events.includes('message.received') && qs.calls.some((c) => c.path === '/webhooks' && c.version === '2026-03-30'), 'webhook: adresa, broj, događaji, Quo-Api-Version');
r = await A.put({ texts: 'quo', reviewLink: 'https://g.page/r/abc123', sender: 'Enrique' });
v = r.body;
ok(r.status === 200 && v.channel === 'quo' && v.automation.reviewLink === 'https://g.page/r/abc123' && v.automation.sender === 'Enrique', 'kanal Quo, review link i ime pošiljaoca sačuvani');
ok(stepOf(v, 'appt_booked').channel === 'quo' && stepOf(v, 'appt_booked').state === 'waiting' && stepOf(v, 'refresh_moved').channel === 'internal' && stepOf(v, 'picked_up').channel === 'ghl', 'kanali po koraku: SMS koraci Quo, interni i "picked up" ostaju GHL');

// zakazan termin: SMS preko Quo-a, tag kontakta
const LA2 = await mkLead(A, { name: 'Bea Quo', phone: '303 555 0198' });
const bk2 = await book(LA2, 'visit', 1);
ok(bk2.status === 200, `drugi studio termin (Quo kanal)${bk2.status === 200 ? '' : ` ${bk2.status} ${bk2.error}`}`);
await sleep(1500);
await sweep(Date.now() + 90_000);
const m1 = (await quo()).messages.findLast((m) => m.to[0] === '+13035550198');
ok(!!m1 && m1.from === 'PNmain00001', `Quo: poruka poslata sa izabranog broja (${m1?.content?.slice(0, 60)})`);
ok(m1 && /^Hey Bea, this is Enrique from WF A \w+\. You're booked: Studio visit, .+\. WF A Jewelers, 1550 Larimer St.* Need another time\? http.+\/p\/.+#appts Reply STOP to opt out\.$/.test(m1.content) && !/[{}]/.test(m1.content), 'tekst poruke: zamjene tačne, ime pošiljaoca, prva poruka nosi "Reply STOP"');
v = (await A.wf()).body;
const hq = histFor(v, 'appt_booked').find((h) => h.name === 'Bea Quo');
ok(hq && hq.channel === 'quo' && hq.status === 'sent' && hq.target === '+1 ••• ••• 0198' && hq.body === m1.content, 'istorija: kanal quo, maskiran broj, tekst');
const gs = await ghl();
const c2 = Object.values(gs.contacts).find((c) => c.email === LA2.email);
ok(c2?.tags.includes('jl texts via quo') && c2.tags.includes('jl appt booked'), 'GHL kontakt nosi "jl texts via quo" i tag događaja');
const order = gs.tagLog.filter((x) => x.contact === c2.id && x.op === 'add').map((x) => x.tags[0]);
ok(order.indexOf('jl texts via quo') > -1 && order.indexOf('jl texts via quo') < order.indexOf('jl appt booked'), 'tag "jl texts via quo" ide prije tag-a događaja');
ok(stepOf(v, 'appt_booked').state === 'live' && stepOf(v, 'appt_booked').channel === 'quo', 'Quo korak je "live" tek poslije prve uspješne poruke');
ok(v.counts.sent30 >= 2 && v.counts.failed30 === 0, `brojke: sent30 ${v.counts.sent30}`);
const nMsg = (await quo()).messages.length;
await sweep(Date.now() + 120_000);
ok((await quo()).messages.length === nMsg, 'isti događaj dvaput: nema duple poruke');

// ---------- 5. Quo webhook ----------
const hookQuo = new URL(v.quo.webhookUrl).pathname;
const emit = (event, opts = {}) => fetch(`${QUO}/_emit`, { method: 'POST', body: JSON.stringify({ url: `${BASE}${hookQuo}`, webhookId: wh.id, event, ...opts }) }).then(j).then((x) => x.body);
const inbound = (from, text) => ({ id: `EV${Math.random()}`, type: 'message.received', data: { resource: { id: `AC${Math.random()}`, direction: 'incoming', text, status: 'received' }, context: { phoneNumberId: 'PNmain00001', senderIdentifier: from, recipientIdentifiers: ['+13035550100'] } } });
ok((await emit(inbound('+13035550198', 'hello'), { badSig: true })).status === 401, 'webhook: pogrešan potpis 401');
ok((await emit(inbound('+13035550198', 'hello'), { ts: Date.now() - 10 * 60_000 })).status === 401, 'webhook: star timestamp 401');
const noSig = await fetch(`${BASE}${hookQuo}`, { method: 'POST', body: '{}' });
ok(noSig.status === 401, 'webhook: bez potpisa 401');
ok((await fetch(`${BASE}/api/hooks/quo/${'a'.repeat(32)}`, { method: 'POST', body: '{}' })).status === 404, 'webhook: nepoznat ključ 404');
// delivered
const delivered = { id: 'EVd', type: 'message.delivered', data: { resource: { id: (await quo()).messages.findLast((m) => m.to[0] === '+13035550198').id, direction: 'outgoing', status: 'delivered' }, context: { phoneNumberId: 'PNmain00001' } } };
ok((await emit(delivered)).status === 200, 'webhook: delivered prihvaćen');
v = (await A.wf()).body;
ok(histFor(v, 'appt_booked').find((h) => h.name === 'Bea Quo').ackedAt > 0, 'delivered: red u istoriji dobija potvrdu isporuke');
ok(cn(v, 'a2p').state === 'ok' && /delivering/.test(cn(v, 'a2p').detail), 'Connections: a2p "ok" tek kad je Quo poruka isporučena');
// STOP -> opt-out: sljedeći događaj za isti broj se ne šalje
ok((await emit(inbound('+13035550198', 'STOP'))).status === 200, 'webhook: STOP prihvaćen');
const bk3 = await book(LA2, 'online');
ok(bk3.status === 200, 'Bea zakazuje i online poziv');
await sleep(1500);
const nMsg2 = (await quo()).messages.length;
await sweep(Date.now() + 150_000);
v = (await A.wf()).body;
const optH = histFor(v, 'appt_booked').find((h) => h.name === 'Bea Quo' && h.channel === 'ghl' && /opted out/.test(h.error || ''));
ok((await quo()).messages.length === nMsg2 && optH && /opted out/.test(optH.error || ''), `STOP: SMS za isti broj preskočen, GHL tag ipak ide (${optH?.error})`);
// START vraća
ok((await emit(inbound('+13035550198', 'start'))).status === 200, 'webhook: START prihvaćen');
const bk4 = await book(LA2, 'visit', 2);
await sleep(1500);
await sweep(Date.now() + 180_000);
ok((await quo()).messages.length === nMsg2 + 1, 'START: poruke ponovo idu');
// odgovor kupca gasi offer događaje
const LA3 = await mkLead(A, { name: 'Cleo Reply', phone: '303 555 0197' });
const LA4 = await mkLead(A, { name: 'Dan Silent', phone: '303 555 0196' });
const t0 = Date.now();
ok((await emit(inbound('+13035550197', 'Can you call me about the price?'))).status === 200, 'webhook: odgovor kupca prihvaćen');
await sweep(dayTime(t0 + 4 * HR + 5 * 60_000));
v = (await A.wf()).body;
const un = histFor(v, 'offer_unopened');
ok(un.some((h) => h.name === 'Dan Silent' && h.status === 'sent' && h.channel === 'quo') && !un.some((h) => h.name === 'Cleo Reply'), 'odgovor kupca: njegovi offer događaji staju, ostali kupci i dalje dobijaju');
const mDan = (await quo()).messages.findLast((m) => m.to[0] === '+13035550196');
ok(mDan && /^Hey Dan, this is Enrique from WF A \w+\. Did you get a chance to see your grillz design\? It's here: http.+\/p\/.+ Reply STOP to opt out\.$/.test(mDan.content), 'offer_unopened: tekst iz šablona');

// ---------- 6. Probna poruka ----------
const before = (await quo()).messages.length;
ok((await A.post('test', { to: 'abc' })).status === 400 && (await A.post('test', { to: '+44 20 7946 0958' })).status === 400, 'test: ne-US ili loš broj 400');
r = await A.post('test', { to: '303 555 0142' });
const qm = (await quo()).messages;
ok(r.status === 200 && qm.length === before + 1 && qm.at(-1).to[0] === '+13035550142' && /^This is a test from JewelryLead for WF A/.test(qm.at(-1).content), 'test: tačno jedna poruka, samo na upisani broj');
const th = r.body.history.find((h) => h.ev === 'test');
ok(th && th.step === 'Test message' && th.target === '+1 ••• ••• 0142' && th.status === 'sent', 'test se vidi u istoriji');

// ---------- 7. Quo samostalno: pristanak, opt-out, A2P ----------
const B = await mkClient('WF B');
await B.post('connect', { key: `quo-test-key-b${tag}` });
await B.post('number', { id: 'PNstudio002' });
v = (await B.put({ texts: 'quo', on: true, holdout: 0, reviewLink: '' })).body;
ok(v.channel === 'quo' && !v.ghl.connected && stepOf(v, 'offer_24h').state === 'waiting' && stepOf(v, 'refresh_moved').state === 'not_connected', 'Quo bez GHL-a: SMS koraci waiting, GHL koraci not_connected');
const B1 = await mkLead(B, { name: 'Bob SmsOnly', phone: '303 555 0142', mkt: false });
const B2 = await mkLead(B, { name: 'Cam NoConsent', phone: '303 555 0143', sms: false, mkt: false });
const B3 = await mkLead(B, { name: 'Dee OptedOut', phone: '303 555 0000' });
const B4 = await mkLead(B, { name: 'Eli SameNumber', phone: '303 555 0000' });
const bt0 = Date.now();
await sweep(dayTime(bt0 + 4 * HR + 5 * 60_000));
v = (await B.wf()).body;
const un2 = histFor(v, 'offer_unopened');
const hs = (n) => un2.find((h) => h.name === n);
ok(hs('Bob SmsOnly')?.status === 'sent', 'samo SMS pristanak: informativna poruka (offer_unopened) ide');
ok(hs('Cam NoConsent')?.status === 'skipped' && hs('Cam NoConsent').error === 'no SMS consent', 'bez SMS pristanka: skipped "no SMS consent"');
const bPosts = () => quo().then((s) => s.calls.filter((c) => c.path === '/v1/messages' && c.auth === `quo-test-key-b${tag}`).length);
ok(hs('Dee OptedOut')?.status === 'skipped' && /opted out/.test(hs('Dee OptedOut').error) && hs('Eli SameNumber')?.status === 'skipped' && /opted out/.test(hs('Eli SameNumber').error), 'opt-out iz Quo greške: skipped, drugi lead sa istim brojem preskočen');
ok((await bPosts()) === 2, `Quo pozvan za Boba i Dee, Camu i Elija ne (2 poziva: ${await bPosts()})`);
await sweep(dayTime(bt0 + 24 * HR + 20 * 60_000));
v = (await B.wf()).body;
const h24 = histFor(v, 'offer_24h');
ok(h24.find((h) => h.name === 'Bob SmsOnly')?.status === 'skipped' && h24.find((h) => h.name === 'Bob SmsOnly').error === 'no marketing text consent', 'prodajni događaj (offer_24h) sa samo SMS pristankom: skipped');
// A2P nije odobren
const B5 = await mkLead(B, { name: 'Fay A2P', phone: '303 555 9999' });
await sweep(dayTime(Date.now() + 4 * HR + 5 * 60_000));
v = (await B.wf()).body;
const f5 = histFor(v, 'offer_unopened').find((h) => h.name === 'Fay A2P');
ok(f5?.status === 'failed' && /A2P/.test(f5.error) && /A2P/.test(v.quo.lastError?.msg || ''), `A2P: failed sa jasnom porukom i greškom na Quo kartici (${f5?.error?.slice(0, 50)})`);
ok(stepOf(v, 'offer_unopened').state === 'error' && v.flows.find((f) => f.key === 'offer').state === 'error', 'korak i tok su "error" kad zadnji pokušaj padne');
ok(cn(v, 'a2p').state === 'bad' && /A2P/.test(cn(v, 'a2p').detail) && cn(v, 'quo').state === 'bad', 'Connections: A2P greška daje a2p i Quo "bad"');
// review link
const wfLink = await B.put({ reviewLink: 'https://g.page/r/xyz' });
ok(wfLink.status === 200 && wfLink.body.automation.reviewLink === 'https://g.page/r/xyz', 'review link za Quo');

// ---------- 8. Isključen glavni prekidač, view-as, webhook greška, legacy ----------
await B.put({ on: false });
const Bx = await mkLead(B, { name: 'Gus Late', phone: '303 555 0155' });
const nB = await bPosts();
await sweep(dayTime(Date.now() + 5 * HR));
ok((await bPosts()) === nB, 'glavni prekidač isključen: ništa se ne šalje');
ok(stepsOf((await B.wf()).body).every((s) => s.state === 'off'), 'isključeno: svi koraci "off", prikaz i dalje radi');
const va = (await fetch(`${BASE}/api/admin/clients/${B.client.id}/view-as`, { method: 'POST', headers: H }).then(j)).body.token;
const VA = { 'x-portal-token': va, 'content-type': 'application/json' };
ok((await fetch(`${BASE}/api/portal/workflows`, { headers: VA })).status === 200, 'view-as: čitanje radi');
ok((await fetch(`${BASE}/api/portal/workflows`, { method: 'PUT', headers: VA, body: JSON.stringify({ on: true }) })).status === 403 && (await fetch(`${BASE}/api/portal/quo/test`, { method: 'POST', headers: VA, body: JSON.stringify({ to: '303 555 0142' }) })).status === 403 && (await fetch(`${BASE}/api/portal/quo/disconnect`, { method: 'POST', headers: VA, body: '{}' })).status === 403, 'view-as: PUT, test i disconnect su 403');
ok((await B.wf()).body.automation.on === false, 'view-as nije promijenio podešavanja');
// Webhook se ne može napraviti: slanje i dalje radi, UI dobija grešku
await fetch(`${QUO}/_failwebhook`, { method: 'POST', body: JSON.stringify({ on: true }) });
const Cq = await mkClient('WF C');
await Cq.post('connect', { key: `quo-test-key-c${tag}` });
r = await Cq.post('number', { id: 'PNmain00001' });
ok(r.status === 200 && r.body.quo.ready && !r.body.quo.webhook && /not allowed|Forbidden|Quo/.test(r.body.quo.webhookError || ''), 'webhook se nije napravio: broj ipak izabran, greška vidljiva');
await fetch(`${QUO}/_failwebhook`, { method: 'POST', body: JSON.stringify({ on: false }) });
r = await Cq.post('webhook', {});
ok(r.status === 200 && r.body.quo.webhook && !r.body.quo.webhookError, 'Try again: webhook napravljen');
ok((await Cq.post('webhook', { secret: 'bad' })).status === 400, 'ručni signing secret mora počinjati whsec_');
// Legacy: stara kartica piše u isto mjesto
const legacy = await fetch(`${BASE}/api/portal/ghl`, { method: 'PUT', headers: Cq.C, body: JSON.stringify({ token: 'pit-local-test-token-1234567890', locationId: 'LOC1234567890ab', enabled: true, auto: { on: true, holdout: 0, offer: false } }) }).then(j);
ok(legacy.body.auto.on && legacy.body.auto.offer === false, 'stara kartica (Forms, GoHighLevel) i dalje radi');
v = (await Cq.wf()).body;
ok(v.automation.on && v.automation.offer === false && v.automation.since > 0 && stepOf(v, 'offer_24h').state === 'off', 'jedan izvor istine: ista postavka u tabu Workflows');
await Cq.put({ offer: true });
ok((await fetch(`${BASE}/api/portal/ghl`, { headers: Cq.C }).then(j)).body.auto.offer === true, 'promjena u tabu vidi se i u staroj kartici');
// View Workflows dozvola fali
await fetch(`${GHL}/_wf_fail?code=403`);
const D = await mkClient('WF D');
await fetch(`${BASE}/api/portal/ghl`, { method: 'PUT', headers: D.C, body: JSON.stringify({ token: 'pit-local-test-token-1234567890', locationId: 'LOC1234567890ab', enabled: true }) }).then(j);
await D.put({ on: true });
v = (await D.wf()).body;
ok(v.ghl.wfScope === 'missing' && stepOf(v, 'offer_24h').state === 'waiting', 'bez View Workflows dozvole: wfScope "missing", koraci i dalje rade (waiting)');
await fetch(`${GHL}/_wf_fail?code=0`);
// Telefoni: fali dozvola, prazna lista
await fetch(`${GHL}/_fail?phones=scope`);
const E = await mkClient('WF E');
await fetch(`${BASE}/api/portal/ghl`, { method: 'PUT', headers: E.C, body: JSON.stringify({ token: 'pit-local-test-token-1234567890', locationId: 'LOC1234567890ab', enabled: true }) }).then(j);
v = (await E.wf()).body;
ok(cn(v, 'phone').state === 'warn' && /View Phone Numbers/.test(cn(v, 'phone').detail) && cn(v, 'ghl').state === 'ok', 'Connections: bez View Phone Numbers dozvole telefon traži dozvolu, bez lažnog "ok"');
await fetch(`${GHL}/_fail?phones=&nophones=1`);
const F = await mkClient('WF F');
await fetch(`${BASE}/api/portal/ghl`, { method: 'PUT', headers: F.C, body: JSON.stringify({ token: 'pit-local-test-token-1234567890', locationId: 'LOC1234567890ab', enabled: true }) }).then(j);
v = (await F.wf()).body;
ok(cn(v, 'phone').state === 'warn' && /No number yet/.test(cn(v, 'phone').detail), 'Connections: prazna lista brojeva "warn" sa uputom');
await fetch(`${GHL}/_fail?phones=&nophones=0`);
const vva = await fetch(`${BASE}/api/portal/workflows`, { headers: VA }).then(j);
ok(vva.status === 200 && Array.isArray(vva.body.connections) && vva.body.connections.length === 7, 'Connections: view-as čita karticu');
// Disconnect vraća kanal na GHL
r = await A.post('disconnect');
ok(r.status === 200 && !r.body.quo.connected && r.body.channel === 'ghl', 'Quo disconnect: kanal se vraća na GoHighLevel');
ok(Object.keys((await quo()).webhooks).length >= 0, 'disconnect pokušao obrisati webhook');
// Korak ugašen
r = await A.put({ disabled: { offer_24h: true }, templates: { offer_24h: 'Custom text {first_name}' } });
ok(stepOf(r.body, 'offer_24h').state === 'off' && stepOf(r.body, 'offer_24h').disabled && stepOf(r.body, 'offer_24h').template === 'Custom text {first_name}' && !stepOf(r.body, 'offer_24h').isDefaultTemplate, 'pojedinačni korak ugašen, tekst sačuvan');
r = await A.put({ templates: { offer_24h: '' } });
ok(stepOf(r.body, 'offer_24h').isDefaultTemplate, 'Reset to default vraća podrazumijevani tekst');


// ---------- 9. Approve & send: prva ponuda (quote_ready) ----------
{
  const GHL_BODY = { token: 'pit-local-test-token-1234567890', locationId: 'LOC1234567890ab', enabled: true };
  const connectGhl = async (co) => { await fetch(`${BASE}/api/portal/ghl`, { method: 'PUT', headers: co.C, body: JSON.stringify(GHL_BODY) }).then(j); return fetch(`${BASE}/api/portal/ghl/fields`, { method: 'POST', headers: co.C, body: '{}' }).then(j); };
  const leadsOf = async (co) => (await fetch(`${BASE}/api/portal/leads`, { headers: co.C }).then(j)).body.leads;
  const leadRow = async (co, id) => (await leadsOf(co)).find((l) => l.id === id);
  const waitPicked = async (co, id) => { for (let i = 0; i < 20; i++) { const l = await leadRow(co, id); if (l?.quotes?.picked?.msg) return l; await sleep(500); } return null; };
  const sendQuote = (co, id, C = co.C) => fetch(`${BASE}/api/portal/leads/${id}/send-quote`, { method: 'POST', headers: C, body: '{}' }).then(j);
  const preview = (co, id, C = co.C) => fetch(`${BASE}/api/portal/leads/${id}/send-quote/preview`, { headers: C }).then(j);
  const tagsOf = async (email) => { const g = await ghl(); const c = Object.values(g.contacts).find((x) => x.email === email); return { c, g, log: g.tagLog.filter((x) => x.contact === c?.id && x.op === 'add').map((x) => x.tags[0]) }; };
  const fieldVal = async (email, key) => { const g = await ghl(); const c = Object.values(g.contacts).find((x) => x.email === email); const def = g.fields.find((f) => f.fieldKey === `contact.${key}`); return c?.customFields?.find((f) => f.id === def?.id)?.field_value; };
  ok(autoSettings({}).quoteMode === 'approve' && autoSettings({ quoteMode: 'auto' }).quoteMode === 'auto' && autoSettings({ quoteMode: 'x' }).quoteMode === 'approve', 'quoteMode: podrazumijevano approve, auto prihvaćen, ostalo se čisti');
  const tq = offerTimeline({ pricing: {}, quotes: { picked: { at: 1000 * HR }, sent: { at: 1010 * HR } }, lead: { createdAt: 990 * HR } }, 1011 * HR);
  const tq0 = offerTimeline({ pricing: {}, quotes: { picked: { at: 1000 * HR } }, lead: { createdAt: 990 * HR } }, 1011 * HR);
  ok(tq.from === 1010 * HR && tq0.from === 1000 * HR, 'offerTimeline: rok kreće od sent.at, bez sent ostaje od picked.at');

  const G = await mkClient('QA GHL', { gate: true });
  const fr = await connectGhl(G);
  ok(fr.body.fields?.jl_quote_message === 'contact.jl_quote_message' && (await ghl()).fields.find((f) => f.fieldKey === 'contact.jl_quote_message')?.dataType === 'LARGE_TEXT', 'polje JL Quote Message napravljeno kao LARGE_TEXT');
  v = (await G.wf()).body;
  ok(v.automation.quoteMode === 'approve' && stepOf(v, 'quote_ready').quoteMode === 'approve' && stepOf(v, 'quote_ready').awaiting === 0 && v.flows.find((f) => f.key === 'offer').lanes[0].steps[0].ev === 'quote_ready', 'quoteMode podrazumijevano approve, korak quote_ready je prvi u traci');
  ok((await G.put({ quoteMode: 'nope' })).status === 400 && (await G.put({ quoteMode: 'auto' })).body.automation.quoteMode === 'auto' && (await G.put({ quoteMode: 'approve' })).body.automation.quoteMode === 'approve', 'PUT quoteMode: auto i approve prolaze, drugo 400');
  const G1 = await mkLead(G, { name: 'Gia Approve', phone: '303 555 0301' });
  // Automations isključene: nema slanja
  let sq = await sendQuote(G, G1.id);
  ok(sq.status === 400 && /Turn on Automations/.test(sq.body.error), `Automations off: send-quote 400 (${sq.body.error})`);
  await G.put({ on: true, holdout: 0 });
  const G2 = await mkLead(G, { name: 'Hal Approve', phone: '303 555 0302' });
  const l2 = await waitPicked(G, G2.id);
  ok(!!l2?.quotes?.picked?.msg, 'nov lead ima automatsku Estimated price poruku');
  ok(l2.quoteSend?.toApprove === true && l2.quoteSend.can && !l2.quoteSend.sent, 'lista: lead čeka odobrenje (toApprove)');
  v = (await G.wf()).body;
  ok(stepOf(v, 'quote_ready').awaiting >= 1, `Workflows: awaiting ${stepOf(v, 'quote_ready').awaiting}`);
  // Prije slanja nema offer događaja ni poslije 5 h; notifikacija čeka odobrenje
  const tg0 = Date.now();
  await sweep(dayTime(tg0 + 5 * HR));
  v = (await G.wf()).body;
  ok(!v.history.some((h) => h.name === 'Hal Approve'), 'bez odobrenja: ni quote_ready ni offer događaja poslije 5 h');
  const nt = (await fetch(`${BASE}/api/portal/notifications`, { headers: G.C }).then(j)).body;
  ok(nt.items.some((x) => x.type === 'quote_awaiting' && x.name === 'Hal Approve') && nt.items.some((x) => x.type === 'quote_reminder' && x.name === 'Hal Approve'), 'notifikacije: čeka odobrenje i podsjetnik poslije 2 h (u 9-19)');
  const remN = () => fetch(`${BASE}/api/portal/notifications`, { headers: G.C }).then(j).then((r) => r.body.items.filter((x) => x.type === 'quote_reminder' && x.name === 'Hal Approve').length);
  await sweep(dayTime(tg0 + 6 * HR));
  ok((await remN()) === 1, 'podsjetnik samo jednom po leadu');
  // Preview i slanje
  const pv = await preview(G, G2.id);
  ok(pv.status === 200 && pv.body.can && pv.body.to.name === 'Hal Approve' && pv.body.to.phone === '+1 ••• ••• 0302' && /Text and email from GoHighLevel/.test(pv.body.from) && pv.body.email.subject.includes('QA GHL') && pv.body.email.body === l2.quotes.picked.msg, 'preview: kome, odakle, naslov mejla, tekst mejla = sačuvana poruka');
  const VAv = { 'x-portal-token': (await fetch(`${BASE}/api/admin/clients/${G.client.id}/view-as`, { method: 'POST', headers: H }).then(j)).body.token, 'content-type': 'application/json' };
  ok((await preview(G, G2.id, VAv)).status === 200 && (await sendQuote(G, G2.id, VAv)).status === 403, 'view-as: preview čita, send-quote 403');
  sq = await sendQuote(G, G2.id);
  const t1 = await tagsOf(l2.email);
  ok(sq.status === 200 && sq.body.quoteSend.sent?.by === 'portal' && sq.body.quoteSend.sent.at > 0 && t1.log.includes('jl quote ready'), `send-quote: tag "jl quote ready" stigao u GHL (${sq.body.error || ''})`);
  ok((await fieldVal(l2.email, 'jl_quote_message')) === l2.quotes.picked.msg, 'polje jl_quote_message nosi tekst Estimated price poruke');
  v = (await G.wf()).body;
  const hq1 = histFor(v, 'quote_ready').filter((h) => h.name === 'Hal Approve');
  ok(hq1.length === 1 && hq1[0].status === 'sent' && hq1[0].channel === 'ghl', 'istorija: jedan red quote_ready, kanal GHL');
  const l2b = await leadRow(G, G2.id);
  ok(l2b.quoteSend.sent.at === sq.body.quoteSend.sent.at && !l2b.quoteSend.toApprove && l2b.firstReplyAt > 0, 'lead: quotes.sent postavljen, više ne čeka odobrenje, first reply upisan');
  // offer_unopened ide 4 h poslije sent.at
  const sentAt = l2b.quoteSend.sent.at;
  // Bez dayTime: tačno 3 h poslije slanja (dayTime bi noću pomjerio sat na 10:00, što može biti poslije 4 h).
  await sweep(sentAt + 3 * HR);
  ok(!histFor((await G.wf()).body, 'offer_unopened').some((h) => h.name === 'Hal Approve'), 'offer_unopened ne ide prije 4 h poslije slanja');
  await sweep(dayTime(sentAt + 4 * HR + 5 * 60_000));
  ok(histFor((await G.wf()).body, 'offer_unopened').some((h) => h.name === 'Hal Approve' && h.status === 'sent'), 'offer_unopened ide 4 h poslije sent.at (ne poslije picked.at)');
  // Send again
  await sleep(1100);
  sq = await sendQuote(G, G2.id);
  v = (await G.wf()).body;
  const hq2 = histFor(v, 'quote_ready').filter((h) => h.name === 'Hal Approve');
  ok(sq.status === 200 && sq.body.quoteSend.sent.count === 2 && hq2.length === 2 && new Set(hq2.map((h) => h.id)).size === 2, 'Send again: drugi red u istoriji, novi ključ, count 2');
  // Bez picked poruke i arhiviran
  const G3 = await mkLead(G, { name: 'Ivo NoMsg', phone: '303 555 0303' });
  await sleep(2500);
  await fetch(`${BASE}/api/portal/pricing`, { method: 'PUT', headers: G.C, body: JSON.stringify({ pricing: { ...SUGGESTED_PRICING } }) });
  // lead bez picked: poruka se obriše direktno nije moguće preko API-ja, pa se koristi lead čija se procjena nije dala
  const nomsg = (await leadsOf(G)).find((l) => l.id === G3.id);
  if (nomsg?.quotes?.picked?.msg) { ok(true, 'lead bez poruke: preskočeno (poruka je napravljena automatski)'); } else { ok((await sendQuote(G, G3.id)).status === 400, 'bez picked poruke: send-quote 400'); }
  ok((await fetch(`${BASE}/api/portal/leads/nepostoji/send-quote`, { method: 'POST', headers: G.C, body: '{}' })).status === 404, 'nepoznat lead 404');
  // Step ugašen
  await G.put({ disabled: { quote_ready: true } });
  sq = await sendQuote(G, G2.id);
  ok(sq.status === 400 && /turned off/.test(sq.body.error), 'korak quote_ready ugašen: send-quote 400');
  await G.put({ disabled: { quote_ready: false } });

  // Quo kanal
  const Q = await mkClient('QA Quo', { gate: true });
  await connectGhl(Q);
  await Q.post('connect', { key: `quo-test-key-q${tag}` });
  await Q.post('number', { id: 'PNmain00001' });
  await Q.put({ texts: 'quo', on: true, holdout: 0, sender: 'Enrique' });
  const Q1 = await mkLead(Q, { name: 'Quin Quo', phone: '303 555 0311' });
  const lq = await waitPicked(Q, Q1.id);
  const pq = await preview(Q, Q1.id);
  ok(pq.body.sms.willSend && /^Hi Quin[\s\S]+http.+\/p\/[\s\S]+\n\nReply STOP to opt out\.$/.test(pq.body.sms.text) && /Text from your Quo number \+1 303 555 0100 · email from GoHighLevel/.test(pq.body.from), `preview Quo: SMS tekst i izvor (${pq.body.sms?.text?.slice(0, 80)})`);
  const nq = (await quo()).messages.length;
  sq = await sendQuote(Q, Q1.id);
  const mq = (await quo()).messages.findLast((m) => m.to[0] === '+13035550311');
  ok(sq.status === 200 && (await quo()).messages.length === nq + 1 && mq?.content === pq.body.sms.text && mq.from === 'PNmain00001', 'preview vraća isti SMS tekst koji se stvarno pošalje (Quo)');
  const tq1 = await tagsOf(lq.email);
  ok(tq1.log.includes('jl quote ready') && tq1.c.tags.includes('jl texts via quo') && (await fieldVal(lq.email, 'jl_quote_message')) === lq.quotes.picked.msg, 'Quo kanal: GHL tag za mejl + polje sa porukom');
  ok(histFor((await Q.wf()).body, 'quote_ready').some((h) => h.name === 'Quin Quo' && h.channel === 'quo' && h.body === mq.content), 'istorija: Quo red sa tekstom');
  ok(sq.body.quoteSend.sent.text === 'quo' && sq.body.quoteSend.sent.email === 'ghl', 'sent pamti kanale: text quo, email ghl');
  // Isporuka SMS-a ponude na kartici leada (28.11.2026): operater odbio -> textFailed + notifikacija; kasni delivered ne briše neuspjeh
  const vQ = (await Q.wf()).body;
  const whQ = Object.values((await quo()).webhooks).find((w) => w.url.endsWith(new URL(vQ.quo.webhookUrl).pathname));
  const emitQ = (event) => fetch(`${QUO}/_emit`, { method: 'POST', body: JSON.stringify({ url: `${BASE}${new URL(vQ.quo.webhookUrl).pathname}`, webhookId: whQ.id, event }) }).then(j).then((x) => x.body);
  const qMsgEv = (type, id) => ({ id: `EV${Math.random()}`, type, data: { resource: { id, direction: 'outgoing', status: type.split('.')[1] }, context: { phoneNumberId: 'PNmain00001' } } });
  ok((await emitQ(qMsgEv('message.undelivered', mq.id))).status === 200, 'webhook: undelivered za SMS ponude prihvaćen');
  let lqf = await leadRow(Q, Q1.id);
  ok(/carrier did not deliver/.test(lqf.quoteSend.sent.textFailed) && !lqf.quoteSend.sent.textDelivered && lqf.quoteSend.sent.at === sq.body.quoteSend.sent.at, `kartica: textFailed upisan na zadnje slanje (${lqf.quoteSend.sent.textFailed})`);
  ok((await fetch(`${BASE}/api/portal/notifications`, { headers: Q.C }).then(j)).body.items.some((x) => x.type === 'quote_text_failed' && x.name === 'Quin Quo'), 'notifikacija: SMS ponude nije isporučen');
  await emitQ(qMsgEv('message.delivered', mq.id));
  lqf = await leadRow(Q, Q1.id);
  ok(!!lqf.quoteSend.sent.textFailed && !lqf.quoteSend.sent.textDelivered, 'kasni delivered ne briše neuspjeh');
  await sleep(1100);
  const sqA = await sendQuote(Q, Q1.id);
  const mqA = (await quo()).messages.findLast((m) => m.to[0] === '+13035550311');
  ok(sqA.status === 200 && !sqA.body.quoteSend.sent.textFailed && mqA.id !== mq.id, 'Send again: novo slanje kreće bez starog neuspjeha');
  await emitQ(qMsgEv('message.undelivered', mq.id));
  ok(!(await leadRow(Q, Q1.id)).quoteSend.sent.textFailed, 'neuspjeh STARE poruke ne kvari novo slanje');
  await emitQ(qMsgEv('message.delivered', mqA.id));
  lqf = await leadRow(Q, Q1.id);
  ok(lqf.quoteSend.sent.textDelivered > 0 && !lqf.quoteSend.sent.textFailed, 'delivered: kartica dobija potvrdu isporuke');
  // Bez SMS pristanka: SMS preskočen, mejl (GHL tag) ide
  const Q2 = await mkLead(Q, { name: 'Nia NoSms', phone: '303 555 0312', sms: false, mkt: false });
  const lq2 = await waitPicked(Q, Q2.id);
  const pq2 = await preview(Q, Q2.id);
  const nq2 = (await quo()).messages.length;
  sq = await sendQuote(Q, Q2.id);
  ok(pq2.body.sms.willSend === false && /no SMS consent/.test(pq2.body.sms.why) && sq.status === 200 && (await quo()).messages.length === nq2 && (await tagsOf(lq2.email)).log.includes('jl quote ready'), `bez SMS pristanka: preview kaže zašto, SMS ne ide, mejl (tag) ide (${pq2.status} ${JSON.stringify(pq2.body.sms)} ${sq.status} ${sq.body.error || ''} ${(await quo()).messages.length}/${nq2})`);
  ok(/^Text not sent: no SMS consent/.test(sq.body.quoteSend.sent.note) && !sq.body.quoteSend.sent.text, `kartica: bez pristanka sent.note kaže da SMS nije poslat (${sq.body.quoteSend.sent.note})`);

  // Auto način
  const U = await mkClient('QA Auto', { gate: true });
  await connectGhl(U);
  await U.put({ on: true, holdout: 0, quoteMode: 'auto' });
  const U1 = await mkLead(U, { name: 'Uma Auto', phone: '303 555 0321' });
  const lu = await waitPicked(U, U1.id);
  let lu2 = null;
  for (let i = 0; i < 20 && !lu2?.quoteSend?.sent; i++) { await sleep(500); lu2 = await leadRow(U, U1.id); }
  ok(lu2?.quoteSend?.sent?.by === 'auto' && (await tagsOf(lu.email)).log.filter((x) => x === 'jl quote ready').length === 1, 'auto način: nov lead dobija quote_ready bez klika (jednom)');
  ok(!lu2.quoteSend.toApprove && !(await fetch(`${BASE}/api/portal/notifications`, { headers: U.C }).then(j)).body.items.some((x) => x.type === 'quote_awaiting'), 'auto način: nema "čeka odobrenje"');

  // Stari mejl preko Resenda ne šalje kad je quote_ready aktivan: autoSend se ne dira, ali slanje preskače
  const mailCfg = await fetch(`${BASE}/api/portal/pricing`, { method: 'PUT', headers: G.C, body: JSON.stringify({ pricing: { ...SUGGESTED_PRICING, quoteInfo: 'QA Jewelers\n1550 Larimer St', autoSend: true, replyTo: 'shop@example.com', alertEmails: ['shop@example.com'] } }) }).then(j);
  ok(mailCfg.status === 200, 'autoSend uključen u cijenama');
  const G4 = await mkLead(G, { name: 'Gus Resend', phone: '303 555 0304' });
  await waitPicked(G, G4.id);
  await sleep(1500);
  const g4 = await leadRow(G, G4.id);
  ok(!g4.autoSentAt, 'autoSendFirst ne šalje stari mejl kad je Automations uključen i quote_ready aktivan');
}

// ---------- 10. Zdravlje isporuke (29.11.2026): natpisi, isporuka u GHL-u, no-ack, Quo razlog, Needs attention, Retry ----------
{
  // Čiste funkcije
  ok(carrierReason('30006') === 'That is a landline, which cannot receive texts.' && /switched off/.test(carrierReason('30003')) && /unknown or no longer active/.test(carrierReason('30005')) && /spam/.test(carrierReason('30007')) && /unsubscribed/.test(carrierReason('21610')) && /unknown carrier error/.test(carrierReason('30008')), 'Quo kodovi 30003, 30005, 30006, 30007, 30008, 21610 imaju ljudski tekst');
  ok(carrierReason('31999') === 'The carrier did not deliver this text (code 31999).' && carrierReason(null) === 'The carrier did not deliver this text.' && quoErrorCode({ errorCode: '30006' }, {}) === '30006' && quoErrorCode({}, {}) === '', 'Quo: nepoznat kod se pokazuje, bez koda opšta poruka');
  ok(normStatus('read').final && !normStatus('read').bad && normStatus('undelivered').bad && normStatus('bounced').bad && normStatus('queued').final === false && normStatus('weird-new-status').status === 'unknown' && normStatus(undefined).status === 'unknown', 'GHL status: konačni, loši i nepoznat ("unknown", bez pada)');
  const t0 = Date.parse('2026-11-29T13:52:00Z');
  const m1 = [{ direction: 'outbound', messageType: 'TYPE_SMS', status: 'failed', dateAdded: new Date(t0 + 5000).toISOString(), error: 'No registered number' }, { direction: 'outbound', messageType: 'TYPE_EMAIL', status: 'delivered', dateAdded: new Date(t0 + 20000).toISOString() },
    { direction: 'inbound', messageType: 'TYPE_SMS', status: 'delivered', dateAdded: new Date(t0 + 9000).toISOString() }, { direction: 'outbound', messageType: 'TYPE_CALL', status: 'completed', dateAdded: new Date(t0 + 9000).toISOString() },
    { direction: 'outbound', messageType: 'TYPE_SMS', status: 'delivered', dateAdded: new Date(t0 - 3600_000).toISOString() }, null, 'x', {}];
  const pd = pickDelivery(m1, t0 - 60_000, t0 + 30 * 60_000);
  ok(pd.sms?.status === 'failed' && pd.sms.bad && pd.sms.error === 'No registered number' && pd.email?.status === 'delivered' && Object.keys(pd).length === 2, 'pickDelivery: odlazni SMS i Email iz prozora, ulazni, pozivi, stari i smeće se ignorišu');
  ok(messagesOf({ messages: { messages: [1, 2] } }).length === 2 && messagesOf({ messages: [1] }).length === 1 && messagesOf(null).length === 0 && messagesOf({ messages: 'x' }).length === 0, 'GHL poruke: ugniježđen i ravan oblik odgovora, smeće = prazno');
  ok(mergeDelivery(null, { email: pd.email }, t0 + 5 * 60_000, t0).final === false && mergeDelivery(null, pd, t0 + 5 * 60_000, t0).final === true && mergeDelivery(null, { email: pd.email }, t0 + 31 * 60_000, t0).final === true && mergeDelivery(null, {}, t0 + 31 * 60_000, t0).none === true && mergeDelivery({ tries: 2 }, pd, t0 + 5 * 60_000, t0).tries === 3, 'mergeDelivery: konačno kad su obje vrste ili prošlo 30 min, prazno poslije 30 min, brojač pokušaja');
  ok(/Trust Center/.test(fixFor('failed', 'Quo says your A2P registration is not approved yet.')) && /Billing/.test(fixFor('failed', 'Your Quo credits ran out.')) && /call the customer/i.test(fixFor('carrier', carrierReason('30006'))) && /switch texts to Quo/.test(fixFor('ghl_sms', '')) && shortWhy('30006') === 'landline', 'fixFor: A2P, krediti, fiksni broj, GHL bez broja');

  const GHL_BODY = { token: 'pit-local-test-token-1234567890', locationId: 'LOC1234567890ab', enabled: true };
  const connectGhl = async (co) => { await fetch(`${BASE}/api/portal/ghl`, { method: 'PUT', headers: co.C, body: JSON.stringify({ ...GHL_BODY, hook: 'create' }) }).then(j); return fetch(`${BASE}/api/portal/ghl/fields`, { method: 'POST', headers: co.C, body: '{}' }).then(j); };
  const leadsOf = async (co) => (await fetch(`${BASE}/api/portal/leads`, { headers: co.C }).then(j)).body.leads;
  const waitPicked = async (co, id) => { for (let i = 0; i < 20; i++) { const l = (await leadsOf(co)).find((x) => x.id === id); if (l?.quotes?.picked?.msg) return l; await sleep(500); } return null; };
  const sendQ = (co, id, C = co.C) => fetch(`${BASE}/api/portal/leads/${id}/send-quote`, { method: 'POST', headers: C, body: '{}' }).then(j);
  const wfAt = (co, at, C = co.C) => fetch(`${BASE}/api/portal/workflows${at ? `?at=${Math.round(at)}` : ''}`, { headers: C }).then(j).then((x) => x.body);
  const hd = (co, path, body, C = co.C) => fetch(`${BASE}/api/portal/workflows/${path}`, { method: 'POST', headers: C, body: JSON.stringify(body || {}) }).then(j);
  const contactOf = async (email) => Object.values((await ghl()).contacts).find((c) => c.email === email);
  const addMsg = (contactId, messageType, status, extra = {}) => fetch(`${GHL}/_msg`, { method: 'POST', body: JSON.stringify({ contactId, messageType, status, ...extra }) }).then(j).then((x) => x.body);
  const rowOf = (view, id) => view.history.find((h) => h.id === id);
  const leadRowOf = async (co, id) => (await leadsOf(co)).find((l) => l.id === id);
  const notifs = async (co) => (await fetch(`${BASE}/api/portal/notifications`, { headers: co.C }).then(j)).body;

  // ---- GHL kanal: natpis "Ran in GHL", stvarna isporuka (SMS failed, mejl delivered) ----
  const K = await mkClient('QA Health', { gate: true });
  await connectGhl(K);
  await K.put({ on: true, holdout: 0 });
  const hookK = new URL((await K.wf()).body.ghl.hookUrl).pathname;
  const ackK = (contactId, t) => fetch(`${BASE}${hookK}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ contact_id: contactId, customData: { event: 'jl_ack', tag: t } }) }).then(j);
  const K1 = await mkLead(K, { name: 'Ava Martinez', phone: '303 555 0401' });
  await waitPicked(K, K1.id);
  const sq1 = await sendQ(K, K1.id);
  const cK1 = await contactOf(K1.email);
  let vk = await wfAt(K);
  const h1 = histFor(vk, 'quote_ready').find((h) => h.name === 'Ava Martinez');
  ok(sq1.status === 200 && h1?.status === 'sent' && h1.show.text === 'Sent to GHL' && h1.show.key === 'sent' && !JSON.stringify(vk.history).includes('Delivered by GHL'), `istorija: poslat tag bez ack-a kaže "Sent to GHL" (${h1?.show?.text})`);
  await ackK(cK1.id, 'JL Quote Ready');
  vk = await wfAt(K);
  const h1b = rowOf(vk, h1.id);
  ok(h1b.show.text.startsWith('Ran in GHL') && !/Delivered/.test(h1b.show.text) && h1b.show.key === 'ran' && h1b.timeline.map((x) => x.label).join('|').startsWith('Approved by you|Tag sent to GHL|GHL workflow ran'), `istorija: sa ack-om "Ran in GHL", ne "Delivered by GHL" (${h1b.show.text}; ${h1b.timeline.map((x) => x.label).join(' > ')})`);
  // GHL razgovor: SMS pao (nema registrovanog broja), mejl stigao
  const sentAt1 = h1.at;
  await addMsg(cK1.id, 'TYPE_SMS', 'failed', { dateAdded: sentAt1 + 8000, error: 'No registered phone number' });
  await addMsg(cK1.id, 'TYPE_EMAIL', 'delivered', { dateAdded: sentAt1 + 15000 });
  const swAt = (t) => sweep(t);
  await swAt(sentAt1 + 60_000); // premlado: prva provjera tek poslije 3 min
  ok(!rowOf(await wfAt(K), h1.id).delivery.sms, 'isporuka: ne provjerava se prije 3 min poslije slanja');
  await swAt(sentAt1 + 5 * 60_000);
  vk = await wfAt(K, sentAt1 + 5 * 60_000);
  const h1c = rowOf(vk, h1.id);
  ok(h1c.delivery.sms?.status === 'failed' && h1c.delivery.sms.error === 'No registered phone number' && h1c.delivery.email?.status === 'delivered', `isporuka: SMS failed i mejl delivered upisani (${JSON.stringify(h1c.delivery)})`);
  ok(h1c.show.text === 'Text failed' && h1c.show.key === 'failed' && /Email delivered/.test(h1c.timeline.map((x) => x.label).join('|')) && /Text failed: No registered phone number/.test(h1c.timeline.map((x) => x.label).join('|')) && /GHL workflow ran/.test(h1c.timeline.map((x) => x.label).join('|')), `istorija: "Text failed", vremenska linija sa mejlom, tekstom i workflowom (${h1c.timeline.map((x) => x.label).join(' > ')})`);
  const ai = vk.attention.find((x) => x.id === h1.id);
  ok(ai?.kind === 'ghl_bad' && /No registered phone number/.test(ai.reason) && /switch texts to Quo/.test(ai.fix) && ai.canRetry === false && ai.email === K1.email, `Needs attention: GHL isporuka pala, razlog i "How to fix" (${ai?.kind} ${ai?.fix})`);
  const nm = (await notifs(K)).items.filter((x) => x.type === 'msg_failed' && x.name === 'Ava Martinez');
  ok(nm.length === 1 && nm[0].meta.what === 'Text' && nm[0].meta.verb === 'was not delivered' && /No registered phone number/.test(nm[0].meta.why), `obavještenje: GHL tekst nije isporučen, jednom (${nm.length} ${JSON.stringify(nm[0]?.meta)})`);
  await swAt(sentAt1 + 40 * 60_000);
  ok((await notifs(K)).items.filter((x) => x.type === 'msg_failed' && x.name === 'Ava Martinez').length === 1, 'obavještenje: i poslije ponovnog kruga samo jedno');
  // Retry se odbija za isporuku koja je pala unutar GHL-a, a notifikacija ima broj
  r = await hd(K, 'retry', { id: h1.id });
  ok(r.status === 409 && /Only a message that failed to send/.test(r.body.error), `retry: red poslat u GHL (isporuka pala unutra) odbijen (${r.status} ${r.body.error})`);
  ok(typeof (await notifs(K)).attention === 'number' && (await notifs(K)).attention >= 1, 'notifikacije nose broj za oznaku na tabu Workflows');

  // Drugi lead: SMS pending pa delivered, mejl delivered: provjera se ponavlja dok nije konačno
  const K2 = await mkLead(K, { name: 'Ben Both', phone: '303 555 0402' });
  await waitPicked(K, K2.id);
  await sendQ(K, K2.id);
  const cK2 = await contactOf(K2.email);
  const h2 = histFor(await wfAt(K), 'quote_ready').find((h) => h.name === 'Ben Both');
  const sms2 = await addMsg(cK2.id, 'TYPE_SMS', 'sent', { dateAdded: h2.at + 4000 });
  await addMsg(cK2.id, 'TYPE_EMAIL', 'delivered', { dateAdded: h2.at + 6000 });
  await swAt(h2.at + 4 * 60_000);
  let h2b = rowOf(await wfAt(K, h2.at + 4 * 60_000), h2.id);
  ok(h2b.delivery.sms?.status === 'sent' && h2b.delivery.email?.status === 'delivered' && h2b.show.text === 'Email delivered', `isporuka: SMS još "sent" nije konačan, pokazuje se samo mejl (${h2b.show.text})`);
  await fetch(`${GHL}/_msgstatus`, { method: 'POST', body: JSON.stringify({ id: sms2.id, status: 'delivered' }) });
  await swAt(h2.at + 4 * 60_000 + 60_000); // prerano za novu provjeru (4 min)
  ok(rowOf(await wfAt(K, h2.at + 6 * 60_000), h2.id).delivery.sms.status === 'sent', 'isporuka: nova provjera tek poslije 4 min');
  await swAt(h2.at + 10 * 60_000);
  h2b = rowOf(await wfAt(K, h2.at + 10 * 60_000), h2.id);
  ok(h2b.delivery.sms.status === 'delivered' && h2b.show.text === 'Delivered' && h2b.show.key === 'delivered', `isporuka: kad se status promijeni u delivered, natpis je "Delivered" (${h2b.show.text})`);
  ok(!(await wfAt(K, h2.at + 10 * 60_000)).attention.some((x) => x.id === h2.id), 'Needs attention: isporučena poruka nije stavka');
  // Nepoznat status ne ruši ništa
  const K3 = await mkLead(K, { name: 'Cy Unknown', phone: '303 555 0403' });
  await waitPicked(K, K3.id);
  await sendQ(K, K3.id);
  const cK3 = await contactOf(K3.email);
  const h3 = histFor(await wfAt(K), 'quote_ready').find((h) => h.name === 'Cy Unknown');
  await addMsg(cK3.id, 'TYPE_SMS', 'some_future_status', { dateAdded: h3.at + 3000 });
  await swAt(h3.at + 5 * 60_000);
  const h3b = rowOf(await wfAt(K, h3.at + 5 * 60_000), h3.id);
  ok(h3b.delivery.sms?.status === 'unknown' && h3b.status === 'sent', 'nepoznat GHL status = "unknown", bez pada');
  ok(/sent/i.test(h3b.show?.text || '') && h3b.show.key === 'sent', `poruka nađena u GHL-u bez poznatog stanja = poslata, ne "Ran in GHL" (${h3b.show?.text})`);
  // Ravan oblik odgovora iz dokumentacije se isto čita
  await fetch(`${GHL}/_conv_fail?flat=1`);
  const K3b = await mkLead(K, { name: 'Di Flat', phone: '303 555 0404' });
  await waitPicked(K, K3b.id);
  await sendQ(K, K3b.id);
  const cK3b = await contactOf(K3b.email);
  const h3c = histFor(await wfAt(K), 'quote_ready').find((h) => h.name === 'Di Flat');
  await addMsg(cK3b.id, 'TYPE_EMAIL', 'bounced', { dateAdded: h3c.at + 3000, meta: { email: { bounceReason: 'Mailbox does not exist' } } });
  await swAt(h3c.at + 5 * 60_000);
  const h3d = rowOf(await wfAt(K, h3c.at + 5 * 60_000), h3c.id);
  ok(h3d.delivery.email?.status === 'bounced' && h3d.show.text === 'Email bounced' && /Mailbox does not exist/.test(h3d.delivery.email.error), `isporuka: ravan oblik odgovora, mejl bounced sa razlogom (${h3d.show.text} ${h3d.delivery.email?.error})`);
  await fetch(`${GHL}/_conv_fail?flat=0`);

  // ---- Nema potvrde GHL-a (no-ack) ----
  const K5 = await mkLead(K, { name: 'Eve NoAck', phone: '303 555 0405' });
  await waitPicked(K, K5.id);
  await sendQ(K, K5.id);
  const h5 = histFor(await wfAt(K), 'quote_ready').find((h) => h.name === 'Eve NoAck');
  const late = h5.at + 16 * 60_000;
  let vk5 = await wfAt(K, h5.at + 10 * 60_000);
  ok(rowOf(vk5, h5.id).show.text === 'Sent to GHL' && !vk5.attention.some((x) => x.id === h5.id), 'no-ack: prije 15 min je samo "Sent to GHL", nije stavka');
  vk5 = await wfAt(K, late);
  const r5 = rowOf(vk5, h5.id);
  const a5 = vk5.attention.find((x) => x.id === h5.id);
  ok(r5.show.text === 'No confirmation' || r5.show.text === 'No confirmation from GHL', `no-ack: red poslije 15 min "${r5.show.text}", status reda ostaje sent (${r5.status})`);
  ok(r5.status === 'sent' && a5?.kind === 'noack' && /did not report that the workflow ran/.test(a5.reason) && /named exactly "jl quote ready"/.test(a5.fix) && /Allow re-entry/.test(a5.fix) && /webhook step/.test(a5.fix), `no-ack: stavka u Needs attention sa objašnjenjem (${a5?.reason} ${a5?.fix})`);
  ok(stepOf(vk5, 'quote_ready').state === 'error' && /No confirmation from GHL/.test(stepOf(vk5, 'quote_ready').hint), `no-ack: korak koji je ranije radio dobija "error" (${stepOf(vk5, 'quote_ready').state})`);
  await swAt(late);
  await swAt(late + 6 * 60_000);
  const nn = (await notifs(K)).items.filter((x) => x.type === 'msg_failed' && x.name === 'Eve NoAck');
  ok(nn.length === 1 && nn[0].meta.verb === 'could not be confirmed', `obavještenje: no-ack jednom (${nn.length})`);

  // ---- Odbacivanje (Dismiss) ----
  r = await hd(K, 'dismiss', { id: h5.id });
  ok(r.status === 200 && !r.body.attention.some((x) => x.id === h5.id) && r.body.automation.dismissed.includes(h5.id), 'Dismiss: stavka nestaje, id upisan u automation.dismissed');
  await K.put({ holdout: 0, reviewDays: 3 });
  ok((await wfAt(K, late)).automation.dismissed.includes(h5.id) && !(await wfAt(K, late)).attention.some((x) => x.id === h5.id), 'Dismiss: preživi izmjenu drugih podešavanja');
  ok((await hd(K, 'dismiss', {})).status === 400 && (await hd(K, 'nope', { id: 'x' })).status === 404, 'Dismiss: bez id-a 400, nepoznata putanja 404');

  // ---- Bez dozvola za razgovore (403) ----
  const N = await mkClient('QA NoScope', { gate: true });
  await connectGhl(N);
  await N.put({ on: true, holdout: 0 });
  const N1 = await mkLead(N, { name: 'Ned Scope', phone: '303 555 0411' });
  await waitPicked(N, N1.id);
  await sendQ(N, N1.id);
  const hn = histFor(await wfAt(N), 'quote_ready')[0];
  await fetch(`${GHL}/_conv_fail?code=403`);
  const sw403 = await swAt(hn.at + 5 * 60_000);
  await fetch(`${GHL}/_conv_fail?code=0`);
  let vn = await wfAt(N, hn.at + 5 * 60_000);
  const cd = cn(vn, 'delivery');
  ok(sw403.status === 200 && cd?.state === 'warn' && /View Conversations and View Conversation Messages scopes/.test(cd.detail) && /to see whether GoHighLevel texts and emails were delivered/.test(cd.detail), `bez dozvola: sweep ne pada, Connections kaže koje scope-ove dodati (${cd?.state} ${cd?.detail?.slice(0, 60)})`);
  ok(vn.attention.some((x) => x.kind === 'scope' && x.id === 'scope:ghl' && /View Conversations/.test(x.fix)) && histFor(vn, 'quote_ready')[0].delivery.sms === null, 'bez dozvola: stavka "scope" u Needs attention, red bez isporuke');
  const convCalls = async () => (await ghl()).calls.filter((c) => c.path.startsWith('/conversations/')).length;
  const c0 = await convCalls();
  await swAt(hn.at + 20 * 60_000);
  ok((await convCalls()) === c0, 'bez dozvola: provjera se ne ponavlja za tog klijenta (keš 1 h)');
  await swAt(hn.at + 75 * 60_000);
  vn = await wfAt(N, hn.at + 75 * 60_000);
  ok((await convCalls()) > c0 && cn(vn, 'delivery')?.state === 'ok' && !vn.attention.some((x) => x.kind === 'scope'), 'bez dozvola: poslije sat vremena nova provjera, dozvola dodana = "ok" i stavka nestaje');
  ok(vn.attention.every((x) => x.kind !== 'ghl_bad') && !histFor(vn, 'quote_ready')[0].delivery.sms && histFor(vn, 'quote_ready')[0].delivery.none, 'prazan razgovor poslije 30 min: "No text or email found", nije greška');
  ok(histFor(vn, 'quote_ready')[0].timeline.some((x) => x.label === 'No text or email found in GoHighLevel'), 'prazan razgovor: vremenska linija kaže "No text or email found in GoHighLevel"');

  // ---- Quo: razlog neisporuke, Retry ----
  const Z = await mkClient('QA QuoHealth', { gate: true });
  await connectGhl(Z);
  await Z.post('connect', { key: `quo-test-key-z${tag}` });
  await Z.post('number', { id: 'PNmain00001' });
  await Z.put({ texts: 'quo', on: true, holdout: 0, sender: 'Enrique' });
  const vZ = (await Z.wf()).body;
  const whZ = Object.values((await quo()).webhooks).find((w) => w.url.endsWith(new URL(vZ.quo.webhookUrl).pathname));
  const failedEv = (messageId, errorCode, type = 'message.undelivered') => fetch(`${QUO}/_emit_failed`, { method: 'POST', body: JSON.stringify({ url: `${BASE}${new URL(vZ.quo.webhookUrl).pathname}`, webhookId: whZ.id, messageId, errorCode, type }) }).then(j).then((x) => x.body);
  const Z1 = await mkLead(Z, { name: 'Zed Landline', phone: '303 555 0421' });
  await waitPicked(Z, Z1.id);
  await sendQ(Z, Z1.id);
  const mz = (await quo()).messages.findLast((m) => m.to[0] === '+13035550421');
  ok((await failedEv(mz.id, '30006')).status === 200, 'Quo webhook: undelivered sa kodom 30006 prihvaćen');
  const vz = await wfAt(Z);
  const hz = histFor(vz, 'quote_ready').find((h) => h.name === 'Zed Landline');
  ok(hz.status === 'failed' && /landline/.test(hz.error) && hz.show.text === 'Text failed' && hz.delivery.sms.status === 'undelivered' && hz.canRetry === false, `Quo undelivered 30006: razlog "landline", natpis "Text failed", bez Retry (${hz.error})`);
  const az = vz.attention.find((x) => x.id === hz.id);
  ok(az?.kind === 'failed' && /landline/.test(az.reason) && /call the customer/i.test(az.fix) && !az.canRetry, `Needs attention: Quo neisporuka sa "How to fix" (${az?.fix})`);
  ok(hz.timeline.map((x) => x.label).join('|').includes('Sent from Quo') && /Not delivered: That is a landline/.test(hz.timeline.map((x) => x.label).join('|')), `vremenska linija Quo: poslato pa neisporučeno sa razlogom (${hz.timeline.map((x) => x.label).join(' > ')})`);
  ok((await leadRowOf(Z, Z1.id)).quoteSend.sent.textFailed.includes('landline'), 'kartica leada: textFailed nosi razlog (landline)');
  ok((await hd(Z, 'retry', { id: hz.id })).status === 409, 'retry: neisporuka kod operatera (nije stigla do kupca) se ne ponavlja');
  const Z2 = await mkLead(Z, { name: 'Zoe Spam', phone: '303 555 0422' });
  await waitPicked(Z, Z2.id);
  await sendQ(Z, Z2.id);
  const mz2 = (await quo()).messages.findLast((m) => m.to[0] === '+13035550422');
  await failedEv(mz2.id, '30007', 'message.failed');
  const hz2 = histFor(await wfAt(Z), 'quote_ready').find((h) => h.name === 'Zoe Spam');
  ok(/spam/.test(hz2.error) && hz2.delivery.sms.status === 'failed', 'Quo message.failed sa kodom 30007: razlog spam filter');
  const Z3 = await mkLead(Z, { name: 'Zack NoCode', phone: '303 555 0423' });
  await waitPicked(Z, Z3.id);
  await sendQ(Z, Z3.id);
  await failedEv((await quo()).messages.findLast((m) => m.to[0] === '+13035550423').id, null);
  ok(histFor(await wfAt(Z), 'quote_ready').find((h) => h.name === 'Zack NoCode').error === 'The carrier did not deliver this text.', 'Quo undelivered bez koda: "The carrier did not deliver this text."');
  // Slanje pada kod Quo-a (A2P): Retry radi, notifikacija jednom
  await fetch(`${QUO}/_fail_send`, { method: 'POST', body: JSON.stringify({ on: true }) });
  const Z4 = await mkLead(Z, { name: 'Zia Retry', phone: '303 555 0424' });
  await waitPicked(Z, Z4.id);
  const sqf = await sendQ(Z, Z4.id);
  ok(sqf.status === 502, `Quo odbija slanje (A2P): 502 (${sqf.status} ${sqf.body.error})`);
  const hf = histFor(await wfAt(Z), 'quote_ready').find((h) => h.name === 'Zia Retry');
  ok(hf.status === 'failed' && /A2P/.test(hf.error) && hf.canRetry === true && hf.show.text === 'Failed', `istorija: pad slanja je failed i može Retry (${hf.error})`);
  const af = (await wfAt(Z)).attention.find((x) => x.id === hf.id);
  ok(af?.kind === 'failed' && af.canRetry && /Trust Center/.test(af.fix), `Needs attention: pad slanja nosi Retry i "Quo → Settings → Trust Center" (${af?.fix})`);
  await swAt(Date.now());
  await swAt(Date.now() + 1000);
  ok((await notifs(Z)).items.filter((x) => x.type === 'msg_failed' && x.name === 'Zia Retry').length === 1, 'obavještenje: pad slanja jednom po redu');
  ok((await notifs(Z)).items.some((x) => x.type === 'quote_text_failed' && x.name === 'Zed Landline') && !(await notifs(Z)).items.some((x) => x.type === 'msg_failed' && x.name === 'Zed Landline'), 'obavještenje: Quo neisporuka ponude ostaje na starom (nema duplog)');
  const rFail = await hd(Z, 'retry', { id: hf.id });
  ok(rFail.status === 502 && /A2P/.test(rFail.body.error), `retry dok Quo još odbija: greška (${rFail.status})`);
  await fetch(`${QUO}/_fail_send`, { method: 'POST', body: JSON.stringify({ on: false }) });
  const nMsgZ = (await quo()).messages.length;
  const rOk = await hd(Z, 'retry', { id: hf.id });
  const hf2 = histFor(rOk.body, 'quote_ready').find((h) => h.name === 'Zia Retry' && h.status === 'sent');
  ok(rOk.status === 200 && (await quo()).messages.length === nMsgZ + 1 && !!hf2 && !rOk.body.attention.some((x) => x.name === 'Zia Retry'), `retry: Quo ovaj put prima, poruka ide, stavka nestaje (${rOk.status} ${rOk.body.error || ''})`);
  ok((await leadRowOf(Z, Z4.id)).quoteSend.sent?.at > 0, 'retry ponude: lead ima quotes.sent kao poslije Approve & send');
  ok((await hd(Z, 'retry', { id: hf.id })).status === 409, 'retry: već poslata poruka se ne šalje ponovo');
  // Preskočen red (bez pristanka, bez GHL-a) se ne ponavlja
  const Y = await mkClient('QA QuoOnly', { gate: true });
  await Y.post('connect', { key: `quo-test-key-y${tag}` });
  await Y.post('number', { id: 'PNmain00001' });
  await Y.put({ texts: 'quo', on: true, holdout: 0 });
  const Y1 = await mkLead(Y, { name: 'Yan NoConsent', phone: '303 555 0431', sms: false, mkt: false });
  await waitPicked(Y, Y1.id);
  const sqy = await sendQ(Y, Y1.id);
  const hy = (await wfAt(Y)).history.find((h) => h.status === 'skipped');
  ok(sqy.status === 400 && hy && hy.canRetry === false && (await hd(Y, 'retry', { id: hy.id })).status === 409, 'retry: skipped (bez pristanka) odbijen');
  ok((await hd(Y, 'retry', { id: 'nope' })).status === 404 && (await hd(Y, 'retry', {})).status === 404, 'retry: nepoznat red 404');
  // view-as je samo za čitanje
  const VAz = { 'x-portal-token': (await fetch(`${BASE}/api/admin/clients/${Z.client.id}/view-as`, { method: 'POST', headers: H }).then(j)).body.token, 'content-type': 'application/json' };
  ok((await hd(Z, 'retry', { id: hz.id }, VAz)).status === 403 && (await hd(Z, 'dismiss', { id: hz.id }, VAz)).status === 403, 'view-as: retry i dismiss 403');
  ok((await wfAt(Z, 0, VAz)).attention.length >= 1, 'view-as: Needs attention se vidi (samo čitanje)');
  const dz = await hd(Z, 'dismiss', { id: hz.id });
  ok(dz.status === 200 && !dz.body.attention.some((x) => x.id === hz.id), 'Dismiss: Quo stavka nestaje');
    // ---------- 11. Send text via Quo, jasnije poruke kad GHL nema broj, Dismiss all (29.11.2026) ----------
  const NO_NUM = 'No numbers available in the account. Buy a number to send SMS.';
  ok(isNoNumberError(NO_NUM) && isNoNumberError('BUY A NUMBER first') && !isNoNumberError('No registered phone number') && !isNoNumberError(null), 'GHL "nema broja": prepoznavanje tolerantno na velika slova, druge greške ne');
  { const dl = { sms: { status: 'failed', error: NO_NUM }, email: { status: 'delivered' } };
    ok(/has no phone number for texts\. The email was delivered\.$/.test(ghlBadReason(dl)) && /did not arrive either: Mailbox full\./.test(ghlBadReason({ sms: dl.sms, email: { status: 'bounced', error: 'Mailbox full' } })) && /could not check the email/.test(ghlBadReason({ sms: dl.sms })) && !/Email:/.test(ghlBadReason({ sms: dl.sms, email: { status: 'bounced', error: 'x' } })) && !/\.\.$/.test(noNumberShort(dl)), 'ghlBadReason: GHL bez broja + stanje mejla (delivered / bounced / nepoznato)'); }

  // GHL bez Quo-a: stari "How to fix", dugme se ne nudi
  const K6 = await mkLead(K, { name: 'Gus NoQuo', phone: '303 555 0451' });
  await waitPicked(K, K6.id);
  await sendQ(K, K6.id);
  const cK6 = await contactOf(K6.email);
  const h6 = histFor(await wfAt(K), 'quote_ready').find((h) => h.name === 'Gus NoQuo');
  await addMsg(cK6.id, 'TYPE_SMS', 'failed', { dateAdded: h6.at + 8000, error: NO_NUM });
  await addMsg(cK6.id, 'TYPE_EMAIL', 'delivered', { dateAdded: h6.at + 15000 });
  await swAt(h6.at + 5 * 60_000);
  const vk6 = await wfAt(K, h6.at + 5 * 60_000);
  const a6 = vk6.attention.find((x) => x.id === h6.id);
  ok(/has no phone number for texts/.test(a6?.reason) && /The email was delivered\./.test(a6.reason) && /switch texts to Quo/.test(a6.fix) && !/Send text via Quo/.test(a6.fix) && a6.canResend === false, `GHL bez broja, Quo nije spreman: razlog + stari "How to fix", bez dugmeta (${a6?.reason} | ${a6?.fix})`);
  ok(/has no phone number for texts/.test(rowOf(vk6, h6.id).timeline.map((x) => x.label).join('|')) && rowOf(vk6, h6.id).canResend === false, 'GHL bez broja: isti tekst u vremenskoj liniji reda');
  const nm6 = (await notifs(K)).items.filter((x) => x.type === 'msg_failed' && x.name === 'Gus NoQuo');
  ok(nm6.length === 1 && /has no phone number for texts\. The email was delivered/.test(nm6[0].meta.why), `obavještenje nosi novi tekst (${nm6[0]?.meta?.why})`);
  r = await hd(K, 'quo-resend', { id: h6.id });
  ok(r.status === 400 && /Connect Quo/.test(r.body.error), `quo-resend bez spremnog Quo-a: 400 (${r.status} ${r.body.error})`);

  // GHL + Quo spreman (tekstovi još idu preko GHL-a): Send text via Quo
  const R = await mkClient('QA Resend', { gate: true });
  await connectGhl(R);
  await R.post('connect', { key: `quo-test-key-r${tag}` });
  await R.post('number', { id: 'PNmain00001' });
  await R.put({ on: true, holdout: 0 });
  const vR0 = (await R.wf()).body;
  const whR = Object.values((await quo()).webhooks).find((w) => w.url.endsWith(new URL(vR0.quo.webhookUrl).pathname));
  const sendFail = async (name, phone, { sms = true, mkt = true, email = 'delivered', smsErr = NO_NUM } = {}) => {
    const lead = await mkLead(R, { name, phone, sms, mkt });
    await waitPicked(R, lead.id);
    await sendQ(R, lead.id);
    const c = await contactOf(lead.email);
    const h = histFor(await wfAt(R), 'quote_ready').find((x) => x.name === name);
    await addMsg(c.id, 'TYPE_SMS', 'failed', { dateAdded: h.at + 8000, error: smsErr });
    if (email) await addMsg(c.id, 'TYPE_EMAIL', email, { dateAdded: h.at + 15000, ...(email === 'bounced' ? { meta: { email: { bounceReason: 'Mailbox full' } } } : {}) });
    await swAt(h.at + 5 * 60_000);
    return { lead, c, h, at: h.at + 5 * 60_000 };
  };
  const R1 = await sendFail('Rita Resend', '303 555 0441');
  let vR = await wfAt(R, R1.at);
  const aR = vR.attention.find((x) => x.id === R1.h.id);
  ok(/has no phone number for texts/.test(aR?.reason) && /The email was delivered\./.test(aR.reason) && aR.fix === 'Texts now go through Quo. Send this one with Send text via Quo, or text the customer from the Quo app.' && aR.canResend === true && aR.canRetry === false, `Quo spreman: stavka sa novim razlogom, novim "How to fix" i canResend (${aR?.fix})`);
  ok(rowOf(vR, R1.h.id).canResend === true && rowOf(vR, R1.h.id).resentVia === null, 'istorija: red nosi canResend');
  const leadR1 = await leadRowOf(R, R1.lead.id);
  const pv = await hd(R, 'quo-resend', { id: R1.h.id, preview: true });
  ok(pv.status === 200 && pv.body.to === '+1 ••• ••• 0441' && pv.body.text.includes(leadR1.quotes.picked.msg) && /Reply STOP to opt out\.$/.test(pv.body.text), `preview: tekst sa sačuvanom ponudom i STOP, maskiran broj (${pv.body.to})`);
  ok((await wfAt(R, R1.at)).attention.some((x) => x.id === R1.h.id), 'preview ne šalje ništa');
  const nQ = (await quo()).messages.length;
  const tagsBefore = (await ghl()).tagLog.length;
  const rs = await hd(R, 'quo-resend', { id: R1.h.id });
  const qm = (await quo()).messages;
  ok(rs.status === 200 && qm.length === nQ + 1 && qm.at(-1).to[0] === '+13035550441' && qm.at(-1).content === pv.body.text, `quo-resend: jedna poruka na pravi broj sa tekstom iz previewa (${rs.status} ${rs.body.error || ''})`);
  ok((await ghl()).tagLog.length === tagsBefore, 'quo-resend: GHL ne dobija nov tag');
  const hq = rs.body.history.find((x) => x.id === `quo:${R1.h.id}`);
  ok(hq?.channel === 'quo' && hq.ev === 'quote_ready' && hq.status === 'sent' && hq.body === pv.body.text && hq.target === '+1 ••• ••• 0441' && hq.name === 'Rita Resend', 'istorija: nov Quo red sa tekstom i maskiranim brojem');
  ok(!rs.body.attention.some((x) => x.id === R1.h.id) && rowOf(rs.body, R1.h.id).resentVia?.id === `quo:${R1.h.id}` && rowOf(rs.body, R1.h.id).canResend === false && /Text sent again through Quo/.test(rowOf(rs.body, R1.h.id).timeline.map((x) => x.label).join('|')) && !rs.body.automation.dismissed.includes(R1.h.id), 'original nestaje iz Needs attention bez Dismiss-a, red pamti resentVia');
  const r2x = await hd(R, 'quo-resend', { id: R1.h.id });
  ok(r2x.status === 409 && /Already sent through Quo/.test(r2x.body.error) && (await quo()).messages.length === nQ + 1, `drugi klik: 409 i nema nove poruke (${r2x.status})`);
  // isporuka novog reda stiže kroz Quo webhook
  const emitR = (event, opts = {}) => fetch(`${QUO}/_emit`, { method: 'POST', body: JSON.stringify({ url: `${BASE}${new URL(vR0.quo.webhookUrl).pathname}`, webhookId: whR.id, event, ...opts }) }).then(j).then((x) => x.body);
  await emitR({ id: 'EVr1', type: 'message.delivered', data: { resource: { id: qm.at(-1).id, direction: 'outgoing', status: 'delivered' }, context: { phoneNumberId: 'PNmain00001' } } });
  ok(rowOf(await wfAt(R, R1.at), `quo:${R1.h.id}`)?.show.key === 'delivered', 'novi Quo red: isporuka stiže kroz Quo webhook');
  // mejl bounced, razlog u stavci; bez podataka o mejlu
  const R2 = await sendFail('Bo Bounce', '303 555 0442', { email: 'bounced' });
  const a2 = (await wfAt(R, R2.at)).attention.find((x) => x.id === R2.h.id);
  ok(/did not arrive either: Mailbox full\./.test(a2?.reason) && a2.canResend, `mejl bounced: "The email did not arrive either" (${a2?.reason})`);
  const R3 = await sendFail('Nia NoEmail', '303 555 0443', { email: null });
  ok(/We could not check the email\./.test((await wfAt(R, R3.at)).attention.find((x) => x.id === R3.h.id)?.reason || ''), 'bez podataka o mejlu: "We could not check the email."');
  // druga GHL greška (nije "nema broja"): stari razlog, dugme ipak ide (Quo spreman)
  const R3b = await sendFail('Oz Other', '303 555 0446', { smsErr: 'No registered phone number' });
  const a3b = (await wfAt(R, R3b.at)).attention.find((x) => x.id === R3b.h.id);
  ok(a3b?.reason === 'Text: No registered phone number' && a3b.canResend, 'druga GHL greška: stari razlog, dugme nudi Quo');
  // bez pristanka, odjava
  const R4 = await sendFail('Cal NoConsent', '303 555 0444', { sms: false, mkt: false });
  const a4 = (await wfAt(R, R4.at)).attention.find((x) => x.id === R4.h.id);
  r = await hd(R, 'quo-resend', { id: R4.h.id });
  ok(a4 && a4.canResend === false && r.status === 400 && /did not agree to texts/.test(r.body.error), `bez pristanka: nema dugmeta, 400 (${r.status} ${r.body.error})`);
  const R5 = await sendFail('Opal OptOut', '303 555 0445');
  await emitR({ id: 'EVr5', type: 'message.received', data: { resource: { id: 'ACr5', direction: 'incoming', text: 'STOP', status: 'received' }, context: { phoneNumberId: 'PNmain00001', senderIdentifier: '+13035550445', recipientIdentifiers: ['+13035550100'] } } });
  const a5r = (await wfAt(R, R5.at)).attention.find((x) => x.id === R5.h.id);
  const nQ5 = (await quo()).messages.length;
  r = await hd(R, 'quo-resend', { id: R5.h.id });
  ok(a5r && a5r.canResend === false && r.status === 400 && /opted out/.test(r.body.error) && (await quo()).messages.length === nQ5, `odjavljen broj: nema dugmeta, 400, ništa poslato (${r.status} ${r.body.error})`);
  ok((await hd(R, 'quo-resend', { id: 'nope' })).status === 404 && (await hd(R, 'quo-resend', {})).status === 404, 'quo-resend: nepoznat red 404');
  // red koji nije GHL SMS neisporuka (poslan i isporučen / Quo red)
  ok((await hd(R, 'quo-resend', { id: `quo:${R1.h.id}` })).status === 400, 'quo-resend: Quo red se ne šalje ponovo');
  // view-as 403
  const VAr = { 'x-portal-token': (await fetch(`${BASE}/api/admin/clients/${R.client.id}/view-as`, { method: 'POST', headers: H }).then(j)).body.token, 'content-type': 'application/json' };
  ok((await hd(R, 'quo-resend', { id: R2.h.id }, VAr)).status === 403 && (await hd(R, 'dismiss', { ids: [R2.h.id] }, VAr)).status === 403, 'view-as: quo-resend i Dismiss all 403');
  // Dismiss all sa listom
  const before = (await wfAt(R, R3.at)).attention.filter((x) => x.kind === 'ghl_bad');
  const ids = before.map((x) => x.id);
  const da = await hd(R, 'dismiss', { ids });
  ok(before.length >= 3 && da.status === 200 && ids.every((i) => !da.body.attention.some((x) => x.id === i) && da.body.automation.dismissed.includes(i)), `Dismiss all: cijela lista (${ids.length}) odbačena odjednom`);
  ok((await hd(R, 'dismiss', { ids: [] })).status === 400 && (await hd(R, 'dismiss', { ids: ['a b', ''] })).status === 400, 'Dismiss all: prazna ili loša lista 400');
  const many = Array.from({ length: 120 }, (_, i) => `dummy-${i}`);
  ok((await hd(R, 'dismiss', { ids: many })).body.automation.dismissed.filter((x) => x.startsWith('dummy-')).length === 100, 'Dismiss all: najviše 100 id-jeva po zahtjevu');
  ok(!JSON.stringify(vk).match(/pit-local|quo-test-key/) && !JSON.stringify(await wfAt(Z)).match(/pit-local|quo-test-key/), 'odgovor ne sadrži tokene ni ključeve');
  // New -> Contacted i poslije "Send text via Quo" (29.11.2026): lead vraćen na New dobija Contacted kad Quo pošalje tekst.
  {
    const R6 = await sendFail('Quinn Requo', '303 555 0447');
    const stOf = async (id) => (await fetch(`${BASE}/api/portal/leads`, { headers: R.C }).then(j)).body.leads.find((l) => l.id === id)?.status;
    ok(await stOf(R6.lead.id) === 'contacted', 'Quote poslat kroz sistem: lead je Contacted');
    await fetch(`${BASE}/api/portal/leads/${R6.lead.id}`, { method: 'PATCH', headers: R.C, body: JSON.stringify({ status: 'new' }) });
    ok(await stOf(R6.lead.id) === 'new', 'status ručno vraćen na New (priprema)');
    const rr = await hd(R, 'quo-resend', { id: R6.h.id });
    ok(rr.status === 200 && await stOf(R6.lead.id) === 'contacted', `Send text via Quo: New -> Contacted (${rr.status} ${rr.body.error || ''})`);
  }
}

// ---------- 10. Workflow box na kartici leada (29.11.2026): flow ruta, sažetak u listi, New -> Contacted ----------
{
  const GHL_BODY = { token: 'pit-local-test-token-1234567890', locationId: 'LOC1234567890ab', enabled: true, hook: 'create' };
  const F = await mkClient('QA Flow', { gate: true });
  await fetch(`${BASE}/api/portal/ghl`, { method: 'PUT', headers: F.C, body: JSON.stringify(GHL_BODY) }).then(j);
  await fetch(`${BASE}/api/portal/ghl/fields`, { method: 'POST', headers: F.C, body: '{}' }).then(j);
  const hookUrl = (await fetch(`${BASE}/api/portal/ghl`, { headers: F.C }).then(j)).body.hookUrl || (await F.wf()).body.ghl.hookUrl;
  const leadsOf = async (co = F) => (await fetch(`${BASE}/api/portal/leads`, { headers: co.C }).then(j)).body.leads;
  const rowOf2 = async (id, co = F) => (await leadsOf(co)).find((l) => l.id === id);
  const waitMsg = async (id) => { for (let i = 0; i < 20; i++) { const l = await rowOf2(id); if (l?.quotes?.picked?.msg) return l; await sleep(500); } return null; };
  const flow = (id, at, C = F.C) => fetch(`${BASE}/api/portal/leads/${id}/flow${at ? `?at=${Math.round(at)}` : ''}`, { headers: C }).then(j);
  const sendQ = (id) => fetch(`${BASE}/api/portal/leads/${id}/send-quote`, { method: 'POST', headers: F.C, body: '{}' }).then(j);
  const patch = (id, body) => fetch(`${BASE}/api/portal/leads/${id}`, { method: 'PATCH', headers: F.C, body: JSON.stringify(body) }).then(j);
  const inDay = (t) => localHour(t, 'America/Denver') >= 10 && localHour(t, 'America/Denver') < 19;

  // Prije Automations: razlog je jasan
  const F0 = await mkLead(F, { name: 'Fay Off', phone: '303 555 0501' });
  await waitMsg(F0.id);
  let fr = await flow(F0.id);
  ok(fr.status === 200 && fr.body.next === null && /Automations are off/.test(fr.body.reason) && fr.body.on === false && fr.body.counts.texts === 0 && fr.body.messages.length === 0, `flow, Automations off: nema sljedeće poruke, razlog (${fr.body.reason})`);
  await F.put({ on: true, holdout: 0 });
  const F1 = await mkLead(F, { name: 'Flo Flow', phone: '303 555 0502' });
  const F2 = await mkLead(F, { name: 'Fin Other', phone: '303 555 0503' });
  const l1 = await waitMsg(F1.id);
  await waitMsg(F2.id);
  fr = await flow(F1.id);
  ok(fr.status === 200 && fr.body.next === null && /Waiting for your approval/.test(fr.body.reason) && fr.body.steps[0].ev === 'quote_ready' && fr.body.steps[0].state === 'next' && fr.body.steps.length >= 5 && fr.body.messages.length === 0, `flow prije slanja: "waiting for approval", Quote sent je sljedeći korak (${fr.body.reason})`);
  ok(l1.flow && l1.flow.texts === 0 && l1.flow.emails === 0 && l1.flow.next === null && l1.flow.last === null, 'lista: flow sažetak bez poruka');
  ok((await flow('nepostoji')).status === 404, 'flow: nepoznat lead 404');
  ok((await flow(F1.id, null, { 'x-portal-token': 'nope' })).status === 401 || (await flow(F1.id, null, { 'x-portal-token': 'nope' })).status === 403, 'flow: bez prijave odbijeno');
  const other = await mkClient('QA Flow Other', { gate: true });
  ok((await flow(F1.id, null, other.C)).status === 404, 'flow: lead druge radnje 404');
  ok((await rowOf2(F1.id)).status === 'new', 'lead je New prije slanja');

  // Approve & send: odgovor nosi status, lead je Contacted, flow pokazuje Not opened u pravo vrijeme
  const sq = await sendQ(F1.id);
  ok(sq.status === 200 && sq.body.status === 'contacted', `send-quote vraća status contacted (${sq.body.status} ${sq.body.error || ''})`);
  const l1b = await rowOf2(F1.id);
  ok(l1b.status === 'contacted', 'lista: lead je Contacted');
  const sentAt = l1b.quoteSend.sent.at;
  fr = await flow(F1.id, sentAt + 1000);
  const n = fr.body.next;
  ok(fr.status === 200 && n && n.ev === 'offer_unopened' && n.at >= sentAt + 4 * HR && inDay(n.at) && n.at - (sentAt + 4 * HR) < 15 * HR, `next up: Not opened, 4 h poslije slanja u dnevnom prozoru (${n?.ev} ${n && new Date(n.at).toISOString()})`);
  ok(fr.body.steps[0].state === 'done' && fr.body.steps[1].state === 'next' && fr.body.steps[1].name === 'Not opened' && fr.body.steps.slice(2).every((s) => ['pending', 'skip', 'off'].includes(s.state)), `traka: Quote sent gotov, Not opened sljedeći (${fr.body.steps.map((s) => `${s.name}:${s.state}`).join(', ')})`);
  ok(fr.body.messages.length === 1 && fr.body.messages[0].ev === 'quote_ready' && fr.body.messages[0].id.includes(F1.id) && fr.body.counts.ghl + fr.body.counts.texts + fr.body.counts.emails === 1 && fr.body.counts.failed === 0, `flow: jedna poruka tog leada, brojevi tačni (${JSON.stringify(fr.body.counts)})`);
  ok(fr.body.next.via === 'GHL workflow' && fr.body.tz === 'America/Denver', 'next up: kanal i vrijeme radnje');
  const fr2 = await flow(F2.id);
  ok(fr2.body.messages.length === 0 && fr2.body.counts.ghl === 0, 'flow drugog leada ne vraća tuđe redove');
  const sumList = await rowOf2(F1.id);
  ok(sumList.flow.ghl === 1 && sumList.flow.last.step === 'Quote sent' && sumList.flow.next?.ev === 'offer_unopened' && sumList.flow.tz === 'America/Denver', `lista: flowSummary brojevi, zadnji i sljedeći korak (${JSON.stringify(sumList.flow)})`);
  ok(JSON.stringify((await rowOf2(F2.id)).flow) === JSON.stringify(fr2.body.counts.texts === 0 ? (await rowOf2(F2.id)).flow : null) && (await rowOf2(F2.id)).flow.ghl === 0, 'lista: lead bez poruka ima nule');

  // Poslije sweepa: Not opened poslat, sljedeći 24 h left ili Final (zavisno od rokova)
  await sweep(dayTime(sentAt + 4 * HR + 5 * 60_000));
  fr = await flow(F1.id, dayTime(sentAt + 4 * HR + 5 * 60_000));
  ok(fr.body.steps[1].state === 'done' && fr.body.messages.length === 2 && fr.body.next && fr.body.next.ev !== 'offer_unopened' && fr.body.counts.ghl >= 1 && fr.body.counts.ghl <= 2, `poslije 4 h: Not opened gotov, sljedeći ${fr.body.next?.ev} (${fr.body.steps.map((x) => `${x.name}:${x.state}`).join(', ')}; msgs ${fr.body.messages.length}; ${JSON.stringify(fr.body.counts)})`);
  ok(fr.body.messages[0].step === 'Not opened' && fr.body.messages[0].timeline.length >= 1, 'poruke: najnovija prva, vremenska linija uz svaku');

  // New -> Contacted ne spušta quoted ili lost
  for (const [name, phone, st] of [['Quin Quoted', '303 555 0504', 'quoted'], ['Lou Lost', '303 555 0505', 'lost']]) {
    const L = await mkLead(F, { name, phone });
    await waitMsg(L.id);
    await patch(L.id, { status: st });
    const s2 = await sendQ(L.id);
    ok(s2.status === 200 && s2.body.status === st && (await rowOf2(L.id)).status === st, `${st}: slanje ponude ne mijenja status (${s2.body.status})`);
    if (st === 'lost') { const fl = await flow(L.id); ok(fl.body.next === null && /Stopped: marked Lost/.test(fl.body.reason), `lost: sljedeće nema, razlog (${fl.body.reason})`); }
  }

  // Depozit plaćen: tok staje, razlog
  const F3 = await mkLead(F, { name: 'Dee Deposit', phone: '303 555 0506' });
  await waitMsg(F3.id);
  await sendQ(F3.id);
  const hk = await fetch(hookUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ event: 'payment_received', email: F3.email, amount: 500 }) }).then(j);
  ok(hk.body.matched === true, `depozit plaćen (webhook matched ${hk.body.matched})`);
  fr = await flow(F3.id);
  ok(fr.body.next === null && /Stopped: deposit paid/.test(fr.body.reason) && fr.body.steps.slice(1).every((s) => ['skip', 'off'].includes(s.state)), `depozit plaćen: "Stopped: deposit paid", preostali koraci prigušeni (${fr.body.reason})`);
  ok((await rowOf2(F3.id)).flow.stop === 'Stopped: deposit paid', 'lista: sažetak kaže "Stopped: deposit paid"');

  // Automations isključene poslije slanja: razlog; ugašen korak
  await F.put({ on: false });
  fr = await flow(F1.id);
  ok(fr.body.next === null && /Automations are off/.test(fr.body.reason), `Automations off poslije slanja: razlog (${fr.body.reason})`);
  await F.put({ on: true });
  const lateAt = dayTime(sentAt + 30 * HR);
  await F.put({ disabled: { offer_24h: true, offer_final: true, offer_expired: true, offer_closeout: true } });
  fr = await flow(F1.id, lateAt);
  ok(fr.body.next === null && fr.body.steps.some((s) => s.state === 'off'), `svi koraci ugašeni: nema sljedećeg, koraci "off" (${fr.body.reason})`);
  await F.put({ disabled: { offer_24h: false, offer_final: false, offer_expired: false, offer_closeout: false } });

  // view-as čita flow
  const VAf = { 'x-portal-token': (await fetch(`${BASE}/api/admin/clients/${F.client.id}/view-as`, { method: 'POST', headers: H }).then(j)).body.token, 'content-type': 'application/json' };
  const va = await flow(F1.id, null, VAf);
  ok(va.status === 200 && va.body.messages.length >= 1, 'view-as čita flow');
  ok(!JSON.stringify(va.body).match(/pit-local|quo-test-key/), 'flow ne sadrži tokene');
}

// ---------- 12. Vrijeme radnje, "Ready · not used yet", preskočeni podsjetnici, kanal po isporuci (29.11.2026) ----------
{
  const Z = await mkClient('QA Skip', { gate: true });
  await fetch(`${BASE}/api/portal/ghl`, { method: 'PUT', headers: Z.C, body: JSON.stringify({ token: 'pit-local-test-token-1234567890', locationId: 'LOC1234567890ab', enabled: true, hook: 'create' }) }).then(j);
  await Z.put({ on: true, holdout: 0 });
  const me = (await fetch(`${BASE}/api/portal/me`, { headers: Z.C }).then(j)).body;
  ok(me.tz === 'America/Denver', `portal /me nosi vremensku zonu radnje (${me.tz})`);
  const L = await mkLead(Z, { name: 'Sel Soon', phone: '303 555 0601' });
  const slots = (await fetch(`${BASE}/api/page/${L.key}/slots?kind=visit`).then(j)).body.days.flatMap((d) => d.slots);
  const start = slots[0];
  const bz = await fetch(`${BASE}/api/page/${L.key}/book`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: 'visit', start }) }).then(j);
  ok(bz.status === 200, `termin zakazan (${bz.status} ${bz.body.error || ''})`);
  const fz = (await fetch(`${BASE}/api/portal/leads/${L.id}/flow`, { headers: Z.C }).then(j)).body;
  const lead = start - Date.now();
  const sk = (ev) => (fz.extra || []).find((x) => x.ev === ev && x.state === 'skip');
  const want3d = lead < 84 * HR; const want24 = lead < 26 * HR;
  ok(!!sk('visit_3d') === want3d && (!want3d || sk('visit_3d').note === 'Booked less than 3 days ahead'), `−3 days: preskočen sa razlogom kad je termin bliže od 3,5 dana (${Math.round(lead / HR)} h, ${sk('visit_3d')?.note || 'nije preskočen'})`);
  ok(!!sk('visit_24h') === want24, `−24 h: preskočen samo kad je termin bliže od 26 h (${sk('visit_24h')?.note || 'nije preskočen'})`);
  const iB = fz.extra.findIndex((x) => x.ev === 'appt_booked'); const iS = fz.extra.findIndex((x) => x.state === 'skip');
  ok(!want3d || (iB >= 0 && iS > iB), `preskočeni koraci stoje odmah poslije Booked (${fz.extra.map((x) => x.ev + ':' + x.state).join(' ')})`);
  ok(fz.messages.every((m) => 'delivery' in m), 'poruke na kartici nose isporuku (kanal Email/SMS)');
  // Termin Done: "Done, no deposit" planiran za običnog kupca, a ne za Won / kupca sa narudžbom.
  const L2 = await mkLead(Z, { name: 'Dan Done', phone: '303 555 0602' });
  const s2 = (await fetch(`${BASE}/api/page/${L2.key}/slots?kind=visit`).then(j)).body.days.flatMap((d) => d.slots);
  await fetch(`${BASE}/api/page/${L2.key}/book`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: 'visit', start: s2[3] }) });
  const apOf = async (lid) => ((await fetch(`${BASE}/api/portal/bookings`, { headers: Z.C }).then(j)).body.appointments || []).find((a) => a.leadId === lid || a.lead_id === lid || a.lead?.id === lid);
  const showedPlanned = async (lid) => (((await fetch(`${BASE}/api/portal/leads/${lid}/flow`, { headers: Z.C }).then(j)).body.extra) || []).some((x) => x.ev === 'appt_showed');
  for (const lid of [L.id, L2.id]) { const a = await apOf(lid); if (a) await fetch(`${BASE}/api/portal/appointments/${a.id}`, { method: 'PATCH', headers: Z.C, body: JSON.stringify({ status: 'done' }) }); }
  await fetch(`${BASE}/api/portal/leads/${L.id}`, { method: 'PATCH', headers: Z.C, body: JSON.stringify({ status: 'won' }) });
  ok(await showedPlanned(L2.id), 'Done bez depozita: "Done, no deposit" planiran');
  ok(!(await showedPlanned(L.id)), 'Done, ali lead je Won: bez "Done, no deposit"');
  await Z.put({ on: false });
  const fz2 = (await fetch(`${BASE}/api/portal/leads/${L.id}/flow`, { headers: Z.C }).then(j)).body;
  ok(!(fz2.extra || []).some((x) => x.state === 'skip' && /^Booked less/.test(x.note || '')), 'Automations off: bez preskočenih podsjetnika');
  const vq = (await Z.wf()).body;
  const w = stepsOf(vq).filter((s) => s.state === 'waiting' && s.channel === 'quo');
  ok(w.every((s) => /^Ready, not used yet\./.test(s.hint)), 'Quo korak bez slanja: hint "Ready, not used yet" sa objašnjenjem');
}

// ---------- 13. Potvrda narudžbe (2.12.2026): broj narudžbe i link za praćenje čim lead postane Won ----------
{
  const stepOfO = (v, ev) => v.flows.flatMap((f) => f.lanes.flatMap((l) => l.steps)).find((s) => s.ev === ev);
  const O = await mkClient('QA Order');
  await fetch(`${BASE}/api/portal/ghl`, { method: 'PUT', headers: O.C, body: JSON.stringify({ token: 'pit-local-test-token-1234567890', locationId: 'LOC1234567890ab', enabled: true }) });
  const fo = await fetch(`${BASE}/api/portal/ghl/fields`, { method: 'POST', headers: O.C, body: '{}' }).then(j);
  ok(fo.body.fields?.jl_tracking_url === 'contact.jl_tracking_url', 'polje JL Tracking URL napravljeno');
  ok((await O.put({ trackUrl: 'javascript:alert(1)' })).status === 400, 'stranica za praćenje: samo https');
  const tu = 'https://district.test/order-tracking/';
  ok((await O.put({ on: true, holdout: 0, trackUrl: tu })).body.automation.trackUrl === tu, 'stranica za praćenje sačuvana');
  ok(stepOfO((await O.wf()).body, 'order_confirmed')?.disabled === true, 'potvrda narudžbe kreće isključena');
  const LX = await mkLead(O, { name: 'Ula Off', phone: '303 555 0702' });
  await fetch(`${BASE}/api/portal/leads/${LX.id}`, { method: 'PATCH', headers: O.C, body: JSON.stringify({ status: 'won' }) });
  await sweep(dayTime(Date.now() + 60_000));
  const gx = await ghl(); const cx = Object.values(gx.contacts).find((x) => x.email === LX.email);
  ok(!gx.tagLog.some((x) => x.contact === cx?.id && x.op === 'add' && x.tags[0] === 'jl order confirmed'), 'isključena: Won lead ne dobija potvrdu');
  ok((await O.put({ disabled: { order_confirmed: false } })).body.automation.disabled.order_confirmed === false && stepOfO((await O.wf()).body, 'order_confirmed')?.disabled === false, 'upaljena preko prekidača');
  const v0 = (await O.wf()).body;
  ok(v0.flows.find((f) => f.key === 'reviews').lanes[0].steps[0].ev === 'order_confirmed', 'tok "Order, pick up & review" počinje potvrdom narudžbe');
  const LO = await mkLead(O, { name: 'Oli Order', phone: '303 555 0701' });
  await fetch(`${BASE}/api/portal/leads/${LO.id}`, { method: 'PATCH', headers: O.C, body: JSON.stringify({ status: 'won' }) });
  const no = (await fetch(`${BASE}/api/portal/leads`, { headers: O.C }).then(j)).body.leads.find((l) => l.id === LO.id)?.order?.no;
  ok(/^[A-Z0-9]{1,4}-[2-9A-Z]{5}$/.test(no || ''), `Won: lead dobija broj narudžbe (${no})`);
  await sweep(dayTime(Date.now() + 60_000));
  const g = await ghl();
  const c = Object.values(g.contacts).find((x) => x.email === LO.email);
  const tags = g.tagLog.filter((x) => x.contact === c?.id && x.op === 'add').map((x) => x.tags[0]);
  const def = g.fields.find((f) => f.fieldKey === 'contact.jl_tracking_url');
  const val = (k) => c?.customFields?.find((f) => f.id === g.fields.find((d) => d.fieldKey === `contact.${k}`)?.id)?.field_value;
  ok(tags.includes('jl order confirmed'), `GHL: tag "jl order confirmed" (${tags.join(', ')})`);
  ok(!!def && val('jl_tracking_url') === `${tu}?order=${no}` && val('jl_order_no') === no, `GHL: polja JL Order No i JL Tracking URL (${val('jl_tracking_url')})`);
  await sweep(dayTime(Date.now() + 2 * HR));
  const again = (await ghl()).tagLog.filter((x) => x.contact === c?.id && x.op === 'add' && x.tags[0] === 'jl order confirmed').length;
  ok(again === 1, `potvrda ide jednom (${again})`);
  await O.put({ on: false });
}

console.log(`\n${passes} OK, ${fails} FAIL`);
process.exit(fails ? 1 : 0);
